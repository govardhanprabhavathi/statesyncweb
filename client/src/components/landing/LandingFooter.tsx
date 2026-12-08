import Link from "next/link";

export function LandingFooter() {
  return (
    <footer className="bg-black">
      <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs">
        <p className="text-white/50">
          <span className="font-medium text-white">StateSync Studio.</span>{" "}
          Your workspace. Your progress. Anywhere.
        </p>

        <div className="flex flex-wrap items-center gap-6 font-mono text-white/45">
          <a href="#findings" className="transition-colors hover:text-white">
            Guarantees
          </a>
          <a href="#workflow" className="transition-colors hover:text-white">
            Workspace
          </a>
          <a href="#capabilities" className="transition-colors hover:text-white">
            Capabilities
          </a>
          <Link href="/login" className="transition-colors hover:text-white">
            Sign in
          </Link>
          <Link href="/register" className="transition-colors hover:text-white">
            Register
          </Link>
          <span className="text-white/20" aria-hidden="true">
            ·
          </span>
          <a
            href="https://www.pixcross.com"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-white"
          >
            Made by Pixcross
          </a>
        </div>
      </div>
    </footer>
  );
}
