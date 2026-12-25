import type { Metadata } from "next";
import { DocPage, readRepoFile } from "@/components/DocPage";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "Clankwriter collects nothing. Your text never leaves your browser.",
  alternates: { canonical: "/privacy" }
};

export default function PrivacyPage() {
  return <DocPage source={readRepoFile("meta/PRIVACY_POLICY.md")} />;
}
