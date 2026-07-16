import type { Metadata } from "next";
import { Suspense } from "react";
import { LandedApp } from "@/components/app/LandedApp";

export const metadata: Metadata = {
  title: "Landed App — Live Interview Co-pilot",
  description:
    "Real-time AI coaching during interviews. Mock demo with live GPT suggestions, follow-ups, and call recap.",
};

export default function AppPage() {
  return (
    <Suspense fallback={null}>
      <LandedApp />
    </Suspense>
  );
}
