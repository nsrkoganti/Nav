import type { Metadata } from "next";
import { Registry } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Registry · Nav" };

export default function RegistryPage() {
  return <Registry />;
}
