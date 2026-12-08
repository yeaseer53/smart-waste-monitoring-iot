"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import {
  registrationSetupSchema,
  type RegistrationSetupValues,
} from "@/lib/validations";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { PublicMapCanvasSkeleton } from "@/components/PublicPageSkeletons";

const LocationPickerMap = dynamic(
  () => import("@/components/auth/LocationPickerMap"),
  {
    ssr: false,
    loading: () => <PublicMapCanvasSkeleton className="h-56" />,
  }
);

export default function RegisterSetupPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<RegistrationSetupValues>({
    resolver: zodResolver(registrationSetupSchema),
    defaultValues: {
      accountType: "moderator",
      location: null,
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (values: RegistrationSetupValues) => {
    setServerError(null);

    try {
      const res = await fetch("/api/auth/complete-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType: values.accountType,
          location: values.location,
        }),
      });

      const rawText = await res.text();
      let data: { error?: string; alreadyApproved?: boolean } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        setServerError(`Server returned status ${res.status} (Check terminal logs)`);
        return;
      }

      if (!res.ok) {
        setServerError(data.error || `Request failed (${res.status})`);
        return;
      }

      if (data.alreadyApproved) {
        router.replace("/dashboard");
      } else {
        router.replace("/login?status=pending");
      }
    } catch (err) {
      console.error("Submit fetch error:", err);
      setServerError("Network error while submitting request.");
    }
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-xl shadow-emerald-900/8 overflow-hidden">
          <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="px-5 sm:px-7 py-6 sm:py-8 flex flex-col gap-5"
            >
              <Link href="/" className="focus:outline-none">
                <Image
                  src="/DustbinTracker%20Smart%20Waste%20Logo.png"
                  alt="DustbinTracker Logo"
                  width={200}
                  height={80}
                  className="h-11 w-auto mx-auto object-contain"
                  priority
                />
              </Link>

              <div className="text-center">
                <h1 className="text-2xl font-black text-emerald-950">
                  Complete Account Setup
                </h1>
                <p className="text-xs sm:text-sm text-emerald-950/60 mt-1">
                  Choose your account type and set your location on the map.
                </p>
              </div>

              {/* Account Type using Shadcn + Radix RadioGroup */}
              <FormField
                control={form.control}
                name="accountType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Type</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
                      >
                        <label
                          className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 cursor-pointer transition-all ${
                            field.value === "moderator"
                              ? "border-emerald-500 bg-emerald-50/70 text-emerald-950 font-semibold"
                              : "border-emerald-200 bg-white text-emerald-950/80 hover:bg-emerald-50/40"
                          }`}
                        >
                          <RadioGroupItem value="moderator" />
                          <span className="text-sm">Area Moderator</span>
                        </label>
                        <label
                          className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 cursor-pointer transition-all ${
                            field.value === "admin"
                              ? "border-emerald-500 bg-emerald-50/70 text-emerald-950 font-semibold"
                              : "border-emerald-200 bg-white text-emerald-950/80 hover:bg-emerald-50/40"
                          }`}
                        >
                          <RadioGroupItem value="admin" />
                          <span className="text-sm">Admin</span>
                        </label>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Map Location Picker bound to React Hook Form + Zod */}
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <LocationPickerMap
                        value={field.value}
                        onChange={(loc) => field.onChange(loc)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  Your registration request will be placed in <strong>Pending</strong> status until reviewed and approved.
                </p>
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{serverError}</span>
                </div>
              )}

              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating pending account...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Submit Registration Request</span>
                  </>
                )}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
