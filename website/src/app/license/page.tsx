import type { Metadata } from "next";
import { DocPage, readRepoFile } from "@/components/DocPage";

export const metadata: Metadata = {
  title: "License",
  description: "Clankwriter is free for noncommercial use. Commercial use needs a separate license.",
  alternates: { canonical: "/license" }
};

export default function LicensePage() {
  return <DocPage source={readRepoFile("LICENSE")} />;
}
