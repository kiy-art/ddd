"use client";

import { detectShop, trackAffiliateClick, type Shop } from "@/lib/affiliateTracking";
import { trackEvent } from "@/lib/analytics";

// cta_type values (see params.cta_type at each call site) that represent a
// real outbound click to a shop/marketplace, as opposed to an internal
// navigation or a non-commercial link - only these also get the
// first-party affiliate-click record (see trackAffiliateClick).
const AFFILIATE_CTA_TYPES = new Set([
  "affiliate",
  "affiliate_search",
  "affiliate_compare",
  "marketplace_search",
  "partner_offer", // STEP75 (#004): a fitting/lesson offer - recorded as shop "partner"
]);

export default function TrackedCta({
  href,
  event,
  params,
  className,
  children,
  target,
  rel,
  productId,
  category,
  placement,
  shop,
}: {
  href: string;
  event: string;
  params?: Record<string, string | number | boolean>;
  className?: string;
  children: React.ReactNode;
  target?: string;
  rel?: string;
  // Only needed on a shop/marketplace CTA (params.cta_type one of
  // AFFILIATE_CTA_TYPES) - omit on an internal or non-commercial link.
  productId?: number;
  category?: string;
  placement?: string;
  // Set when the URL can't tell the destination (see lib/affiliateTracking.ts's Shop).
  shop?: Shop;
}) {
  const handleClick = () => {
    trackEvent(event, params);
    const ctaType = params?.cta_type;
    if (placement && typeof ctaType === "string" && AFFILIATE_CTA_TYPES.has(ctaType)) {
      const recordedShop = shop ?? (ctaType === "partner_offer" ? "partner" : detectShop(href));
      trackAffiliateClick({ productId, category, shop: recordedShop, placement });
    }
  };

  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={className}
      onClick={handleClick}
      // A middle click opens the link in a new tab without firing onClick.
      onAuxClick={(e) => {
        if (e.button === 1) handleClick();
      }}
    >
      {children}
    </a>
  );
}
