"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  createInstitutionSchema,
  INSTITUTION_TYPES,
  type CreateInstitutionValues,
} from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { DashboardMapCanvasSkeleton } from "@/components/dashboard/DashboardPageSkeletons";

const LocationPickerMap = dynamic(
  () => import("@/components/auth/LocationPickerMap"),
  {
    ssr: false,
    loading: () => <DashboardMapCanvasSkeleton className="h-56" />,
  }
);

interface ApprovedAdminOption {
  id: string;
  name: string;
  email: string;
}

export default function CreateInstitutionPage() {
  const router = useRouter();
  const [approvedAdmins, setApprovedAdmins] = useState<ApprovedAdminOption[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreateInstitutionValues>({
    resolver: zodResolver(createInstitutionSchema),
    defaultValues: {
      name: "",
      type: "University / Campus",
      adminEmail: "",
      location: null,
    },
  });

  const { isSubmitting } = form.formState;

  useEffect(() => {
    fetch("/api/super-admin/institutions", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.approvedAdmins) {
          setApprovedAdmins(data.approvedAdmins);
        }
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (values: CreateInstitutionValues) => {
    setServerError(null);
    try {
      const res = await fetch("/api/super-admin/institutions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to create institution.";
        setServerError(msg);
        toast.error(msg);
        return;
      }
      toast.success("Zone / Institution created.");
      router.push("/dashboard/institutions");
      router.refresh();
    } catch {
      setServerError("Network error while creating institution.");
      toast.error("Network error while creating institution.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/institutions"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Institutions</span>
          </Link>
          <h1 className="text-2xl font-black text-emerald-950 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" />
            <span>Create Institution / City Zone</span>
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Register a new institution, city, or location for smart dustbin management.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-6 sm:p-7 space-y-5"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Institution / City / Location Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. Dhaka North City Corp or BUET Campus"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Zone Type</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    value={field.value}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1"
                  >
                    {INSTITUTION_TYPES.map((t) => (
                      <label
                        key={t}
                        className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 cursor-pointer transition-all ${
                          field.value === t
                            ? "border-emerald-500 bg-emerald-50/70 text-emerald-950 font-semibold"
                            : "border-emerald-200 bg-white text-emerald-950/80 hover:bg-emerald-50/40"
                        }`}
                      >
                        <RadioGroupItem value={t} />
                        <span className="text-xs sm:text-sm">{t}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="adminEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Assign Admin (Optional)</FormLabel>
                <FormControl>
                  <select
                    {...field}
                    className="w-full h-11 rounded-2xl border border-emerald-200 bg-[#f7faf8] px-4 text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">-- Assign later --</option>
                    {approvedAdmins.map((adm) => (
                      <option key={adm.id} value={adm.email}>
                        {adm.name} ({adm.email})
                      </option>
                    ))}
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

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

          {serverError && (
            <div
              role="alert"
              className="flex items-center gap-2 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button asChild variant="outline">
              <Link href="/dashboard/institutions">Cancel</Link>
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Create Institution</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
