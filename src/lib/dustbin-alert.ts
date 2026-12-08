import { Db, ObjectId } from "mongodb";
import { sendSustainedFillAlertEmail } from "@/lib/email";

const CRITICAL_FILL_LEVEL = 80;
const EMPTY_FILL_LEVEL = 5;
const SUSTAINED_DURATION_MS = 5 * 60 * 1000;
const REMINDER_INTERVAL_MS = 3 * 60 * 60 * 1000;
const CLAIM_LEASE_MS = 2 * 60 * 1000;
const MAX_OBSERVATION_GAP_MS = 90 * 1000;
const MINIMUM_OBSERVATIONS = 5;

async function dispatchClaimedAlert(
  db: Db,
  binId: string,
  bin: Record<string, unknown>,
  observedAt: Date,
  isReminder: boolean
) {
  const bins = db.collection("dustbins");

  try {
    const institutionId = String(bin.institutionId ?? "");
    let institution = ObjectId.isValid(institutionId)
      ? await db
          .collection("institutions")
          .findOne({ _id: new ObjectId(institutionId) })
      : null;
    if (!institution && bin.zone) {
      institution = await db
        .collection("institutions")
        .findOne({ name: String(bin.zone) });
    }

    const recipients = [
      institution?.adminEmail,
      bin.moderatorEmail,
    ].filter(
      (email): email is string =>
        typeof email === "string" && email.trim().length > 0
    );
    const emailResult = await sendSustainedFillAlertEmail({
      binId,
      fillLevel: Number(bin.fillLevel),
      zone: String(bin.zone ?? ""),
      locationName: String(bin.name ?? ""),
      recipients,
      filledAt: new Date(
        String(bin.fillAlertStartedAt ?? bin.fillAlertSentAt)
      ),
      isReminder,
    });

    await db.collection("alertlogs").insertOne({
      binId,
      alertType: isReminder ? "reminder" : "critical",
      deliveryStatus: emailResult.success ? "sent" : "failed",
      fillLevel: Number(bin.fillLevel),
      zone: String(bin.zone ?? ""),
      locationName: String(bin.name ?? ""),
      occurredAt: observedAt,
      createdAt: observedAt,
    });

    if (emailResult.success) {
      await bins.updateOne(
        { binId, fillAlertClaimedAt: observedAt },
        {
          $set: isReminder
            ? { fillAlertReminderAt: observedAt }
            : { fillAlertSentAt: observedAt },
          $unset: { fillAlertClaimedAt: "" },
        }
      );
      return {
        status: isReminder ? ("reminder_sent" as const) : ("sent" as const),
        emailResult,
      };
    }

    await bins.updateOne(
      { binId, fillAlertClaimedAt: observedAt },
      { $unset: { fillAlertClaimedAt: "" } }
    );
    return { status: "email_failed" as const, emailResult };
  } catch (error) {
    await bins.updateOne(
      { binId, fillAlertClaimedAt: observedAt },
      { $unset: { fillAlertClaimedAt: "" } }
    );
    throw error;
  }
}

async function sendReminderIfDue(
  db: Db,
  binId: string,
  bin: Record<string, unknown>,
  observedAt: Date
) {
  const lastNotificationAt = new Date(
    String(bin.fillAlertReminderAt ?? bin.fillAlertSentAt)
  );
  const lastReportedAt = bin.lastReportedAt
    ? new Date(String(bin.lastReportedAt))
    : null;
  if (
    Number.isNaN(lastNotificationAt.getTime()) ||
    observedAt.getTime() - lastNotificationAt.getTime() < REMINDER_INTERVAL_MS ||
    !lastReportedAt ||
    observedAt.getTime() - lastReportedAt.getTime() > MAX_OBSERVATION_GAP_MS
  ) {
    return { status: "reminder_waiting" as const };
  }

  const reminderScheduleFilter = bin.fillAlertReminderAt
    ? { fillAlertReminderAt: bin.fillAlertReminderAt }
    : { fillAlertReminderAt: { $exists: false } };
  const claimResult = await db.collection("dustbins").updateOne(
    {
      binId,
      fillAlertSentAt: bin.fillAlertSentAt,
      fillAlertStartedAt: bin.fillAlertStartedAt,
      ...reminderScheduleFilter,
      fillLevel: { $gt: EMPTY_FILL_LEVEL },
      lastReportedAt: {
        $gte: new Date(observedAt.getTime() - MAX_OBSERVATION_GAP_MS),
      },
      $or: [
        { fillAlertClaimedAt: { $exists: false } },
        {
          fillAlertClaimedAt: {
            $lt: new Date(observedAt.getTime() - CLAIM_LEASE_MS),
          },
        },
      ],
    },
    { $set: { fillAlertClaimedAt: observedAt } }
  );
  if (claimResult.modifiedCount !== 1) {
    return { status: "reminder_waiting" as const };
  }

  return dispatchClaimedAlert(db, binId, bin, observedAt, true);
}

export async function processDustbinFillAlert(
  db: Db,
  binId: string,
  fillLevel: number,
  observedAt = new Date(),
  isValidObservation = true
) {
  const bins = db.collection("dustbins");

  if (!isValidObservation) {
    await bins.updateOne(
      { binId, fillAlertSentAt: { $exists: false } },
      {
        $unset: {
          fillAlertStartedAt: "",
          fillAlertClaimedAt: "",
          fillAlertReminderAt: "",
        },
      }
    );
    return { status: "invalid_observation" as const };
  }

  if (fillLevel < CRITICAL_FILL_LEVEL) {
    const bin = await bins.findOne({ binId });
    if (bin?.fillAlertSentAt) {
      if (fillLevel > EMPTY_FILL_LEVEL) {
        return sendReminderIfDue(db, binId, bin, observedAt);
      }

      await bins.updateOne(
        { binId },
        {
          $unset: {
            fillAlertStartedAt: "",
            fillAlertClaimedAt: "",
            fillAlertSentAt: "",
            fillAlertReminderAt: "",
          },
        }
      );
      return { status: "emptied" as const };
    }

    await bins.updateOne(
      { binId },
      {
        $unset: {
          fillAlertStartedAt: "",
          fillAlertClaimedAt: "",
          fillAlertSentAt: "",
          fillAlertReminderAt: "",
        },
      }
    );
    return { status: "below_threshold" as const };
  }

  await bins.updateOne(
    {
      binId,
      fillAlertStartedAt: { $exists: false },
      fillAlertSentAt: { $exists: false },
    },
    { $set: { fillAlertStartedAt: observedAt } }
  );

  const bin = await bins.findOne({ binId });
  if (!bin) {
    return { status: "monitoring" as const };
  }
  if (bin.fillAlertSentAt) {
    return sendReminderIfDue(db, binId, bin, observedAt);
  }

  const startedAt = new Date(String(bin.fillAlertStartedAt));
  const cutoff = new Date(observedAt.getTime() - SUSTAINED_DURATION_MS);
  if (
    Number.isNaN(startedAt.getTime()) ||
    startedAt > cutoff ||
    Number(bin.fillLevel ?? 0) < CRITICAL_FILL_LEVEL ||
    !bin.lastReportedAt ||
    new Date(String(bin.lastReportedAt)) < cutoff
  ) {
    return { status: "monitoring" as const };
  }

  const observations = await db
    .collection("telemetrylogs")
    .find({
      binId,
      recordedAt: { $gte: startedAt, $lte: observedAt },
    })
    .sort({ recordedAt: 1 })
    .project({ recordedAt: 1, fillLevel: 1, isAnomaly: 1 })
    .toArray();
  if (
    observations.some(
      (observation) =>
        Number(observation.fillLevel) < CRITICAL_FILL_LEVEL ||
        observation.isAnomaly === true
    )
  ) {
    return { status: "monitoring" as const };
  }

  const observationTimes = observations.map((observation) =>
    new Date(String(observation.recordedAt)).getTime()
  );
  const hasObservationGap =
    observationTimes.length === 0 ||
    observationTimes[0] - startedAt.getTime() > MAX_OBSERVATION_GAP_MS ||
    observedAt.getTime() - observationTimes[observationTimes.length - 1] >
      MAX_OBSERVATION_GAP_MS ||
    observationTimes.some(
      (time, index) =>
        index > 0 && time - observationTimes[index - 1] > MAX_OBSERVATION_GAP_MS
    );
  const enoughObservations = observationTimes.length >= MINIMUM_OBSERVATIONS;
  if (
    hasObservationGap ||
    (!enoughObservations && startedAt <= cutoff)
  ) {
    await bins.updateOne(
      {
        binId,
        fillAlertStartedAt: bin.fillAlertStartedAt,
        fillAlertSentAt: { $exists: false },
      },
      {
        $set: { fillAlertStartedAt: observedAt },
        $unset: { fillAlertClaimedAt: "" },
      }
    );
    return { status: "monitoring" as const };
  }
  if (!enoughObservations) {
    return { status: "monitoring" as const };
  }

  const claimResult = await bins.updateOne(
    {
      binId,
      fillAlertStartedAt: bin.fillAlertStartedAt,
      fillAlertSentAt: { $exists: false },
      fillLevel: { $gte: CRITICAL_FILL_LEVEL },
      lastReportedAt: { $gte: cutoff },
      $or: [
        { fillAlertClaimedAt: { $exists: false } },
        {
          fillAlertClaimedAt: {
            $lt: new Date(observedAt.getTime() - CLAIM_LEASE_MS),
          },
        },
      ],
    },
    { $set: { fillAlertClaimedAt: observedAt } }
  );
  if (claimResult.modifiedCount !== 1) {
    return { status: "monitoring" as const };
  }

  return dispatchClaimedAlert(db, binId, bin, observedAt, false);
}
