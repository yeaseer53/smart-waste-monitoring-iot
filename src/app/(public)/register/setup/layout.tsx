import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Complete Registration Setup | DustbinTracker",
  "Choose an account role and location to submit a DustbinTracker access request.",
  "/register/setup",
  false
);

export default function RegistrationSetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
