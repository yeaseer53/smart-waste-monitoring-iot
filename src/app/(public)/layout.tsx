import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "../globals.css";

export const metadata: Metadata = {
  title: {
    default: "Smart Waste Monitoring in Dhaka | DustbinTracker",
    template: "%s | DustbinTracker",
  },
  description:
    "Monitor smart dustbin fill levels across Dhaka with live IoT data, public reporting, and real-time overflow alerts.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "DustbinTracker",
    title: "Smart Waste Monitoring in Dhaka",
    description:
      "Monitor smart dustbin fill levels across Dhaka with live IoT data, public reporting, and real-time overflow alerts.",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "Smart Waste Monitoring in Dhaka",
    description:
      "Monitor smart dustbin fill levels across Dhaka with live IoT data, public reporting, and real-time overflow alerts.",
  },
};

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#f7faf8] text-[#142217] eco-grid">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <Footer />
    </div>
  );
}
