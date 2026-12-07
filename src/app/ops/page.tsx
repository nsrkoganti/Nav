import type { Metadata } from "next";
import { Ops } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Operations · Nav" };

export default function OpsPage() {
  return <Ops />;
}
