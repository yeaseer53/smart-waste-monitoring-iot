import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Report } from "@/models/Report";
import { Dustbin } from "@/models/Dustbin";
import { sendCitizenReportAlertEmail } from "@/lib/nodemailer";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dustbinId = searchParams.get("dustbinId");

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json({
        success: true,
        source: "mock_fallback",
        reports: [],
      });
    }

    const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
    await Report.deleteMany({ reportedAt: { $lt: cutoff } }).catch(() => {});

    const filter: Record<string, unknown> = { reportedAt: { $gte: cutoff } };
    if (dustbinId) filter.dustbinId = String(dustbinId).trim().toUpperCase();

    const reports = await Report.find(filter).sort({ reportedAt: -1 }).limit(100);

    return NextResponse.json({
      success: true,
      source: "mongodb_atlas",
      count: reports.length,
      reports,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error fetching reports";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dustbinId = String(body.dustbinId || "").trim().toUpperCase();
    const problemCategory = String(body.problemCategory || "").trim();

    if (!dustbinId || !problemCategory) {
      return NextResponse.json(
        { success: false, error: "dustbinId and problemCategory are required" },
        { status: 400 }
      );
    }

    const conn = await connectToDatabase();
    let savedReport = null;
    let moderatorEmail: string | undefined;

    if (conn) {
      const bin = await Dustbin.findOne({ binId: dustbinId }).lean();
      if (bin?.moderatorEmail) {
        moderatorEmail = String(bin.moderatorEmail);
      }

      savedReport = await Report.create({
        dustbinId,
        problemCategory,
        status: "pending",
        reportedAt: new Date(),
      });
    }

    // Trigger Nodemailer alert to responsible moderator in background
    sendCitizenReportAlertEmail({
      dustbinId,
      problemCategory,
      reportedAt: savedReport?.reportedAt || new Date(),
      moderatorEmail,
    }).catch((err) => console.error("[Nodemailer] Report alert failed:", err));

    return NextResponse.json(
      {
        success: true,
        message: "Citizen report submitted successfully",
        report: savedReport || {
          dustbinId,
          problemCategory,
          status: "pending",
          reportedAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error submitting report";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
