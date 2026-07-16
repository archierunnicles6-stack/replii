import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ProductStatement } from "@/components/ProductStatement";
import { MeetingHelp } from "@/components/MeetingHelp";
import { InstantMeetingNotes } from "@/components/InstantMeetingNotes";
import { RealTimeTranscription } from "@/components/RealTimeTranscription";
import { FAQ } from "@/components/FAQ";
import { CTA } from "@/components/CTA";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <div className="overflow-hidden bg-white">
      <div className="relative min-h-screen bg-[#ececec]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(0,0,0,0.05) 0.6px, transparent 0.6px)",
            backgroundSize: "3px 3px",
          }}
          aria-hidden
        />
        <div className="relative flex min-h-screen flex-col">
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
    </div>
  );
}
