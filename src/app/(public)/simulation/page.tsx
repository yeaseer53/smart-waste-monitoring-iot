import SimulationWorkspaceSection from "@/components/SimulationWorkspaceSection";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "Smart Waste Monitoring Simulation",
  "Explore an interactive IoT simulation of smart dustbins, fill-level sensors, and waste monitoring.",
  "/simulation"
);

export default function SimulationPage() {
  return <SimulationWorkspaceSection />;
}
