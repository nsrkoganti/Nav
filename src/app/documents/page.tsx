import type { Metadata } from "next";
import { Documents } from "@/components/BrowserOnly";

export const metadata: Metadata = { title: "Documents · Nav" };

export default function DocumentsPage() {
  return <Documents />;
}
