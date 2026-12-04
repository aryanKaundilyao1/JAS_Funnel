import Link from "next/link";

/**
 * Minimal neutral development 404 boundary pending Stitch `STITCH-06` approval.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900">
        Page not found
      </h1>
      <p className="mt-3 text-sm text-neutral-600">
        The page you requested could not be found or may have moved.
      </p>
      <div className="mt-6">
        <Link
          href="/"
          className="rounded-md border border-neutral-300 bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
