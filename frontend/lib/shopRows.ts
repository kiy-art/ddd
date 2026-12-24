import { getAmazonSearchUrl } from "@/lib/amazon";
import type { Product } from "@/lib/api";
import {
  OFFER_MAX_SHOWN_DAYS,
  ageDays,
  getLowestOffer,
  getShopOffers,
  isFresh,
  parseUtc,
  type ShopOffer,
} from "@/lib/shopOffers";
import { YAHOO_SEARCH_IS_AFFILIATE, getYahooSearchUrl } from "@/lib/yahoo";

// STEP57: every shop link on the product page - the hero's buy buttons and
// the store comparison board - is built from this one list, so both always
// show the same shops, prices, "最安" marker and tracking.
//
// Only Rakuten and Yahoo! have a real fetched price (lib/shopOffers.ts).
// Amazon and Yahoo! without a matched listing are search links, the maker
// site is a plain link - those rows never show a price or "最安".

export type ShopKey = "rakuten" | "yahoo" | "amazon" | "alpen" | "official" | "other";

// #004 / 2026-10-30 (社長A): ゴルフ5・アルペン (ValueCommerce program 2145165, 3.8%).
// The program has no MyLink/LinkSwitch, so the only link is to the store's top
// page - never a price, never "最安". pid 892736409 tells it apart from Yahoo!.
export const ALPEN_TOP_URL = "https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=3782576&pid=892736409";
export function isAlpenUrl(url: string): boolean {
  return url.includes("pid=892736409");
}

export type ShopRow = {
  key: ShopKey;
  label: string;
  url: string;
  price: number | null;
  // "price": a fetched listing price. "search": a shop search-results page.
  // "official": the maker's own page (usually list price).
  kind: "price" | "search" | "official";
  sponsored: boolean;
  updatedAt: string | null;
  // STEP74: a fetched price older than OFFER_FRESH_DAYS. Such a row is never
  // "最安", sorts after every fresh one and says how old its price is - an old
  // price must not pass for today's (景品表示法), nor send the main button to
  // whichever shop happened to be cheap last week.
  stale: boolean;
  ageDays: number | null;
  isLowest: boolean;
  note: string;
  cta: string;
  ctaType: "affiliate" | "affiliate_search" | "marketplace_search" | "official";
};

export function shopOf(url: string): { key: ShopKey; label: string } {
  if (isAlpenUrl(url)) return { key: "alpen", label: "ゴルフ5・アルペン" };
  try {
    const host = new URL(url).hostname;
    if (host.includes("rakuten.co.jp")) return { key: "rakuten", label: "楽天市場" };
    if (host.includes("amazon.co.jp") || host.includes("amazon.com")) return { key: "amazon", label: "Amazon" };
    if (host.includes("yahoo.co.jp") || host.includes("valuecommerce.com")) return { key: "yahoo", label: "Yahoo!ショッピング" };
  } catch {
    // not a parseable URL - generic label below
  }
  return { key: "other", label: "販売ページ" };
}

// 2026-11-21 (営業, v2): hide the "メーカー公式サイト" row only when it adds
// nothing AND earns nothing:
//  - an example.com dummy, or
//  - a plain Rakuten item URL that is exactly the page wrapped inside this
//    product's own Rakuten affiliate link (pc= parameter), i.e. the rewarded
//    Rakuten row already goes to the same item.
// A real maker URL, or a Rakuten URL that differs from the wrapped one, is kept.
// product_url itself is not changed (data stays; only the row is hidden).
export function isRedundantPlainLink(product: Pick<Product, "product_url" | "affiliate_url">): boolean {
  const url = product.product_url;
  if (!url) return false;
  try {
    const host = new URL(url).hostname;
    if (host === "example.com" || host.endsWith(".example.com")) return true;
    if (host.endsWith("rakuten.co.jp") && product.affiliate_url) {
      const wrapped = new URL(product.affiliate_url).searchParams.get("pc");
      return wrapped === url;
    }
  } catch {
    // unparseable URL - keep the row as before
  }
  return false;
}

export function formatUpdatedAt(iso: string | null): string | null {
  if (!iso) return null;
  const t = parseUtc(iso);
  if (Number.isNaN(t)) return null;
  return new Date(t).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export type ShopBoard = {
  rows: ShopRow[];
  // Set only when 2+ shops have a fresh price - one known price isn't
  // "the lowest" of anything.
  lowest: ShopOffer | null;
  // How much more the other priced shop(s) charge, at most.
  savings: number | null;
  // The two fresh prices are equal - no shop may be presented as cheaper.
  tie: boolean;
};

export function buildShopBoard(product: Product, rakutenUpdatedAt: string | null): ShopBoard {
  const offers = getShopOffers(product, rakutenUpdatedAt);
  const lowest = offers.length >= 2 ? getLowestOffer(offers) : null;
  const savings = lowest ? Math.max(...offers.map((o) => o.price)) - lowest.price : null;

  const tie = lowest !== null && offers[0].price === offers[1].price;

  const priced: ShopRow[] = [];
  const links: ShopRow[] = [];

  if (product.affiliate_url) {
    const shop = shopOf(product.affiliate_url);
    priced.push({
      ...shop,
      url: product.affiliate_url,
      price: product.current_price,
      kind: "price",
      sponsored: true,
      updatedAt: rakutenUpdatedAt,
      stale: false,
      ageDays: null,
      isLowest: false,
      note: "",
      cta: `${shop.label}で見る`,
      ctaType: "affiliate",
    });
  }
  if (product.yahoo_price !== null && product.yahoo_url) {
    // STEP74: a stored Yahoo! listing URL earns a referral only once it is a
    // ValueCommerce MyLink (sid/pid set) - until then it's a plain link.
    const yahooIsAffiliate = YAHOO_SEARCH_IS_AFFILIATE || product.yahoo_url.includes("valuecommerce");
    priced.push({
      key: "yahoo",
      label: "Yahoo!ショッピング",
      url: product.yahoo_url,
      price: product.yahoo_price,
      kind: "price",
      sponsored: yahooIsAffiliate,
      updatedAt: product.yahoo_updated_at,
      stale: false,
      ageDays: null,
      isLowest: false,
      note: "",
      cta: "Yahoo!ショッピングで見る",
      ctaType: yahooIsAffiliate ? "affiliate" : "marketplace_search",
    });
  }
  // Amazon: no price API yet (PA-API needs sales history first) - a tagged
  // search link, always shown so the board never reads as leaving it out.
  links.push({
    key: "amazon",
    label: "Amazon",
    url: getAmazonSearchUrl(product.name),
    price: null,
    kind: "search",
    sponsored: true,
    updatedAt: null,
    stale: false,
    ageDays: null,
    isLowest: false,
    note: "Amazonでの販売価格を確認できます",
    cta: "Amazonで価格をチェック",
    ctaType: "affiliate_search",
  });
  if (!(product.yahoo_price !== null && product.yahoo_url)) {
    links.push({
      key: "yahoo",
      label: "Yahoo!ショッピング",
      url: getYahooSearchUrl(product.name),
      price: null,
      kind: "search",
      // A MyLink once ValueCommerce's sid/pid are set (lib/yahoo.ts), else a plain search URL.
      sponsored: YAHOO_SEARCH_IS_AFFILIATE,
      updatedAt: null,
      stale: false,
      ageDays: null,
      isLowest: false,
      note: "出品一覧から価格を確認できます",
      cta: "Yahoo!で価格をチェック",
      ctaType: YAHOO_SEARCH_IS_AFFILIATE ? "affiliate_search" : "marketplace_search",
    });
  }
  links.push({
    key: "alpen",
    label: "ゴルフ5・アルペン",
    url: ALPEN_TOP_URL,
    price: null,
    kind: "search",
    sponsored: true,
    updatedAt: null,
    stale: false,
    ageDays: null,
    isLowest: false,
    note: "公式オンラインストアのトップへ移動します（商品はストア内で検索）",
    cta: "ゴルフ5・アルペンで探す",
    ctaType: "affiliate_search",
  });
  if (product.product_url && product.product_url !== product.affiliate_url && !isRedundantPlainLink(product)) {
    links.push({
      key: "official",
      label: "メーカー公式サイト",
      url: product.product_url,
      price: null,
      kind: "official",
      sponsored: false,
      updatedAt: null,
      stale: false,
      ageDays: null,
      isLowest: false,
      note: "メーカーの商品ページ（価格は販売店と異なる場合があります）",
      cta: "公式サイトを見る",
      ctaType: "official",
    });
  }

  const now = Date.now();
  for (const row of priced) {
    row.isLowest = lowest !== null && row.url === lowest.url;
    row.stale = !isFresh(row.updatedAt, now);
    row.ageDays = ageDays(row.updatedAt, now);
    // Too old to show at all: keep the listing link, drop the number.
    if (row.stale && (row.ageDays === null || row.ageDays > OFFER_MAX_SHOWN_DAYS)) row.price = null;
  }
  // Fresh prices cheapest-first; then stale ones newest-first (an old price
  // has no claim to be compared on price); then the search/maker links.
  const fresh = priced.filter((row) => !row.stale).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  const stale = priced
    .filter((row) => row.stale)
    .sort((a, b) => (b.updatedAt ? parseUtc(b.updatedAt) : 0) - (a.updatedAt ? parseUtc(a.updatedAt) : 0));
  return { rows: [...fresh, ...stale, ...links], lowest, savings, tie };
}

// "3日前の価格" for a stale row; null for a fresh one.
export function staleLabel(row: ShopRow): string | null {
  if (!row.stale) return null;
  if (row.price === null) return "価格は販売ページで確認";
  return row.ageDays !== null ? `${row.ageDays}日前の価格` : "取得日時不明の価格";
}

export const SHOP_MARKS: Record<ShopKey, { glyph: string; className: string }> = {
  rakuten: { glyph: "楽", className: "bg-[#bf0000] text-white" },
  yahoo: { glyph: "Y!", className: "bg-[#ff0033] text-white" },
  amazon: { glyph: "a", className: "bg-[#131921] text-[#ff9900]" },
  alpen: { glyph: "5", className: "bg-foreground/10 text-foreground/70" },
  official: { glyph: "公", className: "bg-foreground/10 text-foreground/60" },
  other: { glyph: "店", className: "bg-foreground/10 text-foreground/60" },
};
