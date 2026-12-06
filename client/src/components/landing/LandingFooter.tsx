import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function LandingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div>
            <BrandLogo href="/" variant="light" showTagline />
            <p className="mt-3 max-w-sm text-sm text-slate-600">
              Your workspace. Your progress. Anywhere. Engineered with Next.js,
              Express, MongoDB Atlas, Socket.IO, and IndexedDB.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm font-medium text-slate-600">
            <a href="#overview" className="hover:text-slate-950">
              Overview
            </a>
            <a href="#how-it-works" className="hover:text-slate-950">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-slate-950">
              Capabilities
            </a>
            <Link href="/login" className="hover:text-slate-950">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-slate-950">
              Register
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <p>&copy; 2026 StateSync Studio. Phase 1 Foundation.</p>
          <p>Light Marketing Experience &middot; Dark Authenticated Workspace</p>
        </div>
      </div>
    </footer>
  );
}
