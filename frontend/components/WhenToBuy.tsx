import AiBuySignal from "@/components/AiBuySignal";
import { Product } from "@/lib/api";
import { forecastMonthLabel } from "@/lib/forecast";

// 2026-11-29 (社長指示「商品ページは結局何を見ればいいか分からない。
// いつ買えばいいか・いつ下がりそうかを上に」): one card that answers
// "今買う？待つ？" first - a single headline, the price, and the forecast
// as one line. Everything it shows already existed lower on the page
// (score, price, forecast); nothing new is claimed here.

export type Headline = { icon: string; title: string; tone: "go" | "wait" | "neutral" };

function yen(v: number | null | undefined) {
  return v === null || v === undefined ? "-" : `¥${v.toLocaleString("ja-JP")}`;
}

const CONFIDENCE_LEVEL: Record<string, number> = { high: 3, medium: 2, low: 1 };
const CONFIDENCE_LABEL: Record<string, string> = { high: "高", medium: "中", low: "低" };

export function forecastLine(product: Product): { icon: string; text: string; cheaper: boolean } | null {
  const { forecast_center_price: center, forecast_target_date: date, current_price: current, forecast_trend: trend } = product;
  if (center === null || date === null || current === null || product.forecast_confidence === null) return null;
  const month = forecastMonthLabel(date).replace(/^\d+年/, "");
  const diff = current - center;
  if (trend === "down" && diff > 0) {
    return { icon: "📉", text: `${month}に約${yen(center)}まで下がりそう（今より約${yen(diff)}安く）`, cheaper: true };
  }
  if (trend === "up" && diff < 0) {
    return { icon: "📈", text: `${month}は約${yen(center)}に上がりそう（待つと約${yen(-diff)}高く）`, cheaper: false };
  }
  return { icon: "➡️", text: `${month}まで大きな値動きはなさそう`, cheaper: false };
}

export function headlineFor(product: Product, hasReliableTrend: boolean, fallbackTitle: string | null): Headline {
  const fc = forecastLine(product);
  const dropPct =
    fc?.cheaper && product.current_price && product.forecast_center_price
      ? (product.current_price - product.forecast_center_price) / product.current_price
      : 0;
  if (hasReliableTrend && (product.buy_score === "strong_buy" || product.buy_score === "buy")) {
    return { icon: "✅", title: "今が買い時", tone: "go" };
  }
  if (dropPct >= 0.03) return { icon: "⏳", title: "待つと安くなるかも", tone: "wait" };
  if (hasReliableTrend && product.buy_score === "not_buy") return { icon: "✋", title: "今は高め。待つのが無難", tone: "wait" };
  if (hasReliableTrend) return { icon: "➡️", title: "様子見でOK", tone: "neutral" };
  return { icon: "📊", title: fallbackTitle ?? "価格データを集めています", tone: "neutral" };
}

export default function WhenToBuy({
  product,
  headline,
  price,
  priceNote,
  chips,
  caution,
}: {
  product: Product;
  headline: Headline;
  price: number | null;
  priceNote: string;
  chips: { text: string; good: boolean }[];
  caution: boolean;
}) {
  const fc = forecastLine(product);
  const toneClass =
    headline.tone === "go"
      ? "border-brand/40 bg-brand/5"
      : headline.tone === "wait"
        ? "border-accent/40 bg-accent/5"
        : "border-border bg-card";

  return (
    <section aria-label="いつ買う？" className={`flex flex-col gap-4 rounded-2xl border-2 p-5 ${toneClass}`}>
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <AiBuySignal
            buyScore={product.buy_score}
            buySignalScore={product.buy_signal_score}
            historySpanDays={product.history_span_days}
            msrp={product.msrp}
            currentPrice={product.current_price}
            releaseDate={product.release_date}
            size="md"
          />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-foreground/50">いつ買う？</span>
          <p className="font-display text-xl font-semibold leading-snug text-foreground sm:text-2xl">
            <span aria-hidden="true" className="mr-1">{headline.icon}</span>
            {headline.title}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="font-num text-2xl font-semibold text-foreground">{yen(price)}</span>
            <span className="text-[11px] text-foreground/50">{priceNote}</span>
          </p>
        </div>
      </div>

      {chips.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <li
              key={c.text}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                c.good ? "bg-brand/10 text-brand dark:text-brand-light" : "bg-foreground/5 text-foreground/60"
              }`}
            >
              {c.text}
            </li>
          ))}
        </ul>
      )}

      {fc && (
        <div className="flex items-start gap-2.5 rounded-xl bg-background px-3 py-2.5">
          <span aria-hidden="true" className="text-lg leading-none">{fc.icon}</span>
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-foreground">
              <span className="mr-1.5 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold text-accent-dark">予測</span>
              {fc.text}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-foreground/45">
              <span className="whitespace-nowrap">確度</span>
              <span className="inline-flex gap-0.5" aria-label={CONFIDENCE_LABEL[product.forecast_confidence!]}>
                {[0, 1, 2].map((k) => (
                  <span
                    key={k}
                    className={`h-2 w-2 rounded-full ${k < (CONFIDENCE_LEVEL[product.forecast_confidence!] ?? 1) ? "bg-foreground/60" : "bg-foreground/15"}`}
                  />
                ))}
              </span>
            </p>
            <p className="mt-0.5 text-[10px] text-foreground/40">過去の価格からの推測で、保証ではありません</p>
          </div>
        </div>
      )}

      {caution && (
        <p className="rounded-lg bg-background px-3 py-2 text-[11px] text-foreground/60">
          ⚠️ 通常より大きく下がっています。購入前に販売ページで価格をご確認ください。
        </p>
      )}
    </section>
  );
}
