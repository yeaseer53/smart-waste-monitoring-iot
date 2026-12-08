import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Sign In",
  "Sign in to the private DustbinTracker administrator or moderator dashboard.",
  "/login",
  false
);

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
