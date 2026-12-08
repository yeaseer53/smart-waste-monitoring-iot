"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  QrCode,
  Send,
  Camera,
  CheckCircle2,
  X,
  Scan,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import {
  citizenReportSchema,
  REPORT_CATEGORIES,
  type CitizenReportValues,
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
import { PublicReportPageSkeleton } from "@/components/PublicPageSkeletons";
import { DashboardReportsPageSkeleton } from "@/components/dashboard/DashboardPageSkeletons";

function getDustbinIdFromQrValue(value: string) {
  const normalizeId = (candidate: string | null) => {
    const id = candidate?.trim().toUpperCase() ?? "";
    return /^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(id) ? id : null;
  };

  try {
    const url = new URL(value.trim(), "https://dustbin-tracker.invalid");
    for (const [key, candidate] of url.searchParams) {
      if (key.toLowerCase() === "binid" || key.toLowerCase() === "dustbinid") {
        const id = normalizeId(candidate);
        if (id) return id;
      }
    }

    for (const segment of url.pathname.split("/").filter(Boolean).reverse()) {
      const id = normalizeId(decodeURIComponent(segment));
      if (id) return id;
    }
  } catch {
    return null;
  }

  return null;
}

function getCameraErrorMessage(error: unknown) {
  if (error instanceof Error) {
    if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
      return "Camera permission was denied. Allow camera access in your browser settings, then try again.";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "No camera was found on this device. Enter the dustbin ID manually.";
    }
    if (error.name === "NotReadableError" || error.name === "TrackStartError") {
      return "The camera is already in use by another app. Close it and try again.";
    }
  }

  return "Could not start the camera. Open this page over HTTPS, allow camera access, or enter the dustbin ID manually.";
}

function CitizenReportForm({ compact = false }: { compact?: boolean }) {
  const searchParams = useSearchParams();
  const initialBinId = (searchParams.get("binId") || "").trim().toUpperCase();
  const [isScanning, setIsScanning] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState(Boolean(initialBinId));
  const [submittedBinId, setSubmittedBinId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const scannerVideoRef = useRef<HTMLVideoElement | null>(null);

  const form = useForm<CitizenReportValues>({
    resolver: zodResolver(citizenReportSchema),
    defaultValues: {
      dustbinId: initialBinId,
      problemCategory: "",
    },
  });

  const { isSubmitting } = form.formState;
  const watchedBinId = useWatch({ control: form.control, name: "dustbinId" });
  const { setValue } = form;

  useEffect(() => {
    if (!isScanning) return;

    let active = true;
    let stopScanner: (() => void) | undefined;

    const startScanner = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setScanError(
          "This browser cannot access the camera. Open the site over HTTPS in a supported browser, or enter the dustbin ID manually."
        );
        return;
      }

      const video = scannerVideoRef.current;
      if (!video) return;

      try {
        const { BrowserQRCodeReader } = await import("@zxing/browser");
        if (!active) return;

        const reader = new BrowserQRCodeReader();
        const controls = await reader.decodeFromConstraints(
          {
            audio: false,
            video: { facingMode: { ideal: "environment" } },
          },
          video,
          (result, _error, scannerControls) => {
            if (!active || !result) return;

            const binId = getDustbinIdFromQrValue(result.getText());
            if (!binId) {
              setScanError(
                "This QR code does not contain a valid dustbin ID. Scan a bin label or enter the ID manually."
              );
              return;
            }

            active = false;
            scannerControls.stop();
            setValue("dustbinId", binId, { shouldValidate: true });
            setScanError(null);
            setScanSuccess(true);
            setIsScanning(false);
          }
        );

        stopScanner = controls.stop;
        if (!active) {
          stopScanner();
          return;
        }
        setCameraReady(true);
      } catch (error) {
        if (active) setScanError(getCameraErrorMessage(error));
      }
    };

    void startScanner();

    return () => {
      active = false;
      stopScanner?.();
    };
  }, [isScanning, setValue]);

  const handleStartScan = () => {
    setCameraReady(false);
    setScanError(null);
    setIsScanning(true);
    setScanSuccess(false);
    setServerError(null);
  };

  const onSubmit = async (values: CitizenReportValues) => {
    setServerError(null);
    const cleanBinId = values.dustbinId.trim().toUpperCase();

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dustbinId: cleanBinId,
          problemCategory: values.problemCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setServerError(data.error || "Failed to submit report. Please try again.");
        return;
      }
      setSubmittedBinId(cleanBinId);
    } catch {
      setServerError("Network error while submitting report. Please try again.");
    }
  };

  return (
    <div className={compact ? "max-w-2xl mx-auto py-2" : "max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12"}>
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex p-3 rounded-2xl bg-emerald-100 text-emerald-700 mb-3 border border-emerald-200">
          <QrCode className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-950">
          Citizen Public Dustbin Report
        </h1>
        <p className="text-sm text-emerald-950/70 mt-2">
          Fast, account-free reporting. Scan the bin&apos;s QR code or type its ID to report an issue.
        </p>
      </div>

      {submittedBinId ? (
        <div className="bg-white rounded-3xl border border-emerald-200 shadow-sm p-8 text-center space-y-4 animate-in fade-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-emerald-950">Report Submitted Successfully!</h2>
          <p className="text-sm text-emerald-950/70 max-w-md mx-auto">
            Thank you for helping keep our city clean. Your report for dustbin{" "}
            <span className="font-semibold text-emerald-700 font-mono">{submittedBinId}</span> has been
            relayed to the local area moderator.
          </p>
          <div className="pt-4">
            <Button
              type="button"
              onClick={() => {
                setSubmittedBinId(null);
                setServerError(null);
                form.reset({ dustbinId: "", problemCategory: "" });
                setScanSuccess(false);
              }}
            >
              Submit Another Report
            </Button>
          </div>
        </div>
      ) : (
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="bg-white rounded-3xl border border-emerald-100 shadow-sm shadow-emerald-950/5 p-6 sm:p-8 space-y-6"
          >
            {/* QR Code Scanner CTA Card */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-50/20 border border-emerald-200/90 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white flex-shrink-0 shadow-sm">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                    Scan QR Code on Dustbin
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  </h2>
                  <p className="text-xs text-emerald-950/70 mt-0.5">
                    Point camera at the QR code sticker affixed to the waste bin.
                  </p>
                </div>
              </div>

              <Button type="button" size="sm" onClick={handleStartScan} className="whitespace-nowrap">
                <Scan className="w-4 h-4" />
                <span>Launch QR Scanner</span>
              </Button>
            </div>

            {/* Interactive QR Scanner Modal / Viewfinder */}
            {isScanning && (
              <div className="p-6 rounded-2xl bg-emerald-950 text-white border border-emerald-800 shadow-xl relative overflow-hidden animate-in fade-in">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-emerald-300 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Camera Scanner Active
                  </span>
                  <button
                    type="button"
                    aria-label="Close QR scanner"
                    onClick={() => {
                      setIsScanning(false);
                      setScanError(null);
                    }}
                    className="p-1 rounded-lg bg-emerald-900/60 hover:bg-emerald-800 text-emerald-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Viewfinder Target */}
                <div className="relative w-48 h-48 mx-auto border-2 border-dashed border-emerald-400/80 rounded-2xl flex flex-col items-center justify-center bg-black/40 overflow-hidden">
                  <video
                    ref={scannerVideoRef}
                    autoPlay
                    muted
                    playsInline
                    aria-label="Live camera viewfinder"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  {!cameraReady && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60">
                      <QrCode className="w-16 h-16 text-emerald-300/70 animate-pulse" />
                      <span className="text-[11px] text-emerald-200 font-medium">
                        {scanError ? "Camera unavailable" : "Starting camera..."}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-3 rounded-xl border-2 border-emerald-400 shadow-[0_0_12px_#34d399] pointer-events-none" />
                </div>
                <p className="text-center text-[11px] text-emerald-200 mt-3">
                  Align the dustbin QR code within the frame.
                </p>
                {scanError && (
                  <p
                    role="alert"
                    className="mt-3 p-3 rounded-xl bg-red-950/60 border border-red-400/40 text-red-100 text-xs"
                  >
                    {scanError}
                  </p>
                )}
              </div>
            )}

            {scanSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between text-xs sm:text-sm font-medium animate-in fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>
                    QR Code verified:{" "}
                    <strong className="font-mono text-emerald-700">
                      {watchedBinId}
                    </strong>
                  </span>
                </div>
                <span className="text-[11px] text-emerald-600 font-semibold bg-emerald-100 px-2 py-0.5 rounded-full">
                  Auto-Filled
                </span>
              </div>
            )}

            {/* Dustbin ID Input with RHF + Zod */}
            <FormField
              control={form.control}
              name="dustbinId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold">
                    Dustbin ID{" "}
                    <span className="text-emerald-800/60 font-normal">(or enter manually)</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. BIN-DHK-104"
                      className="font-mono h-12 uppercase"
                      {...field}
                      onChange={(event) => {
                        field.onChange(event);
                        if (scanSuccess) setScanSuccess(false);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Category Selection with Shadcn + Radix RadioGroup + RHF */}
            <FormField
              control={form.control}
              name="problemCategory"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold">
                    Select Problem Category{" "}
                    <span className="text-emerald-800/60 font-normal">(Fixed Categories)</span>
                  </FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="space-y-2 pt-1"
                    >
                      {REPORT_CATEGORIES.map((cat) => (
                        <label
                          key={cat}
                          className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                            field.value === cat
                              ? "border-emerald-500 bg-emerald-50/80 text-emerald-950 font-semibold shadow-xs"
                              : "border-emerald-100/90 hover:bg-emerald-50/40 text-emerald-950/90"
                          }`}
                        >
                          <RadioGroupItem value={cat} />
                          <span className="text-sm">{cat}</span>
                        </label>
                      ))}
                    </RadioGroup>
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

            {/* Submit Button */}
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="w-full shadow-md shadow-emerald-600/25"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? "Submitting Report..." : "Submit Instant Report"}</span>
            </Button>
          </form>
        </Form>
      )}
    </div>
  );
}

export default function CitizenReportSection({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <Suspense
      fallback={
        compact ? (
          <DashboardReportsPageSkeleton />
        ) : (
          <PublicReportPageSkeleton />
        )
      }
    >
      <CitizenReportForm compact={compact} />
    </Suspense>
  );
}
