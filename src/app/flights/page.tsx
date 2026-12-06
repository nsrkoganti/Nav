import type { Metadata } from "next";
import { Flights } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Flights · Nav" };

export default function FlightsPage() {
  return <Flights />;
}
