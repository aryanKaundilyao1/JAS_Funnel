import Link from "next/link";

export function Footer() {
  return (
    <footer
      data-print-hidden="true"
      className="bg-[#002374] text-white py-12"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#D8ECD6]/20">
          <div className="md:col-span-4 flex flex-col gap-3">
            {/* Temporary text-based wordmark pending official JAS Connect logo asset */}
            <div className="inline-flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] font-display text-[16px] font-bold">
                JAS
              </span>
              <span className="font-display text-[20px] font-semibold leading-[28px] text-white">
                JAS Tools
              </span>
            </div>
            <p className="font-sans text-[15px] leading-[22px] text-[#D8ECD6] max-w-sm">
              Free business utilities by JAS Connect, built for better commercial decisions.
            </p>
          </div>

          <div className="md:col-span-2 flex flex-col gap-2.5">
            <h2 className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#D8ECD6]">
              Tools
            </h2>
            <ul className="flex flex-col gap-1.5">
              <li>
                <Link
                  href="/"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  All tools
                </Link>
              </li>
              <li>
                <Link
                  href="/funnel"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  JAS Funnel
                </Link>
              </li>
              <li>
                <Link
                  href="/requirements"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  Submit a requirement
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 flex flex-col gap-2.5">
            <h2 className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#D8ECD6]">
              Company
            </h2>
            <ul className="flex flex-col gap-1.5">
              <li>
                <Link
                  href="/about"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  About JAS Tools
                </Link>
              </li>
              <li>
                <a
                  href="https://www.jasconnect.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  JAS Connect
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 flex flex-col gap-2.5">
            <h2 className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#D8ECD6]">
              Community
            </h2>
            <ul className="flex flex-col gap-1.5">
              <li>
                <a
                  href="https://www.jasconnect.co.in/community"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  JAS Community
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 flex flex-col gap-2.5">
            <h2 className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#D8ECD6]">
              Legal
            </h2>
            <ul className="flex flex-col gap-1.5">
              <li>
                <Link
                  href="/privacy"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="font-sans text-[14px] leading-[20px] text-white hover:underline rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6]"
                >
                  Terms
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="font-sans text-[14px] leading-[20px] text-[#D8ECD6]">
            © 2026 JAS Connect. Made for builders.
          </p>
          <p className="font-sans text-[14px] leading-[20px] text-[#D8ECD6]">
            Calculations are planning estimates and do not guarantee business outcomes.
          </p>
        </div>
      </div>
    </footer>
  );
}
