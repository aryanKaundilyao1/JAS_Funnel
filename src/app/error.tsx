"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Minimal neutral development error boundary pending Stitch `STITCH-06` approval.
 * Never exposes stack traces, SQL errors, or internal system details.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Emit only a minimal non-sensitive error marker; never log stack traces or inputs.
    if (error?.digest) {
      console.error(
        JSON.stringify({
          level: "error",
          service: "jas-funnel",
          event: "client_error_boundary",
          digest: error.digest,
          timestamp: new Date().toISOString(),
        })
      );
    }
  }, [error]);

  return (
    <main
      role="alert"
      className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center"
    >
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
        Something went wrong
      </h1>
      <p className="mt-3 text-sm text-neutral-600">
        We encountered an unexpected issue while loading this view. Please try again or return to
        the home page.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md border border-neutral-300 bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
