import type { Metadata } from "next";
import { DocPage, readRepoFile } from "@/components/DocPage";

export const metadata: Metadata = {
  title: "API reference",
  description: "Every property and method on window._clankwriter, for scripts and AI agents.",
  alternates: { canonical: "/api" }
};

export default function ApiPage() {
  return <DocPage source={readRepoFile("meta/api/reference.md").split("## Internal message contract")[0]} />;
}
