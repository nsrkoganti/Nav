"use client";

import dynamic from "next/dynamic";

// These views depend on the clock, the map and local storage, so they render in the browser only.
const loading = () => <div className="flex flex-1 items-center justify-center text-sm text-muted">Loading…</div>;

export const Airspace = dynamic(() => import("@/components/AirspaceView").then((m) => m.AirspaceView), { ssr: false, loading });
export const Flights = dynamic(() => import("@/components/FlightsView").then((m) => m.FlightsView), { ssr: false, loading });
export const Fleet = dynamic(() => import("@/components/FleetView").then((m) => m.FleetView), { ssr: false, loading });
export const Registry = dynamic(() => import("@/components/RegistryView").then((m) => m.RegistryView), { ssr: false, loading });
export const TechLog = dynamic(() => import("@/components/TechLogView").then((m) => m.TechLogView), { ssr: false, loading });
export const Documents = dynamic(() => import("@/components/DocumentsView").then((m) => m.DocumentsView), { ssr: false, loading });
export const Missions = dynamic(() => import("@/components/MissionsView").then((m) => m.MissionsView), { ssr: false, loading });
export const Ops = dynamic(() => import("@/components/OpsView").then((m) => m.OpsView), { ssr: false, loading });
