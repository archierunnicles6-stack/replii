import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ProductStatement } from "@/components/ProductStatement";
import { MeetingHelp } from "@/components/MeetingHelp";
import { InstantMeetingNotes } from "@/components/InstantMeetingNotes";
import { RealTimeTranscription } from "@/components/RealTimeTranscription";
import { FAQ } from "@/components/FAQ";
import { CTA } from "@/components/CTA";
import { Footer } from "@/components/Footer";
import { CookieConsent } from "@/components/CookieConsent";

export default function Home() {
  return (
    <div className="overflow-x-hidden bg-white">
      <div className="relative min-h-[100svh] bg-[#d6e4ff]">
        <div className="pointer-events-none absolute inset-x-2 top-2 bottom-0 rounded-[22px] bg-[radial-gradient(ellipse_70%_60%_at_50%_40%,rgba(147,197,253,0.5)_0%,rgba(191,219,254,0.28)_45%,rgba(255,255,255,0.05)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] sm:inset-x-3 sm:top-3 sm:rounded-[28px] md:inset-x-6 md:top-4 md:rounded-[32px]" />
        <div className="relative flex min-h-[100svh] flex-col">
          <Navbar variant="landing" />
          <Hero />
        </div>
      </div>
      <main>
        <ProductStatement />
        <MeetingHelp />
        <InstantMeetingNotes />
        <RealTimeTranscription />
        <FAQ />
        <CTA />
      </main>
      <Footer />
      {/* Landing mounts its own banner so consent always appears on `/`. */}
      <CookieConsent />
    </div>
  );
}
