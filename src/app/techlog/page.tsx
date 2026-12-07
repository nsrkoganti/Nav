import type { Metadata } from "next";
import { TechLog } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Tech log · Nav" };

export default function TechLogPage() {
  return <TechLog />;
}
