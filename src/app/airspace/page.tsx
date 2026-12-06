import type { Metadata } from "next";
import { Airspace } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Airspace · Nav" };

export default function AirspacePage() {
  return <Airspace />;
}
