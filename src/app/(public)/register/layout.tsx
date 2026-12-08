import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Moderator Registration",
  "Request an approved DustbinTracker moderator account.",
  "/register",
  false
);

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
