// P-019 のボール比較メタ(frontend/lib/compareSeo.ts)の単体テスト。
// 実行: cd frontend && node --test lib/compareSeo.test.mts   (Node 22.18以上。追加パッケージ不要)
import test from "node:test";
import assert from "node:assert/strict";
import {
  SALE_END,
  SALE_START,
  SALE_SHOW_FROM,
  TITLE_MAX_WIDTH,
  ballCompareDescription,
  ballCompareTitle,
  recordedGap,
  salePhase,
  titleWidth,
} from "./compareSeo.ts";

const at = (iso: string) => [{ id: 1, price: 0, recorded_at: iso }];
const p = (price: number | null, iso: string) => ({ current_price: price, price_history: at(iso) }) as never;
const NOW = Date.UTC(2026, 11, 2, 15, 0); // 12/3 0:00 JST

test("sale word appears only in the window and removes itself at 12/11 2:00 JST", () => {
  assert.equal(salePhase(SALE_SHOW_FROM - 1), null);
  assert.equal(salePhase(NOW), "before");
  assert.equal(salePhase(SALE_START), "during");
  assert.equal(salePhase(Date.UTC(2026, 11, 10, 16, 59)), "during"); // 12/11 1:59 JST
  assert.equal(salePhase(SALE_END), null);
  assert.equal(salePhase(Date.UTC(2027, 0, 1)), null);
});

test("gap is computed from stored prices and needs both to be fresh", () => {
  const g = recordedGap(p(6580, "2026-12-01T09:51:11"), p(4950, "2026-12-01T09:40:00"), NOW);
  assert.deepEqual(g, { priceA: 6580, priceB: 4950, gap: 1630, recordedOn: "12/1" });
  assert.equal(recordedGap(p(6580, "2026-11-20T09:00:00"), p(4950, "2026-12-01T09:40:00"), NOW), null);
  assert.equal(recordedGap(p(null, "2026-12-01T09:00:00"), p(4950, "2026-12-01T09:40:00"), NOW), null);
});

test("record date is shown in JST", () => {
  // 11/30 16:00 UTC = 12/1 1:00 JST
  const g = recordedGap(p(100, "2026-11-30T16:00:00"), p(200, "2026-11-30T14:00:00"), NOW);
  assert.equal(g?.recordedOn, "11/30・12/1");
});

test("title: sale word only while it fits, never 最安, names never cut", () => {
  const g = { priceA: 6580, priceB: 4950, gap: 1630, recordedOn: "12/1" };
  const short = ballCompareTitle("Titleist PRO V1", "Srixon Z-STAR", g, "before");
  // "記録時の値段差…・楽天スーパーSALE前" is too long here, so the sale word drops.
  assert.equal(short, "Titleist PRO V1 vs Srixon Z-STAR｜記録時の値段差¥1,630");
  assert.ok(titleWidth(short) <= TITLE_MAX_WIDTH);
  assert.equal(ballCompareTitle("PRO V1", "Z-STAR", g, "before"), "PRO V1 vs Z-STAR｜記録時の値段差¥1,630・楽天スーパーSALE前");
  // During the sale the title never shows an amount next to the sale word.
  const during = ballCompareTitle("Titleist PRO V1", "Srixon Z-STAR", g, "during");
  assert.equal(during, "Titleist PRO V1 vs Srixon Z-STAR 比較｜楽天スーパーSALE中");
  assert.ok(!during.includes("¥"));
  assert.equal(ballCompareTitle("Titleist PRO V1", "Srixon Z-STAR", g, null), "Titleist PRO V1 vs Srixon Z-STAR｜記録時の値段差¥1,630");
  const long = ballCompareTitle("Titleist PROV1 ローナンバー 2025年版", "Srixon Z-STAR XV 2025年モデル", g, "before");
  assert.equal(long, "Titleist PROV1 ローナンバー 2025年版 vs Srixon Z-STAR XV 2025年モデル｜記録時の値段差¥1,630");
  // Any amount in a title carries "記録".
  for (const t of [short, during, long, ballCompareTitle("A", "B", g, "during"), ballCompareTitle("A", "B", g, null)]) {
    if (t.includes("¥")) assert.ok(t.includes("記録"));
  }
  for (const t of [short, long, ballCompareTitle("A", "B", null, "before"), ballCompareTitle("A", "B", null, null)]) {
    assert.ok(!/最安|必ず/.test(t));
  }
  assert.ok(!ballCompareTitle("A", "B", null, null).includes("SALE"));
  const same = { priceA: 4950, priceB: 4950, gap: 0, recordedOn: "12/1" };
  assert.equal(ballCompareTitle("Srixon Z-STAR 9 XV", "Bridgestone B XS", same, null), "Srixon Z-STAR 9 XV vs Bridgestone B XS｜記録価格は同じ");
});

test("description names the record date and the sale period, and drops the sale after it ends", () => {
  const g = { priceA: 4800, priceB: 4950, gap: 150, recordedOn: "12/1" };
  const before = ballCompareDescription("A", "B", g, "before");
  assert.ok(before.startsWith("12/1記録の楽天市場価格はA ¥4,800、B ¥4,950（差¥150、送料・ポイント別）。楽天スーパーSALE"));
  assert.ok(before.includes("12/4 20:00〜12/11 1:59の予定"));
  const after = ballCompareDescription("A", "B", g, null);
  assert.ok(!after.includes("SALE"));
  assert.ok(!/最安|必ず/.test(before + after));
  assert.ok(!ballCompareDescription("A", "B", null, "before").includes("¥"));
  assert.ok(ballCompareDescription("A", "B", g, "during").includes("最新の価格をご確認ください"));
});

test("during the sale: never an amount, even with long names", () => {
  const g = { priceA: 6580, priceB: 4950, gap: 1630, recordedOn: "12/1" };
  const longA = "ダンロップ SRIXON Z-STAR ダイアモンド 2025 (12個入り)";
  const longB = "Titleist PROV1 ローナンバー 2025年版";
  const t = ballCompareTitle(longA, longB, g, "during");
  assert.ok(!t.includes("¥"));
  assert.equal(t, `${longA} vs ${longB} 比較`);
  assert.ok(!ballCompareTitle("A", "B", g, "during").includes("¥"));
});
