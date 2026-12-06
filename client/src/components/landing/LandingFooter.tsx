import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function LandingFooter() {
  return (
    <footer className="border-t border-[#111827]/[0.08] bg-[#f5f7fa]">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div className="space-y-2">
            <BrandLogo href="/" variant="light" />
            <p className="max-w-sm text-sm text-[#4b5565]">
              Your workspace. Your progress. Anywhere.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-[#4b5565]">
            <a href="#overview" className="hover:text-[#111827]">
              Overview
            </a>
            <a href="#how-it-works" className="hover:text-[#111827]">
              Workflow
            </a>
            <a href="#capabilities" className="hover:text-[#111827]">
              Capabilities
            </a>
            <Link href="/login" className="hover:text-[#111827]">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-[#111827]">
              Register
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-[#111827]/[0.08] pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#6b7487]">
          <p>&copy; 2026 StateSync Studio</p>
          <p>Next.js &middot; Express &middot; MongoDB Atlas &middot; Socket.IO &middot; IndexedDB</p>
        </div>
      </div>
    </footer>
  );
}
