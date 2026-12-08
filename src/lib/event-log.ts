import { MongoClient, ObjectId } from "mongodb";

export type EventLogRole = "super_admin" | "admin" | "moderator";
export type EventCategory = "telemetry" | "alert" | "report" | "access";
export type EventSeverity = "critical" | "attention" | "normal";

export interface DashboardEventItem {
  id: string;
  category: EventCategory;
  severity: EventSeverity;
  title: string;
  description: string;
  binId?: string;
  zone?: string;
  actor?: string;
  timestamp: string;
  href?: string;
}

export interface EventLogResponse {
  role: EventLogRole;
  scopeLabel: string;
  events: DashboardEventItem[];
  counts: {
    total: number;
    critical: number;
    telemetry: number;
    alert: number;
    report: number;
    access: number;
  };
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toIsoString(val: unknown): string {
  if (!val) return new Date(0).toISOString();
  const d = new Date(val as string | number | Date);
  return Number.isNaN(d.getTime()) ? new Date(0).toISOString() : d.toISOString();
}

export async function getRoleScopedEventLogs(
  email: string,
  fallbackRole?: string
): Promise<EventLogResponse | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();

    const dbUser =
      (await db.collection("user").findOne({ email })) ||
      (await db.collection("users").findOne({ email }));

    const resolvedRole = dbUser?.role ?? fallbackRole;
    if (
      resolvedRole !== "super_admin" &&
      resolvedRole !== "admin" &&
      resolvedRole !== "moderator"
    ) {
      return null;
    }

    const role: EventLogRole = resolvedRole;
    const adminInstitution =
      role === "admin"
        ? (await db.collection("institutions").findOne({ adminEmail: email })) ||
          (dbUser?.institutionId && ObjectId.isValid(String(dbUser.institutionId))
            ? await db
                .collection("institutions")
                .findOne({ _id: new ObjectId(String(dbUser.institutionId)) })
            : null)
        : null;

    let scopeLabel = "All Zones & System Telemetry";
    let binQuery: Record<string, unknown> = {};

    if (role === "moderator") {
      scopeLabel = "Assigned Smart Bins & Citizen Reports";
      binQuery = {
        moderatorEmail: {
          $regex: `^${escapeRegex(email)}$`,
          $options: "i",
        },
      };
    } else if (role === "admin") {
      const zoneName = String(
        adminInstitution?.name || dbUser?.assignedZone || ""
      ).trim();
      scopeLabel = zoneName
        ? `Zone Scope: ${zoneName}`
        : "Your Institution & Zone";
      const instAddress = String(adminInstitution?.location?.address || "").trim();
      const areaToken = instAddress.split(",")[0]?.trim() || "";
      const keywords = [zoneName, areaToken]
        .filter((k) => k.length > 0)
        .map(escapeRegex);

      if (keywords.length > 0 || adminInstitution?._id) {
        const orClauses: Record<string, unknown>[] = [];
        if (adminInstitution?._id) {
          orClauses.push({ institutionId: String(adminInstitution._id) });
        }
        keywords.forEach((kw) => {
          orClauses.push({ zone: { $regex: kw, $options: "i" } });
          orClauses.push({ name: { $regex: kw, $options: "i" } });
        });
        binQuery = { $or: orClauses };
      } else {
        binQuery = { _id: { $exists: false } };
      }
    }

    // 1. Fetch scoped dustbins
    const scopedBins = await db
      .collection("dustbins")
      .find(binQuery)
      .sort({ lastReportedAt: -1 })
      .toArray();

    const binById = new Map(
      scopedBins.map((b) => [String(b.binId || ""), b])
    );
    const scopedBinIds = Array.from(binById.keys()).filter(Boolean);

    const events: DashboardEventItem[] = [];

    // 2. Fetch telemetry logs for scoped bins
    if (scopedBinIds.length > 0) {
      const telemetryDocs = await db
        .collection("telemetrylogs")
        .find({ binId: { $in: scopedBinIds } })
        .sort({ recordedAt: -1 })
        .limit(80)
        .toArray();

      const seenBinIds = new Set<string>();
      for (const t of telemetryDocs) {
        const bId = String(t.binId || "");
        seenBinIds.add(bId);
        const binMeta = binById.get(bId);
        const fill = Number(t.fillLevel ?? 0);
        const dist = Number(t.distanceCm ?? 0);
        const status = String(t.status || "normal");
        const severity: EventSeverity =
          status === "critical" || fill >= 80
            ? "critical"
            : status === "attention" || fill >= 50
            ? "attention"
            : "normal";

        const binName = String(binMeta?.name || bId);
        const zone = String(binMeta?.zone || "Dhaka");
        const actionText =
          fill === 0
            ? "emptied / reset to 0%"
            : severity === "critical"
            ? `reached ${fill}% (Critical)`
            : severity === "attention"
            ? `rose to ${fill}% (Attention)`
            : `reported ${fill}% (Normal)`;

        events.push({
          id: `tel-${String(t._id)}`,
          category: "telemetry",
          severity,
          title: `${binName} ${actionText}`,
          description: `Bin ${bId} · Sensor distance ${dist} cm${t.isAnomaly ? " · Anomaly flagged" : ""}`,
          binId: bId,
          zone,
          timestamp: toIsoString(t.recordedAt || t.createdAt),
          href: `/dashboard/bins/${encodeURIComponent(bId)}`,
        });
      }

      const alertDocs = await db
        .collection("alertlogs")
        .find({ binId: { $in: scopedBinIds } })
        .sort({ occurredAt: -1 })
        .limit(80)
        .toArray();

      for (const alert of alertDocs) {
        const bId = String(alert.binId || "");
        const binMeta = binById.get(bId);
        const fill = Number(alert.fillLevel ?? 0);
        const deliveryStatus = String(alert.deliveryStatus || "sent");
        const isReminder = alert.alertType === "reminder";
        const actionText =
          deliveryStatus === "sent" ? "sent" : "failed";

        events.push({
          id: `alert-${String(alert._id)}`,
          category: "alert",
          severity: "critical",
          title: `Critical alert ${actionText}: ${String(
            binMeta?.name || alert.locationName || bId
          )} (${fill}%)`,
          description: `${isReminder ? "Reminder" : "Initial alert"} email ${
            deliveryStatus === "sent" ? "delivered" : "failed"
          } · Bin ${bId}`,
          binId: bId,
          zone: String(binMeta?.zone || alert.zone || ""),
          timestamp: toIsoString(alert.occurredAt || alert.createdAt),
          href: `/dashboard/bins/${encodeURIComponent(bId)}`,
        });
      }

      // Add latest dustbin state for any scoped bin with no telemetrylogs yet
      for (const b of scopedBins) {
        const bId = String(b.binId || "");
        if (!bId || seenBinIds.has(bId)) continue;
        const fill = Number(b.fillLevel ?? 0);
        const dist = Number(b.currentDistanceCm ?? 100);
        const status = String(b.status || "normal");
        const severity: EventSeverity =
          status === "critical" || fill >= 80
            ? "critical"
            : status === "attention" || fill >= 50
            ? "attention"
            : "normal";

        events.push({
          id: `bin-${String(b._id)}`,
          category: "telemetry",
          severity,
          title: `${String(b.name || bId)} latest status: ${fill}%`,
          description: `Bin ${bId} · Sensor distance ${dist} cm`,
          binId: bId,
          zone: String(b.zone || "Dhaka"),
          timestamp: toIsoString(b.lastReportedAt || b.updatedAt || b.createdAt),
          href: `/dashboard/bins/${encodeURIComponent(bId)}`,
        });
      }
    }

    // 3. Fetch citizen reports scoped to bins (or all for super_admin)
    const reportQuery =
      role === "super_admin"
        ? {}
        : scopedBinIds.length > 0
        ? { dustbinId: { $in: scopedBinIds } }
        : { _id: { $exists: false } };

    const reportDocs = await db
      .collection("reports")
      .find(reportQuery)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    for (const r of reportDocs) {
      const rStatus = String(r.status || "pending");
      const severity: EventSeverity =
        rStatus === "pending"
          ? "critical"
          : rStatus === "resolved"
          ? "normal"
          : "attention";
      const dId = String(r.dustbinId || "Unknown Bin");
      const binMeta = binById.get(dId);

      events.push({
        id: `rep-${String(r._id)}`,
        category: "report",
        severity,
        title: `Citizen Report: ${String(r.problemCategory || "Issue")} (${dId})`,
        description: `${String(r.description || "Citizen submitted a waste issue report.")} · Status: ${rStatus}`,
        binId: dId,
        zone: binMeta ? String(binMeta.zone || "") : undefined,
        actor: r.reporterName ? String(r.reporterName) : "Citizen",
        timestamp: toIsoString(r.updatedAt || r.createdAt),
        href: "/dashboard/reports",
      });
    }

    // 4. Role-gated Access & Governance events
    if (role === "super_admin") {
      const [instDocs, adminReqUsers] = await Promise.all([
        db
          .collection("institutions")
          .find({})
          .sort({ createdAt: -1 })
          .limit(25)
          .toArray(),
        db
          .collection("user")
          .find({
            $or: [{ requestedRole: "admin" }, { role: "admin" }],
          })
          .sort({ updatedAt: -1, createdAt: -1 })
          .limit(25)
          .toArray(),
      ]);

      for (const inst of instDocs) {
        events.push({
          id: `zone-${String(inst._id)}`,
          category: "access",
          severity: "normal",
          title: `Zone registered: ${String(inst.name || "Unnamed Zone")}`,
          description: `Type: ${String(inst.type || "Zone")} · Admin: ${String(inst.adminEmail || "Unassigned")}`,
          zone: String(inst.name || ""),
          actor: inst.adminEmail ? String(inst.adminEmail) : undefined,
          timestamp: toIsoString(inst.createdAt || inst.updatedAt),
          href: `/dashboard/institutions/${String(inst._id)}`,
        });
      }

      for (const u of adminReqUsers) {
        const isPending = u.role === "pending";
        events.push({
          id: `adm-${String(u._id)}`,
          category: "access",
          severity: isPending ? "attention" : "normal",
          title: isPending
            ? `Admin access requested by ${String(u.name || u.email)}`
            : `System Admin active: ${String(u.name || u.email)}`,
          description: `${String(u.email || "")}${u.assignedZone ? ` · Zone: ${String(u.assignedZone)}` : ""}`,
          zone: u.assignedZone ? String(u.assignedZone) : undefined,
          actor: String(u.email || ""),
          timestamp: toIsoString(u.updatedAt || u.createdAt),
          href: "/dashboard/admin-requests",
        });
      }
    } else if (role === "admin") {
      const modQuery: Record<string, unknown> = {
        $and: [
          { $or: [{ requestedRole: "moderator" }, { role: "moderator" }] },
          adminInstitution?._id
            ? {
                $or: [
                  { institutionId: String(adminInstitution._id) },
                  ...(adminInstitution.name
                    ? [
                        {
                          assignedZone: {
                            $regex: escapeRegex(String(adminInstitution.name)),
                            $options: "i",
                          },
                        },
                      ]
                    : []),
                ],
              }
            : dbUser?.assignedZone
            ? {
                assignedZone: {
                  $regex: escapeRegex(String(dbUser.assignedZone)),
                  $options: "i",
                },
              }
            : { _id: { $exists: false } },
        ],
      };

      const modUsers = await db
        .collection("user")
        .find(modQuery)
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(30)
        .toArray();

      for (const m of modUsers) {
        const isPending = m.role === "pending";
        events.push({
          id: `mod-${String(m._id)}`,
          category: "access",
          severity: isPending ? "attention" : "normal",
          title: isPending
            ? `Moderator request from ${String(m.name || m.email)}`
            : `Area Moderator active: ${String(m.name || m.email)}`,
          description: `${String(m.email || "")}${m.assignedZone ? ` · Zone: ${String(m.assignedZone)}` : ""}`,
          zone: m.assignedZone ? String(m.assignedZone) : undefined,
          actor: String(m.email || ""),
          timestamp: toIsoString(m.updatedAt || m.createdAt),
          href: `/dashboard/moderator-requests/${String(m._id)}`,
        });
      }
    }

    events.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const limited = events.slice(0, 120);
    const counts = {
      total: limited.length,
      critical: limited.filter((e) => e.severity === "critical").length,
      telemetry: limited.filter((e) => e.category === "telemetry").length,
      alert: limited.filter((e) => e.category === "alert").length,
      report: limited.filter((e) => e.category === "report").length,
      access: limited.filter((e) => e.category === "access").length,
    };

    return { role, scopeLabel, events: limited, counts };
  } finally {
    await client.close();
  }
}
