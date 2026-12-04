import { getToolById } from "@/lib/tools/registry";

export default function HomePage() {
  const funnelTool = getToolById("JAS-TOOL-001");

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
      <div className="rounded-lg border border-[var(--jas-border)] bg-[var(--jas-surface)] p-8 shadow-xs">
        <p className="inline-block rounded-sm border border-[var(--jas-border)] bg-[var(--jas-bg)] px-2.5 py-1 text-xs font-semibold tracking-wide text-[var(--jas-fg-muted)] uppercase">
          Temporary Development Placeholder
        </p>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--jas-fg)]">
          JAS Tools — Foundation Active
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[var(--jas-fg-muted)]">
          Next.js App Router is running. Public UI screens are intentionally deferred until
          owner-approved Google Stitch designs and verified JAS Connect brand tokens are ready.
        </p>

        {funnelTool ? (
          <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-[var(--jas-border)] pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[var(--jas-fg-muted)] uppercase">
                Registered Tool
              </dt>
              <dd className="mt-0.5 font-medium text-[var(--jas-fg)]">
                {funnelTool.name} ({funnelTool.id})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--jas-fg-muted)] uppercase">
                Availability Status
              </dt>
              <dd className="mt-0.5 font-medium text-[var(--jas-fg)]">{funnelTool.status}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--jas-fg-muted)] uppercase">
                Canonical Route
              </dt>
              <dd className="mt-0.5 font-mono text-xs text-[var(--jas-fg)]">
                {funnelTool.canonicalRoute}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--jas-fg-muted)] uppercase">Slug</dt>
              <dd className="mt-0.5 font-mono text-xs text-[var(--jas-fg)]">{funnelTool.slug}</dd>
            </div>
          </dl>
        ) : null}

        <div className="mt-6 border-t border-[var(--jas-border)] pt-5">
          <a
            href="/api/health"
            className="inline-flex items-center rounded-md bg-[var(--jas-brand-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--jas-brand-primary)]"
          >
            Check /api/health
          </a>
        </div>
      </div>
    </main>
  );
}
