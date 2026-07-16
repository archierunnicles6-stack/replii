import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Landed — Live Demo",
  description:
    "Try Landed's real-time interview coaching demo. Mock call audio streams in and GPT suggests what to say next.",
};

export default function OverlayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
