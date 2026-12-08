import CitizenReportSection from "@/components/CitizenReportSection";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Report a Dustbin Issue",
  "Report an overflowing, damaged, or maintenance-related smart dustbin issue in Dhaka.",
  "/report"
);

export default function ReportPage() {
  return <CitizenReportSection />;
}
