import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-[#f7f9f7] border-t border-[#e5ece7] text-[#18372f]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-[9%] py-11 space-y-5">
        <Link href="/" className="inline-flex items-center gap-2 text-[21px] font-extrabold tracking-tight text-[#18372f]">
          <span className="inline-flex items-center justify-center w-8 h-8 bg-[#176b53] text-white rounded-[9px_9px_9px_3px] text-xl font-bold leading-none">
            +
          </span>
          <span>healthhub</span>
        </Link>

        <p className="text-xs text-[#718078]">
          A community for connection, private health tracking, and shared experience.
        </p>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#18372f]">
          <Link href="/about" className="hover:text-[#176b53] transition-colors">
            About
          </Link>
          <Link href="/privacy" className="hover:text-[#176b53] transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-[#176b53] transition-colors">
            Terms &amp; Conditions
          </Link>
          <Link href="/disclaimer" className="hover:text-[#176b53] transition-colors">
            Health Disclaimer
          </Link>
          <Link href="/contact" className="hover:text-[#176b53] transition-colors">
            Contact
          </Link>
        </div>

        <p className="text-[11px] text-[#89978f]">
          &copy; {new Date().getFullYear()} HealthHub. Educational &amp; personal tracking platform, not a medical service.
        </p>
      </div>
    </footer>
  );
}
