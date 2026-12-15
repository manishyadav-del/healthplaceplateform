import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-white border-t border-[#E5ECE7] text-[#17251E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Left Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#17251E] mb-3">
                Platform
              </h3>
              <ul className="space-y-2 text-xs text-[#44584D]">
                <li>
                  <Link href="/about" className="hover:text-[#124B35] transition-colors">
                    About us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-[#124B35] transition-colors">
                    Privacy &amp; Security
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-[#124B35] transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/health" className="hover:text-[#124B35] transition-colors">
                    Blog
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#17251E] mb-3">
                Explore
              </h3>
              <ul className="space-y-2 text-xs text-[#44584D]">
                <li>
                  <Link href="/communities" className="hover:text-[#124B35] transition-colors">
                    Communities
                  </Link>
                </li>
                <li>
                  <Link href="/conditions" className="hover:text-[#124B35] transition-colors">
                    Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-[#124B35] transition-colors">
                    My Health
                  </Link>
                </li>
                <li>
                  <Link href="/treatments" className="hover:text-[#124B35] transition-colors">
                    Treatments
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#17251E] mb-3">
                Support
              </h3>
              <ul className="space-y-2 text-xs text-[#44584D]">
                <li>
                  <Link href="/contact" className="hover:text-[#124B35] transition-colors">
                    Contact us
                  </Link>
                </li>
                <li>
                  <Link href="/disclaimer" className="hover:text-[#124B35] transition-colors">
                    Health Disclaimer
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/health-journey" className="hover:text-[#124B35] transition-colors">
                    My Health Journey
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Brand & Notice */}
          <div className="md:col-span-5 md:pl-8 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2 text-[21px] font-extrabold tracking-tight text-[#18372f]">
              <span className="inline-flex items-center justify-center w-8 h-8 bg-[#176b53] text-white rounded-[9px_9px_9px_3px] text-xl font-bold leading-none">
                +
              </span>
              <span>healthhub</span>
            </Link>

            <div className="space-y-1.5 text-[11px] text-[#718078] leading-relaxed">
              <p>&copy; {new Date().getFullYear()} HealthHub. All Rights Reserved.</p>
              <p>
                Information on HealthHub is for personal tracking and educational purposes only and is not medical advice.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
