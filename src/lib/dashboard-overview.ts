import { MongoClient, ObjectId } from "mongodb";

export type OverviewRole = "super_admin" | "admin" | "moderator";

export interface OverviewBinSummary {
  id: string;
  binId: string;
  name: string;
  zone: string;
  fillLevel: number;
  status: string;
}

export interface OverviewReportSummary {
  id: string;
  dustbinId: string;
  problemCategory: string;
  status: string;
  reportedAt: string | null;
}

export interface OverviewZoneSummary {
  id: string;
  name: string;
  type: string;
  adminEmail: string | null;
}

export interface DashboardOverviewData {
  role: OverviewRole;
  zoneName: string | null;
  stats: {
    totalZones: number;
    pendingAdminRequests: number;
    pendingModeratorRequests: number;
    activeModerators: number;
    totalBins: number;
    criticalBins: number;
    attentionBins: number;
    normalBins: number;
    activeReports: number;
    pendingReports: number;
  };
  topBins: OverviewBinSummary[];
  recentReports: OverviewReportSummary[];
  zones: OverviewZoneSummary[];
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getDashboardOverview(
  email: string,
  fallbackRole?: string
): Promise<{ role: OverviewRole | null; data: DashboardOverviewData | null }> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    const r =
      fallbackRole === "super_admin" ||
      fallbackRole === "admin" ||
      fallbackRole === "moderator"
        ? fallbackRole
        : null;
    if (!r) return { role: null, data: null };
    return {
      role: r,
      data: {
        role: r,
        zoneName: null,
        stats: {
          totalZones: 0,
          pendingAdminRequests: 0,
          pendingModeratorRequests: 0,
          activeModerators: 0,
          totalBins: 0,
          criticalBins: 0,
          attentionBins: 0,
          normalBins: 0,
          activeReports: 0,
          pendingReports: 0,
        },
        topBins: [],
        recentReports: [],
        zones: [],
      },
    };
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();

    const dbUser =
      (await db.collection("user").findOne({ email })) ||
      (await db.collection("users").findOne({ email }));

    const resolved = dbUser?.role ?? fallbackRole;
    if (
      resolved !== "super_admin" &&
      resolved !== "admin" &&
      resolved !== "moderator"
    ) {
      return { role: null, data: null };
    }

    const role: OverviewRole = resolved;
    const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);

    // Resolve zone for Admin or Moderator
    let zoneName: string | null = dbUser?.assignedZone
      ? String(dbUser.assignedZone)
      : null;

    let adminInstitution: Record<string, unknown> | null = null;
    if (role === "admin") {
      adminInstitution =
        (await db.collection("institutions").findOne({ adminEmail: email })) ||
        (dbUser?.institutionId && ObjectId.isValid(String(dbUser.institutionId))
          ? await db
              .collection("institutions")
              .findOne({ _id: new ObjectId(String(dbUser.institutionId)) })
          : null);
      if (adminInstitution?.name) {
        zoneName = String(adminInstitution.name);
      }
    }

    // Build bin filter by role
    let binFilter: Record<string, unknown> = {};
    if (role === "moderator") {
      binFilter = {
        moderatorEmail: {
          $regex: `^${escapeRegex(email)}$`,
          $options: "i",
        },
      };
    } else if (role === "admin") {
      const zName = String(zoneName || "").trim();
      const instAddr = String(
        (adminInstitution?.location as { address?: string } | undefined)?.address || ""
      ).trim();
      const areaToken = instAddr.split(",")[0]?.trim() || "";
      const keywords = [zName, areaToken].filter((k) => k.length > 0).map(escapeRegex);

      if (keywords.length > 0 || adminInstitution?._id) {
        const orClauses: Record<string, unknown>[] = [];
        if (adminInstitution?._id) {
          orClauses.push({ institutionId: String(adminInstitution._id) });
        }
        keywords.forEach((kw) => {
          orClauses.push({ zone: { $regex: kw, $options: "i" } });
          orClauses.push({ name: { $regex: kw, $options: "i" } });
        });
        binFilter = { $or: orClauses };
      } else {
        binFilter = { _id: { $exists: false } };
      }
    }

    const binDocs = await db
      .collection("dustbins")
      .find(binFilter)
      .sort({ fillLevel: -1, binId: 1 })
      .toArray();

    const criticalBins = binDocs.filter((b) => Number(b.fillLevel ?? 0) >= 80).length;
    const attentionBins = binDocs.filter((b) => {
      const f = Number(b.fillLevel ?? 0);
      return f >= 50 && f < 80;
    }).length;
    const normalBins = binDocs.length - criticalBins - attentionBins;

    const scopedBinIds = binDocs.map((b) => String(b.binId || "")).filter(Boolean);

    // Filter reports (last 72h) to scoped bins for admin/moderator, or all for super_admin
    const reportFilter: Record<string, unknown> =
      role === "super_admin"
        ? { reportedAt: { $gte: cutoff } }
        : scopedBinIds.length > 0
        ? { dustbinId: { $in: scopedBinIds }, reportedAt: { $gte: cutoff } }
        : { _id: { $exists: false } };

    const reportDocs = await db
      .collection("reports")
      .find(reportFilter)
      .sort({ reportedAt: -1, createdAt: -1 })
      .limit(20)
      .toArray();

    const pendingReports = reportDocs.filter(
      (r) => String(r.status || "pending") === "pending"
    ).length;

    let totalZones = 0;
    let pendingAdminRequests = 0;
    let pendingModeratorRequests = 0;
    let activeModerators = 0;
    let zones: OverviewZoneSummary[] = [];

    if (role === "super_admin") {
      const [instDocs, pendingAdmins] = await Promise.all([
        db.collection("institutions").find({}).sort({ createdAt: -1 }).toArray(),
        db.collection("registration_requests").countDocuments({
          requestedRole: "admin",
          status: "pending",
        }),
      ]);
      totalZones = instDocs.length;
      pendingAdminRequests = pendingAdmins;
      zones = instDocs.slice(0, 6).map((inst) => ({
        id: String(inst._id),
        name: String(inst.name || "Unnamed Zone"),
        type: String(inst.type || "Zone"),
        adminEmail: inst.adminEmail ? String(inst.adminEmail) : null,
      }));
    } else if (role === "admin") {
      const instId = adminInstitution ? String(adminInstitution._id) : null;
      const modQuery = instId
        ? {
            role: "moderator",
            $or: [
              { institutionId: instId },
              ...(zoneName ? [{ assignedZone: zoneName }] : []),
            ],
          }
        : { role: "moderator", assignedZone: zoneName || "__none__" };

      const [modCount, pendingModReqs] = await Promise.all([
        db.collection("user").countDocuments(modQuery),
        db.collection("registration_requests").countDocuments({
          requestedRole: "moderator",
          status: "pending",
        }),
      ]);
      activeModerators = modCount;
      pendingModeratorRequests = pendingModReqs;
    }

    return {
      role,
      data: {
        role,
        zoneName,
        stats: {
          totalZones,
          pendingAdminRequests,
          pendingModeratorRequests,
          activeModerators,
          totalBins: binDocs.length,
          criticalBins,
          attentionBins,
          normalBins,
          activeReports: reportDocs.length,
          pendingReports,
        },
        topBins: binDocs.slice(0, 5).map((b) => ({
          id: String(b._id),
          binId: String(b.binId || ""),
          name: String(b.name || ""),
          zone: String(b.zone || ""),
          fillLevel: Number(b.fillLevel ?? 0),
          status: String(b.status || "normal"),
        })),
        recentReports: reportDocs.slice(0, 5).map((r) => ({
          id: String(r._id),
          dustbinId: String(r.dustbinId || ""),
          problemCategory: String(r.problemCategory || ""),
          status: String(r.status || "pending"),
          reportedAt: r.reportedAt
            ? new Date(r.reportedAt).toISOString()
            : r.createdAt
            ? new Date(r.createdAt).toISOString()
            : null,
        })),
        zones,
      },
    };
  } finally {
    await client.close();
  }
}
