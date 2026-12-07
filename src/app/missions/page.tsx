import type { Metadata } from "next";
import { Missions } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Missions · Nav" };

export default function MissionsPage() {
  return <Missions />;
}
