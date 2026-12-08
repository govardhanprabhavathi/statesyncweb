import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingSections } from "@/components/landing/LandingSections";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white selection:bg-[#00e5ff]/25 selection:text-white">
      <LandingNavbar />
      <LandingSections />
      <LandingFooter />
    </div>
  );
}
