"use client";

import { useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, Lock, Loader2, AlertCircle, ShieldCheck, Users, UserCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LoginPageSkeleton } from "@/components/PublicPageSkeletons";

const DEMO_USERS = [
  {
    label: "Demo Super Admin",
    email: "yeaser53@gmail.com",
    icon: ShieldCheck,
    tone: "bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-900",
  },
  {
    label: "Demo System Admin",
    email: "demo.admin@dustbintracker.org",
    icon: Users,
    tone: "bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-900",
  },
  {
    label: "Demo Area Moderator",
    email: "demo.moderator@dustbintracker.org",
    icon: UserCheck,
    tone: "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900",
  },
] as const;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  const statusParam = searchParams.get("status");
  const errParam = searchParams.get("error");
  const isPendingStatus = statusParam === "pending" && !loginError;

  const urlMessage =
    statusParam === "pending"
      ? "Registration complete! Your account is awaiting Super Admin approval."
      : errParam === "unauthorized"
      ? "Access denied. Your Google account is not approved yet."
      : errParam === "unable_to_link_account"
      ? "Unable to link Google account. If you deleted this user from the database, also delete its record from the 'account' collection."
      : errParam
      ? `Authentication error (${errParam}). Please try again.`
      : null;

  const errorMsg = loginError ?? urlMessage;

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setLoginError(null);

    try {
      await authClient.signOut().catch(() => {});
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });

      if (error) {
        setLoginError(error.message || "Google sign-in failed. Please try again.");
        setIsLoading(false);
      }
    } catch {
      setLoginError("Unable to connect to authentication service.");
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (email: string, label: string) => {
    setDemoLoadingEmail(email);
    setLoginError(null);
    try {
      await authClient.signOut().catch(() => {});
      const { error } = await authClient.signIn.email({
        email,
        password: process.env.NEXT_PUBLIC_DEMO_PASSWORD || "Demo@1234",
      });
      if (error) {
        const msg = error.message || "Demo sign-in failed.";
        setLoginError(msg);
        toast.error(msg);
        setDemoLoadingEmail(null);
        return;
      }
      toast.success(`Signed in as ${label}`);
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Unable to sign in to demo account.");
      setDemoLoadingEmail(null);
    }
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-xl shadow-emerald-900/8 overflow-hidden">
          {/* Top green accent strip */}
          <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />

          <div className="px-8 py-10 flex flex-col items-center gap-6">
            {/* Logo */}
            <Link href="/" className="focus:outline-none">
              <Image
                src="/DustbinTracker%20Smart%20Waste%20Logo.png"
                alt="DustbinTracker Logo"
                width={200}
                height={80}
                className="h-12 w-auto mx-auto object-contain"
                priority
              />
            </Link>

            {/* Title */}
            <div className="text-center">
              <h1 className="text-2xl font-black text-emerald-950">Authorized Access</h1>
              <p className="text-sm text-emerald-950/60 mt-1.5 leading-relaxed">
                Sign in with your organization Google account to access the Admin or Area Moderator dashboard.
              </p>
            </div>

            {/* Status / Error Alert */}
            {errorMsg && (
              <div
                className={`w-full flex items-center gap-2.5 p-3.5 rounded-2xl border text-xs font-medium ${
                  isPendingStatus
                    ? "bg-amber-50 border-amber-200 text-amber-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                <AlertCircle
                  className={`w-4 h-4 flex-shrink-0 ${
                    isPendingStatus ? "text-amber-600" : "text-red-600"
                  }`}
                />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Google SSO Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-2xl font-semibold bg-white hover:bg-emerald-50/80 disabled:opacity-60 disabled:pointer-events-none text-emerald-950 border border-emerald-200 shadow-sm hover:border-emerald-300 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
                  <span className="text-sm">Redirecting to Google...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="text-sm">Continue with Google</span>
                </>
              )}
            </button>

            {/* Register link */}
            <p className="text-xs text-emerald-950/60">
              Need moderator access?{" "}
              <Link href="/register" className="font-bold text-emerald-700 hover:underline">
                Register here
              </Link>
            </p>

            {/* Quick Demo Access */}
            <div className="w-full pt-4 border-t border-emerald-100 space-y-2.5">
              <div className="text-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900/70">
                  Quick Demo Access
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {DEMO_USERS.map(({ label, email, icon: Icon, tone }) => {
                  const busy = demoLoadingEmail === email;
                  return (
                    <button
                      key={email}
                      type="button"
                      disabled={isLoading || Boolean(demoLoadingEmail)}
                      onClick={() => handleDemoLogin(email, label)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${tone}`}
                    >
                      <span className="flex items-center gap-2">
                        {busy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Icon className="w-3.5 h-3.5" />
                        )}
                        <span>{label}</span>
                      </span>
                      <span className="text-[10px] font-mono opacity-75">
                        1-Click Login
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lock note */}
            <div className="flex items-center gap-2 text-xs text-emerald-950/50">
              <Lock className="w-3.5 h-3.5" />
              <span>Secured via Google OAuth 2.0 Single Sign-On</span>
            </div>

            {/* Back link */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
          </div>
        </div>

        {/* Bottom tagline */}
        <p className="text-center text-xs text-emerald-950/40 mt-6 font-medium">
          DustbinTracker · Smart Waste. Cleaner Tomorrow.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageSkeleton />}>
      <LoginFormContent />
    </Suspense>
  );
}