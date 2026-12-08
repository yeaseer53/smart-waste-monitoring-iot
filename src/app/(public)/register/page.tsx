"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleStart = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      await authClient.signOut().catch(() => {});
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/register/setup",
      });

      if (error) {
        setErrorMsg(error.message || "Google authentication failed.");
        setIsLoading(false);
      }
    } catch {
      setErrorMsg("Unable to connect to authentication service.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-xl shadow-emerald-900/8 overflow-hidden">
          <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />

          <div className="px-8 py-10 flex flex-col items-center gap-6">
            <Link href="/">
              <Image
                src="/DustbinTracker%20Smart%20Waste%20Logo.png"
                alt="DustbinTracker Logo"
                width={200}
                height={80}
                className="h-12 w-auto mx-auto object-contain"
                priority
              />
            </Link>

            <div className="text-center">
              <h1 className="text-2xl font-black text-emerald-950">Register Account</h1>
              <p className="text-sm text-emerald-950/60 mt-1.5 leading-relaxed">
                Start with Google authentication. Next, you will select your account type and location on the map.
              </p>
            </div>

            {errorMsg && (
              <div className="w-full flex items-center gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleStart}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-2xl font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white shadow-sm transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm">Connecting to Google...</span>
                </>
              ) : (
                <span className="text-sm">Continue with Google</span>
              )}
            </button>

            <p className="text-xs text-emerald-950/60">
              Already have an account?{" "}
              <Link href="/login" className="font-bold text-emerald-700 hover:underline">
                Sign In
              </Link>
            </p>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}