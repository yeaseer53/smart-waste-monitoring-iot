import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Live Smart Dustbin Map",
  "Explore live smart dustbin locations and fill levels across Dhaka, and find bins that need attention.",
  "/map"
);

export default function PublicMapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
