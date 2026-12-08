import { redirect } from "next/navigation";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Profile",
  "DustbinTracker account profile.",
  "/profile",
  false
);

export default function PublicProfileRedirectPage() {
  redirect("/dashboard/profile");
}
