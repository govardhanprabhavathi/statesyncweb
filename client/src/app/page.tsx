import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingSections } from "@/components/landing/LandingSections";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <LandingNavbar />
      <LandingSections />
      <LandingFooter />
    </div>
  );
}
