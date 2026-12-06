import type { Metadata } from "next";
import { Fleet } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Fleet · Nav" };

export default function FleetPage() {
  return <Fleet />;
}
