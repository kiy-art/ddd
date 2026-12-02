import type { ProductDetail } from "@/lib/api";

// P-019 (PDCA-2026-12-02): the search title / description of a BALL-vs-BALL
// comparison page (/compare/[pair]) say the price gap PAR. recorded and,
// only around the event, Rakuten Super SALE. Other categories keep the
// existing wording (the page decides; see app/compare/[pair]/page.tsx).
//
// Rules (景品表示法・消し忘れ防止):
// - The gap is computed here from the two products' stored Rakuten prices -
//   no number is written by hand. It is used only when BOTH prices were
//   recorded within PRICE_FRESH_DAYS (same 3 days as lib/shopOffers.ts
//   OFFER_FRESH_DAYS); otherwise no price appears at all.
// - The description names the record date ("12/1記録") so the price reads as
//   a past record, not a live or guaranteed price. No "最安" / "必ず".
// - The sale word is chosen from the clock: it appears from SALE_SHOW_FROM,
//   changes wording when the sale starts and disappears by itself at
//   SALE_END (12/11 2:00 JST, the minute after the announced 1:59). The page
//   is dynamic (revalidate = 0), so nobody has to remember to remove it.
// - No date in the <title> (pro-marketing skill 2.5); dates only in the
//   description, with the wording "予定".
//
// Pure functions with type-only imports, so `node --test` can run the test
// file without the "@/" path alias.

export const PRICE_FRESH_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

// Rakuten Super SALE 2026-12: 12/4 20:00 - 12/11 1:59 JST (楽天市場の案内).
export const SALE_START = Date.UTC(2026, 11, 4, 11, 0); // 12/4 20:00 JST
export const SALE_END = Date.UTC(2026, 11, 10, 17, 0); // 12/11 2:00 JST (exclusive)
export const SALE_SHOW_FROM = SALE_START - 7 * DAY_MS; // 11/27 20:00 JST
const SALE_PERIOD_TEXT = "12/4 20:00〜12/11 1:59";

// Search results cut a Japanese title at roughly 30-35 full-width
// characters (P-019 asked for "about 32"); the layout adds " | PAR." after it.
export const TITLE_MAX_WIDTH = 34;

export type SalePhase = "before" | "during" | null;

export function salePhase(now: number): SalePhase {
  if (now < SALE_SHOW_FROM || now >= SALE_END) return null;
  return now < SALE_START ? "before" : "during";
}

// Full-width characters count 1, ASCII 0.5 (how a Japanese title is usually measured).
export function titleWidth(text: string): number {
  let w = 0;
  for (const ch of text) w += /[\x20-\x7e]/.test(ch) ? 0.5 : 1;
  return w;
}

// Backend timestamps are naive UTC ("2026-12-01T09:51:11").
function parseUtc(iso: string): number {
  const hasZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(iso);
  return new Date(hasZone ? iso : `${iso}Z`).getTime();
}

function jstMonthDay(t: number): string {
  const d = new Date(t + 9 * 60 * 60 * 1000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

function yen(value: number): string {
  return `¥${value.toLocaleString("ja-JP")}`;
}

type PricedProduct = Pick<ProductDetail, "current_price" | "price_history">;

export type RecordedGap = {
  priceA: number;
  priceB: number;
  gap: number;
  // "12/1" or "11/30・12/1" when the two were recorded on different days
  recordedOn: string;
};

export function recordedGap(a: PricedProduct, b: PricedProduct, now: number): RecordedGap | null {
  if (a.current_price === null || b.current_price === null) return null;
  if (a.current_price <= 0 || b.current_price <= 0) return null;
  const last = (p: PricedProduct) => {
    const h = p.price_history;
    if (!h || h.length === 0) return null;
    const t = parseUtc(h[h.length - 1].recorded_at);
    return Number.isNaN(t) ? null : t;
  };
  const ta = last(a);
  const tb = last(b);
  if (ta === null || tb === null) return null;
  if (now - ta > PRICE_FRESH_DAYS * DAY_MS || now - tb > PRICE_FRESH_DAYS * DAY_MS) return null;
  const da = jstMonthDay(ta);
  const db = jstMonthDay(tb);
  const recordedOn = da === db ? da : ta < tb ? `${da}・${db}` : `${db}・${da}`;
  return {
    priceA: a.current_price,
    priceB: b.current_price,
    gap: Math.abs(a.current_price - b.current_price),
    recordedOn,
  };
}

// The longest candidate that fits TITLE_MAX_WIDTH; when none does (long
// names), the shortest one is used anyway - the product names are never cut.
// Pass the full stored names (productDisplayName): short "ブランド 型番"
// names drop years and pack sizes (監査 12/2). Long titles are accepted.
export function ballCompareTitle(nameA: string, nameB: string, gap: RecordedGap | null, phase: SalePhase): string {
  const base = `${nameA} vs ${nameB}`;
  const sale = phase === "before" ? "楽天スーパーSALE前" : phase === "during" ? "楽天スーパーSALE中" : null;
  const candidates: string[] = [];
  if (gap) {
    // The amount always carries "記録" (it is a recorded price, not a live
    // one), and during the sale the title shows no amount at all so it cannot
    // be read as the SALE price (総務の事前チェック・代表者会議 12/2 の条件).
    const g = gap.gap === 0 ? "記録価格は同じ" : `記録時の値段差${yen(gap.gap)}`;
    if (phase === "during") {
      // During the sale no amount at all, whatever the length.
      candidates.push(`${base} 比較｜${sale}`, `${base} 比較`);
      return candidates.find((c) => titleWidth(c) <= TITLE_MAX_WIDTH) ?? candidates[candidates.length - 1];
    }
    if (sale) candidates.push(`${base}｜${g}・${sale}`);
    candidates.push(`${base}｜${g}`);
  } else {
    if (sale) candidates.push(`${base} 比較｜${sale}`);
    candidates.push(`${base} 比較｜違い・価格・買い時`);
    candidates.push(`${base} 比較`);
  }
  return candidates.find((c) => titleWidth(c) <= TITLE_MAX_WIDTH) ?? candidates[candidates.length - 1];
}

// Same names as the title (the full stored names).
// Order matters: a mobile snippet shows only ~120 characters, so the
// recorded prices and the sale line come first.
export function ballCompareDescription(nameA: string, nameB: string, gap: RecordedGap | null, phase: SalePhase): string {
  const parts: string[] = [];
  if (gap) {
    parts.push(
      gap.gap === 0
        ? `${gap.recordedOn}記録の楽天市場価格は${nameA}・${nameB}とも${yen(gap.priceA)}（送料・ポイント別）。`
        : `${gap.recordedOn}記録の楽天市場価格は${nameA} ${yen(gap.priceA)}、${nameB} ${yen(gap.priceB)}（差${yen(gap.gap)}、送料・ポイント別）。`
    );
  }
  if (phase === "before") {
    parts.push(
      gap
        ? `楽天スーパーSALE（${SALE_PERIOD_TEXT}の予定）前の値段として控えて比べられます。`
        : `楽天スーパーSALE（${SALE_PERIOD_TEXT}の予定）の前に、2つの違いと価格推移を確認できます。`
    );
  }
  if (phase === "during") parts.push("楽天スーパーSALE中（12/11 1:59までの予定）は値段が変わることがあるため、販売ページで最新の価格をご確認ください。");
  parts.push("スペック・対象レベル・価格推移・買い時スコアも並べて比較。楽天市場の価格は1日1回記録しています。");
  return parts.join("");
}

