import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://smart-waste-monitoring-iot.netlify.app";
const configuredSiteUrl = process.env.NEXT_PUBLIC_APP_URL;
const configuredHostname = configuredSiteUrl
  ? new URL(configuredSiteUrl).hostname
  : null;
const localHostnames = ["localhost", "127.0.0.1", "0.0.0.0"];

export const SITE_URL =
  configuredSiteUrl &&
  !(process.env.NODE_ENV === "production" && localHostnames.includes(configuredHostname ?? ""))
    ? configuredSiteUrl
    : DEFAULT_SITE_URL;

export function publicPageMetadata(
  title: string,
  description: string,
  path: string,
  indexable = true
): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "website",
      siteName: "DustbinTracker",
      title,
      description,
      url: path,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    robots: {
      index: indexable,
      follow: indexable,
    },
  };
}

export function dashboardPageMetadata(title: string): Metadata {
  return {
    title,
    description: "Private DustbinTracker operations dashboard.",
    robots: {
      index: false,
      follow: false,
    },
  };
}
