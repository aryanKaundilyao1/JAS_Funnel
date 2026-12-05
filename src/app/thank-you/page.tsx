import { ConfirmationView } from "@/components/confirmation/ConfirmationView";
import { buildPageMetadata, ROUTE_SEO_DEFAULTS } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/thank-you"]);

export default function ThankYouPage() {
  return <ConfirmationView />;
}
