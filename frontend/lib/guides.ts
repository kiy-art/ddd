export interface GuideSection {
  heading: string;
  paragraphs: string[];
}

// Describes real backend data to embed on the guide page - never fabricated
// or hand-picked, always computed the same way the rest of the site does
// ("top_buy_signal" reuses app/ranking/page.tsx's sort, "price_drops" reuses
// lib/deals.ts's computeDeals()) so a "特集" guide is a curated entry point
// into real data, not a separate source of truth.
export interface GuideFeatured {
  kind: "top_buy_signal" | "price_drops" | "slugs";
  category?: string; // required for "top_buy_signal", ignored for "price_drops"/"slugs"
  slugs?: string[]; // required for "slugs": hand-picked product slugs (P-020), shown in this order; unavailable ones are skipped
  heading: string;
  limit?: number; // defaults to 6
  dropsHeading?: string; // P-023: up to 3 "steady, then lower" cards above the block; hidden when none
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  publishedAt: string; // ISO date, static (hand-authored content, not DB-backed)
  // ISO date of the last substantive content edit. Optional: omit = never edited since publishedAt.
  // Feeds JSON-LD dateModified and the sitemap <lastmod> (app/guides/[slug]/page.tsx, app/sitemap.ts).
  // Bump it whenever the schedule/body of a guide is rewritten (slug-kept guides such as the sale guide).
  updatedAt?: string;
  relatedCategories?: string[];
  featured?: GuideFeatured;
  // True = also show on the homepage "注目の特集ガイド" even without a `featured` data block (hand-picked entry point).
  pinned?: boolean;
  sections: GuideSection[];
  // True only for a guide app/content_optimizer.py drafted itself (see
  // aiGuideToGuide below) - every other guide here is static, hand/AI-
  // authored source content (STEP42's anti-fabrication disclosure: an
  // autonomously-published page must say so, not blend in silently).
  isAiGenerated?: boolean;
}

// Generic, well-established golf-equipment-buying knowledge, in the same
// spirit as components/CategoryGuide.tsx: no fabricated per-product claims,
// no invented statistics. Written to target real informational searches
// ("型落ち ゴルフクラブ", "ドライバー 買い替え 時期", etc.) that the site
// otherwise has zero content for, and to link back into the catalog.
export const GUIDES: Guide[] = [
  // 2026-10-12 (marketing, audited): seasonal guide for Prime Big Deal Days 2026.
  // 2026-11-01 (marketing): rewritten for Black Friday prep (sale ended 10/19). Slug kept.
  // 2026-11-08 (marketing, P-005): BF-first rewrite (title/description/PR-first/schedule section). Slug kept (same URL reused).
  // 2026-11-11 (meeting, audited): FAQ added + description aligned with body. Schedule section unchanged (Yahoo! dates not verified).
  // 2026-11-13 (marketing, audited): schedule section now states Yahoo! Shopping BF 11/22-11/29 (press reports;
  // matches the LY Corp. press release 020947 found by search, original page not opened). Other shops: unverified.
  // 2026-11-15 (marketing, EXP-022 v2): Rakuten Ichiba stated as "not announced as of 11/15" (NO dates: the 11/19 20:00 date came only from a
  // prediction article). Amazon paragraph now cites its source. Yahoo! end time stated as 11/30 (Mon) 1:59 (= official "11/29 25:59").
  // Once Rakuten's official page or an independent report confirms the dates, add them (sales dept re-check 11/16-18) before re-auditing.
  // 2026-11-18 (marketing v3 + chair, audited): Rakuten Ichiba BF 11/19 (Thu) 20:00 - 11/25 (Wed) 1:59 added, citing Rakuten Group's
  // official news release of 2026-11-12 (corp.rakuten.co.jp/news/update/2026/1112_01.html; confirmed via search summary). EXP-026.
  // 2026-11-19 (marketing v4): Amazon paragraph now states Amazon Black Friday 2026 dates (pre-sale 11/27 0:00-11/29 23:59, main sale 11/30 0:00-12/7 23:59),
  // citing Amazon Japan's official news (aboutamazon.jp/news/retail/amazon-black-friday-2026; confirmed via search listing on 2026-11-19, original page not opened).
  // 2026-11-25 (marketing, P-013; replaces the 11/21 "stage 2" patch): Amazon-first. Title/description/schedule heading/first screen lead with
  // Amazon (pre-sale 11/27-11/29, main sale 11/30-12/7; search results on 2026-11-24 agreed, original page not opened); Yahoo! ends 11/30 1:59;
  // Rakuten Ichiba past tense (ended 11/25 1:59). Apply only AFTER 2026-11-25 1:59 JST. FAQ: Amazon dates added. updatedAt 2026-11-25.
  // 2026-11-22 (11/21 meeting, audit C-1): 「公式発表」 softened to 「各社の発表による」; all three paragraphs say 「検索結果で確認し、原文ページは開いていません」. Yahoo! dates per LINE Yahoo release 020947 (no point-rate figures). description 「毎日」→「1日1回」.
  // 2026-11-26 (marketing, 11/25 meeting slot): Amazon check date 11/24 -> 11/26 (schedule paragraph and FAQ). The About Amazon original
  // (aboutamazon.jp / press.aboutamazon.com) could not be opened again (DNS / proxy 403), so 「原文ページは開いていません」 is kept; search results
  // on 2026-11-26 still show pre-sale 11/27 0:00-11/29 23:59 and main sale 11/30 0:00-12/7 23:59. No point-campaign figures added. updatedAt unchanged.
  // TODO: if the Rakuten/Amazon/Yahoo! originals are opened, record the check date and drop 「原文ページは開いていません」.
  // TODO 2026-12-08 (after Amazon ends 12/7 23:59): retitle to the year-end / New Year sale guide (same URL, slug kept); do not state dates not yet announced.
  // 2026-11-28 (marketing, P-016 v2): Rakuten Super SALE section + FAQ added; title = Rakuten SS first, BF second, no date, kept short for the h1 (slug kept).
  // Date = the coupon-use period on Rakuten Ichiba's coupon page (12/4 20:00-12/11 1:59), NOT a stated sale period; written as 「予定」.
  // The new section has no Amazon BF text (so the 12/8 Amazon deletion does not need to touch it). The 11/30 Yahoo! past-tense patch was
  // rebuilt on top of this one (see the 2026-11-30 entry below). TODO 2026-12-11 (after 1:59): Rakuten SS section/FAQ/title to past tense.
  // 2026-11-30 (marketing, 11/28 meeting order): Yahoo! Shopping BF ended 11/30 1:59 -> first-section lead, schedule heading, Yahoo! paragraph
  // and description put in past tense (the 23% point-rate sentence removed as it described an ended campaign). Apply only AFTER 2026-11-30 1:59 JST.
  // Rakuten SS section / Amazon text unchanged (one guide change per day).
  // 2026-12-11 (marketing, P-018 v2 = draft of 2026-12-01 re-checked 2026-12-11 0時台 JST; apply only AFTER 2026-12-11 1:59 JST = end of the
  // Rakuten Super SALE coupon period): retitled to the year-end / New Year (初売り) sale guide. Slug kept (same URL). Only dates confirmed in
  // official announcements are written. Amazon 初売り 2027, Rakuten 福袋・初売り 2027, Rakuten December marathon and Rakuten 大感謝祭 2026 were
  // NOT announced as of 2026-12-11 JST (written as 未発表; no dates from forecast articles). Yahoo! Shopping 超PayPay祭 12/18 0:00-12/20 25:59
  // per LINE Yahoo release 021038 (search-result summary; original page not opened in this session). Past dates (Amazon 初売り 2026 = 1/3 for
  // 5 days) are labelled as the previous event, not a forecast. The Rakuten SS section (P-016, judged no effect) is removed; finished sales are
  // reduced to one past-tense reference section. Do not add forecast dates (e.g. "例年1月3日") as this year's schedule.
  // 2026-12-25 (marketing, P-024): ended sales (Yahoo! 超PayPay祭 12/18-12/21 1:59, Rakuten 大感謝祭 12/19-12/24 1:59) removed from title/description/
  // schedule and kept only in the past-sales section. Rakuten 初売り・福袋特集2027 = from 2027-01-01 0:00 per event.rakuten.co.jp (search-result
  // summary; original page not opened; page says contents are not final). Amazon / Yahoo! 初売り 2027: not announced as of 2026-12-25 JST.
  // 2027-01-01 (marketing): title unchanged. Rakuten初売り 1/1 0:00-1/15 9:59 (corp.rakuten.co.jp 1228_01) and Amazon 初売り 1/3 9:00-1/7 23:59
  // (aboutamazon.jp amazon-2027-new-year-sale) added; both read in search results limited to the official domains, original pages not opened.
  // Yahoo! Shopping: no 初売り announcement found, only 5のつく日 1/5. Sentences give start and end times so they stay true while the sales run.
  // TODO: after 1/3 23:59 新春ポイントアップ祭 and 1/5 23:59 5のつく日 to past tense; 1/8 0:00 Amazon to past tense; 1/15 9:59 Rakuten to past tense, and drop the dates from the description.
  {
    slug: "prime-appreciation-sale-2026-golf",
    title: "年末年始・初売り2027のゴルフ用品セール｜楽天・Amazon・Yahoo!の日程と値段の確かめ方",
    description:
      "2027年の初売りの日程は、楽天市場が1月1日0時〜1月15日9時59分、Amazonが1月3日9時〜1月7日23時59分（各社の発表を1月1日に検索結果で確認）。Yahoo!ショッピングの状況と、PAR.が1日1回記録する楽天市場の価格でセール前の値段と比べる手順もまとめました。",
    publishedAt: "2026-11-08",
    updatedAt: "2027-01-01", // 1/1 Rakuten / Amazon 初売り 2027 schedules added; earlier: 12/25 P-024 year-end / New Year retitle (ended 超PayPay祭 and 大感謝祭 moved to the past-sales section, Rakuten 初売り 2027 start added); earlier: 12/18 P-021, 12/11 P-018 v2, 11/30 Yahoo! BF past tense, 11/28 P-016 Rakuten SS, 11/25 P-013 Amazon-first, 11/22 Yahoo dates, P-010, EXP-026, EXP-028
    relatedCategories: ["ball", "glove", "rangefinder", "driver"],
    featured: { kind: "price_drops", heading: "楽天市場の価格（PAR.の記録）で直近に値下がりした商品（Amazonの価格ではありません）" },
    sections: [
      {
        heading: "先に確認：2027年の初売りは、楽天市場が1月15日まで、Amazonは1月3日から7日まで",
        paragraphs: [
          "【PR】このページにはアフィリエイトリンク（広告）を含みます。リンク先で商品が購入されると、PAR.が紹介料を受け取ることがあります。",
          "楽天市場の「Rakuten初売り」は2027年1月1日（金）0時から1月15日（金）9時59分まで、Amazonの「Amazon 初売り」は1月3日（日）9時から1月7日（木）23時59分までと、各社が発表しています（1月1日時点、検索結果で確認。詳しくは下の日程の節）。Yahoo!ショッピングは、「初売り」としての日程の発表を確認できていません。",
          "初売りで買うかどうかは、割引の表示ではなく、同じ商品がこれまでいくらで売られていたかと比べると判断しやすくなります。このページでは、セール前の価格の見方と、比べる手順を整理しています。",
          "なお、PAR.はAmazonの価格を取得していません。Amazonのセール価格は、Amazonの商品ページで確認したうえで、PAR.に記録されている楽天市場の価格と並べて比べてください。",
        ],
      },
      {
        heading: "2027年の初売りの日程：楽天市場は1月1日0時〜15日9時59分、Amazonは1月3日9時〜7日23時59分",
        paragraphs: [
          "楽天市場の「Rakuten初売り」は、楽天グループの発表によると2027年1月1日（金）0時から1月15日（金）9時59分までの開催です。期間中の「新春ポイントアップ祭」は1月3日（日）23時59分までで、エントリーが必要です（エントリー前の買い物は対象外と案内されています）。価格・商品・ポイントは変わる可能性があると、特集ページに書かれています（1月1日時点、検索結果で確認し、原文ページは開いていません。出典：楽天グループ https://corp.rakuten.co.jp/news/update/2026/1228_01.html 、楽天市場 https://event.rakuten.co.jp/newyear/campaign/pointup/ 、https://event.rakuten.co.jp/newyear/shop/ ）。次のお買い物マラソンの日程は、1月1日時点で楽天市場の発表を確認できていません。",
          "Amazonの「Amazon 初売り」は、アマゾンジャパンの発表によると2027年1月3日（日）9時から1月7日（木）23時59分までの5日間の開催です。あわせて行われるポイントアップキャンペーンは、エントリーのうえ、期間中に合計10,000円（税込）以上の買い物をすると、条件に応じて最大5,000ポイントが還元されると案内されています。エントリー期間は2026年12月29日（火）0時から2027年1月7日（木）23時59分までで、対象外の商品もあります（1月1日時点、検索結果で確認し、原文ページは開いていません。出典：About Amazon https://www.aboutamazon.jp/news/retail/amazon-2027-new-year-sale ）。",
          "Yahoo!ショッピングは、1月1日時点で「初売り」としての日程の発表を確認できていません（Yahoo!ショッピングとLINEヤフーの発表を検索結果で探し、見つかりませんでした）。毎月の「5のつく日」は、1月5日（火）0時から23時59分までの開催と案内されています。開催日ごとのエントリーと支払方法の指定があるため、公式ページで条件を確認してください（検索結果で確認し、原文ページは開いていません。出典：Yahoo!ショッピング https://shopping.yahoo.co.jp/promotion/campaign/5day/ ）。",
          "日程やポイントの条件は変わることがあります。購入前に、各社の公式ページで確認してください。アルペンなどその他の店舗の年末年始のセールは、公式な日程を確認できていません。",
        ],
      },
      {
        heading: "初売りの価格の確かめ方：セール前の記録と並べる",
        paragraphs: [
          "PAR.は楽天市場の価格を1日1回記録しています。初売りが始まったあとでも、欲しい商品のPAR.の商品ページを開けば、価格推移グラフで12月までの楽天市場の価格を見られます。初売りの表示価格が、その範囲より下か上かを確かめてください（手順は下の「買う前にできる3つの確認」の節）。記録の期間が短い商品は、目安にとどめてください。",
          "年末年始は、ショップの休業で発送が遅れることがあります。価格とあわせて、各ショップの商品ページで発送の予定日も確認してください。",
          "クーポンは対象の商品・ショップや利用の条件（購入金額など）が決まっていることがあり、ポイントの付与率もエントリーなどの条件で人によって変わります。割引やポイントの表示の大きさではなく、条件を確かめたうえで、ご自身の条件での実質の負担額を、セール前の価格の範囲と並べて比べてください。",
        ],
      },
      {
        heading: "割引の表示だけで判断しない理由",
        paragraphs: [
          "セール会場の「大幅値下げ」「割引」といった表示は、何の価格と比べたものかによって意味が変わります。比べる元の価格が、実際にその価格で売られていた期間が短いものだと、値引きが大きく見えることがあります。",
          "そのため、表示の大きさよりも「この商品はここ数週間〜数か月、いくらくらいで売られていたか」を見るほうが、今の価格の位置づけをつかみやすくなります。PAR.の価格推移は、実際に記録した価格だけで描いています。",
        ],
      },
      {
        heading: "買う前にできる3つの確認（PAR.の値動き記録で確かめる）",
        paragraphs: [
          "手順1：欲しい商品のモデル名と仕様（ロフト、シャフト、フレックス、入数など）を決め、PAR.の検索やカテゴリのページから商品ページを開きます。",
          "手順2：商品ページの価格推移グラフで、楽天市場の価格がこれまでどの範囲で動いてきたかを控えます。Yahoo!ショッピングは、店舗別の今の価格で確認します。直近で下がっているのか、上がっているのか、横ばいなのかも見ておきます。記録の期間が短い商品は、目安にとどめてください。",
          "手順3：Amazonなどのセールの表示価格を、手順2で控えた価格の範囲と並べます。ポイント還元を含めた実質の負担額は、還元の条件（エントリーの有無・購入金額の合計など）によって人それぞれなので、各社の公式ページで条件を確認し、ご自身の条件で計算してください。",
          "比べるときは、同じモデル・同じスペック（ロフト、シャフト、フレックス、入数など）同士かを先に確認してください。アイアンは本数（5本セット・6本セットなど）、ボールはダース数が違うと価格を直接比べられません。",
        ],
      },
      {
        heading: "買い時スコアと価格予測もあわせて見る",
        paragraphs: [
          "PAR.の商品ページには、その商品自身の過去の価格と比べて今が割安かを示す「買い時スコア」と、これまでの値動きの傾きから計算した「価格予測」があります。どちらも楽天市場の価格の記録から計算しており、Amazonのセール価格は含みません。",
          "読み方は、ガイド「PAR.の価格予測の見方」で説明しています。スコアや予測は判断材料の一つで、値下がりを約束するものではありません。",
        ],
      },
      {
        heading: "初売りで買う前に整理しておきたいゴルフ用品",
        paragraphs: [
          "ボールやグローブのような消耗品は、いずれ買い足すものなので、まとめ買いを検討しやすい品目です。ただし、まとめ買いの前に1個あたり・1ダースあたりの価格に直して比べるのがおすすめです。",
          "距離計（レーザー距離計など）は価格帯が比較的高く、型番の違いで機能が変わります。型番まで同じ商品同士で比べてください。",
          "ドライバーやアイアンは、モデルチェンジの前後で価格が動きやすい品目です。前のモデル（型落ち）を選ぶ考え方は、ガイド「型落ちゴルフクラブは買うべき？メリットと注意点」にまとめています。",
        ],
      },
      {
        heading: "買う前の注意点",
        paragraphs: [
          "PAR.の楽天市場の価格は1日1回の更新です（Yahoo!ショッピングは取得時点の価格）。セール中は価格が短い時間で変わることがあるため、表示の価格と購入時の価格が違う場合があります。購入前に、各ショップの商品ページで最新の価格・在庫・送料を確認してください。",
          "相場から大きく外れて安い価格は、並行輸入品や販売元の違いが理由のこともあります。価格だけで決めず、販売元の情報も確認することをおすすめします。",
        ],
      },
      {
        heading: "よくある質問",
        paragraphs: [
          "Q. Amazonの初売り2027はいつからいつまでですか？ A. アマゾンジャパンの発表では、2027年1月3日（日）9時から1月7日（木）23時59分までです（1月1日時点、検索結果で確認）。ポイントアップキャンペーンにはエントリーが必要です。",
          "Q. 楽天市場の初売り（2027年）はいつまでですか？ A. 楽天グループの発表では、「Rakuten初売り」は2027年1月1日（金）0時から1月15日（金）9時59分までです（1月1日時点、検索結果で確認）。「新春ポイントアップ祭」は1月3日（日）23時59分までで、終わる日が違います。",
          "Q. Yahoo!ショッピングの初売り（2027年）はいつからですか？ A. 1月1日時点で、「初売り」としての日程の発表を確認できていません。毎月の「5のつく日」は、1月5日（火）の開催と案内されています（検索結果で確認）。",
          "Q. 初売りなら、ゴルフ用品は安くなりますか？ A. 値下がりを約束することはできません。商品ごとに、PAR.の商品ページで楽天市場の価格の推移を見て、今の価格をこれまでの範囲と並べて判断してください。",
          "Q. PAR.でAmazonのセール価格もわかりますか？ A. PAR.はAmazonの価格を取得していません。Amazonの価格はAmazonの商品ページで確認し、PAR.の楽天市場の価格の記録と並べてください。",
          "Q. 楽天市場とYahoo!ショッピングの価格はどのくらいの頻度で更新されますか？ A. 楽天市場の価格は1日1回の更新です。Yahoo!ショッピングは、取得できた時点の価格です。セール中は価格が短い時間で変わることがあるため、購入前に各ショップの商品ページで確認してください。",
        ],
      },
      {
        heading: "参考：2026年秋〜冬のセールは終了しています",
        paragraphs: [
          "楽天市場の大感謝祭は、楽天市場のページで2026年12月19日（土）20時から12月24日（木）1時59分までと案内されており、終了しました（12月25日時点、検索結果で確認し、原文ページは開いていません。出典：楽天市場 https://event.rakuten.co.jp/campaign/thanks/20261219hjhxl/bigsale/ ）。Yahoo!ショッピングの超PayPay祭は、LINEヤフーの発表によると12月18日（金）0時から12月20日（日）25時59分（12月21日（月）1時59分と同じ時刻）までの開催で、終了しました（検索結果で確認し、原文ページは開いていません。出典：LINEヤフー https://www.lycorp.co.jp/ja/news/release/021038/ ）。",
          "楽天市場の楽天スーパーSALEは、楽天市場のクーポンページでクーポンの利用期間が12月4日（金）20時から12月11日（金）1時59分までと案内されており、終了しました（案内は11月28日時点、検索結果で確認し、原文ページは開いていません。出典：楽天市場 https://event.rakuten.co.jp/campaign/supersale/20261204tlgym/shopcoupon/ ）。Amazonのブラックフライデー2026は、アマゾンジャパンの発表によると本セールが12月7日（月）23時59分までの予定で、終了しました（検索結果で確認し、原文ページは開いていません。出典：Amazon https://press.aboutamazon.com/jp/2026/11/black-friday-2026 ）。Yahoo!ショッピングのブラックフライデーは11月30日（月）1時59分に、楽天市場のブラックフライデーは11月25日に終了しました（各社の発表による。出典：LINEヤフー https://www.lycorp.co.jp/ja/news/release/020947/ 、楽天グループ https://corp.rakuten.co.jp/news/update/2026/1112_01.html ）。Amazonのプライム感謝祭2026は10月19日（月）で終了しました。",
          "終了したセールのポイントやクーポンの条件は、今は使えません。今の価格とポイントは、各ショップの商品ページで確認してください。",
        ],
      },
    ],
  },
  // 2026-10-18 (marketing): ZXi型落ち固有ガイド。一般論 why-consider-last-years-model と相互リンク(共食い回避)。
  // 楽天マラソン等の日程は公式確認後に追記する。Amazonの価格は書かない。
  {
    slug: "zxi-kataochi-kaidoki",
    title: "スリクソンZXi 型落ちの価格推移と買い時｜今買う？待つ？【PAR.】",
    description:
      "新ZXi発売後の旧ZXi(ドライバー・アイアン)は、買い時か待つべきか。PAR.が1日1回記録する楽天市場の価格推移と買い時スコアで、今の価格が過去と比べて高いか低いかを確かめる手順と、迷ったときの目安をまとめました。",
    publishedAt: "2026-10-21",
    updatedAt: "2026-11-23", // 11/22 P-012: title・descriptionのみ変更(値下がりの記録なしのため値下がり幅は書かない)
    relatedCategories: ["driver", "iron"],
    pinned: true,
    // 2026-12-17 (SE, P-020): 旧ZXi(商品コードに25が付くTRドライバー)のカード+店ボタン(placement=guide_card)。
    // アイアンのZXi5/ZXi7は価格が新ZXiの希望小売価格と同じで新旧を判別できないため置かない(未確認)。
    featured: { kind: "slugs", slugs: ["srixon-dunlop-srixon-zxi-tr-ventus-zxi6-25zxitrov6w"], heading: "PAR.に掲載中のスリクソン ZXi TR ドライバー（型番 25ZXITR…）" },
    sections: [
      {
        heading: "先に結論：仕様が決まっているなら価格の推移を見て、迷うなら試打が先",
        paragraphs: [
          "【PR】このページから進めるPAR.の商品ページには、楽天市場・Yahoo!ショッピングなどのアフィリエイトリンク（広告）が含まれます。リンク先で商品が購入されると、PAR.が紹介料を受け取ることがあります。",
          "新しいZXiシリーズの発売で、それまでのZXiは1世代前（型落ち）になりました。型落ちクラブは新作の発売後に価格が動きやすい一方、欲しいロフトやシャフトから在庫が減ることもあります。そのため、欲しい仕様が決まっているなら、過去の価格と比べて下がったところで買う。仕様に迷っているなら、価格より先に試打をする。これが基本の考え方です。",
          "「買うのは今か、待つか」は、ひとつの価格ではなく、そのモデル自身の過去の値動きと比べると判断しやすくなります。PAR.の買い時スコアは、過去の価格との比較にもとづく目安で、将来の価格を約束するものではありません。",
        ],
      },
      {
        heading: "なぜ旧ZXiは型落ちになったのか",
        paragraphs: [
          "報道によると、スリクソンの新しいドライバー「ZXi RKT」シリーズ4モデルと、新しいZXiアイアン・ユーティリティアイアンは2026年9月12日に発売されました（報道ベース。公式発表の原文は未確認）。ドライバーの希望小売価格は4モデルとも税込89,100円です。",
          "これにより、それまでのZXiシリーズは一世代前のモデルになりました。型落ち＝性能が劣る、という意味ではありません。新旧の違いは打ち方やヘッドスピードで感じ方が変わるため、差が気になる場合は試打で確かめてください。",
        ],
      },
      {
        heading: "新ZXiアイアンの希望小売価格：シャフトで価格が変わる",
        paragraphs: [
          "新ZXi5アイアンの6本セット（#5〜9、PW）の希望小売価格は、スチールシャフト装着モデルが税込171,600円、カーボンシャフト装着モデルが税込178,200円です（報道ベース。公式発表の原文は未確認）。171,600円はスチール装着モデルの価格で、カーボン装着では178,200円になります。",
          "型落ちの旧ZXiと比べるときは、本数（5本・6本セット）とシャフトの種類（スチール・カーボン）、フレックスをそろえてください。仕様が違うと、価格を直接比べられません。",
        ],
      },
      {
        heading: "実売価格は希望小売価格と大きく違うことがある",
        paragraphs: [
          "ショップの販売価格は、報じられた希望小売価格と同じとは限りません。本数・シャフト・フレックス・新品か中古かといった条件の違いや、販売店ごとの価格設定で差が出るためです。価格だけを並べず、仕様をそろえて比べてください。",
          "表示価格は掲載時点・条件のもので、日々変わります。購入前に、同じ仕様かどうかと、各ショップの最新の価格・在庫・送料を確認してください。",
        ],
      },
      {
        heading: "旧ZXiの価格をPAR.で確かめる方法",
        paragraphs: [
          "PAR.では、楽天市場の価格を1日1回記録しています(価格推移グラフ・買い時スコアは楽天市場の記録)。Yahoo!ショッピングは取得できた時点の価格を表示します。Amazonの価格は取得していません。",
          "手順1：PAR.のドライバー・アイアンのカテゴリから、旧ZXiの商品ページを開きます。手順2：価格推移グラフで、楽天市場の価格がこれまでどの範囲で動いてきたかを見ます（グラフは楽天市場の記録です。Yahoo!ショッピングは店舗別の今の価格で確認します）。手順3：買い時スコアで、今の価格が過去と比べて高いか低いかの目安を見ます。",
          "価格推移は、商品によって記録のある期間が違います。記録が短い商品は、目安として参考程度にとどめてください。",
        ],
      },
      {
        heading: "型落ちは「待てば下がる」のか",
        paragraphs: [
          "一般に、新モデルの発売後は前のモデルの価格が動きやすくなりますが、待つほど安くなるとは限りません。人気のスペックから在庫が減って、価格が下がらない、あるいは上がることもあります。",
          "目安としては、欲しいロフト・シャフトが決まっていて、在庫があるなら、過去の水準と比べて納得できる価格のときに買う。スペックが未定なら、試打してから決める。この2つで考えると、焦って買う・待ちすぎる、どちらも避けやすくなります。",
          "一般的な型落ちの考え方は、ガイド「型落ちゴルフクラブは買うべき？メリットと注意点」にまとめています。",
        ],
      },
      {
        heading: "新ZXiと旧ZXi、どちらを選ぶ？",
        paragraphs: [
          "最新の仕様や新しい技術を重視するなら新ZXi。価格を抑えたい、前作で十分と感じるなら旧ZXi、という分け方が基本です。",
          "「何ヤード違う」と言い切れる差は、個人のスイングで変わるため、このページでは書きません。可能なら両方を同じ条件で打ち比べてください。",
        ],
      },
      {
        heading: "セールを使うときの手順",
        paragraphs: [
          "手順1：モデル・ロフト・シャフトを決めます。手順2：PAR.の商品ページで、価格推移と買い時スコアを見ます。手順3：楽天市場のセールやお買い物マラソンなどの開催期間・ポイント条件は、楽天市場の公式ページで確認します（日程は変わることがあります）。手順4：ショップの評価・在庫・配送を確認し、購入画面で送料・ポイントを含めた実質の負担額を確かめます。",
          "セールの詳しい見方は、ガイド「ゴルフクラブのセール時期」もあわせてご覧ください。",
        ],
      },
      {
        heading: "買う前のチェックリスト",
        paragraphs: [
          "ロフト角・シャフトの種類と硬さ・長さ（型落ちは在庫が偏りがちです）。正規品か（並行輸入や中古でないか）。相場から大きく外れて安い場合は、理由を販売元に確認する。保証と返品の条件。送料・ポイントを含めた実質価格。",
        ],
      },
      {
        heading: "よくある質問",
        paragraphs: [
          "Q. 旧ZXiは今買って損しない？ A. 将来の価格は断定できません。過去の価格と比べて今が割安かを、買い時スコアと価格推移で確認してください。",
          "Q. 待ったほうが安くなる？ A. 下がる場合も、在庫がなくなる場合もあります。仕様が決まっているなら在庫を優先して考える方法があります。",
          "Q. ゼクシオとは別のシリーズ？ A. 別のシリーズです。ゼクシオもスリクソンもダンロップスポーツのブランドです。",
        ],
      },
      {
        heading: "価格の出典と免責",
        paragraphs: [
          "出典：新ZXiアイアンの価格・発売日は、報道記事（スポーツナビ掲載 https://sports.yahoo.co.jp/column/detail/2026080500004-spnavido ）。ZXi RKTドライバーの価格・発売日は同じく報道記事（https://sports.yahoo.co.jp/column/detail/2026080500003-spnavido ）。いずれも検索結果の要約で2026年10月18日に確認した報道ベースの情報で、原文は未確認です。",
          "PAR.の価格推移は楽天市場の記録(1日1回の更新)で、Yahoo!ショッピングは取得時点の価格です。価格は記載時点のもので、購入を保証・推奨するものではありません。購入前に各ショップの最新の表示をご確認ください。",
        ],
      },
    ],
  },
  {
    slug: "driver-comparison",
    title: "最新ドライバー比較：買い時スコアが高い順にチェック",
    description:
      "ドライバーの中から、買い時スコアが高い順に商品を並べて比較できるページです。実際の価格データに基づいた順位のみを掲載しています。",
    publishedAt: "2026-09-25",
    relatedCategories: ["driver"],
    featured: { kind: "top_buy_signal", category: "driver", heading: "買い時スコアが高いドライバー" },
    sections: [
      {
        heading: "このページの見方",
        paragraphs: [
          "以下の商品カードは、当サイトに登録されているドライバーを、その時点の買い時スコアが高い順に並べたものです。スコアは各商品の価格推移（過去の実績データ）から算出しており、順位や表示商品は価格が更新されるたびに変わります。",
          "「比較」ボタンでチェックした商品同士は、スペックや価格を並べて見比べることもできます。気になるモデルが複数ある場合は活用してください。",
        ],
      },
      {
        heading: "スコアだけで即決しない",
        paragraphs: [
          "買い時スコアはあくまで「その商品自身の過去の価格と比べて今が割安か」を示す指標であり、自分のスイングやヘッドスピードに合うかどうかまでは判断できません。スコアが高いモデルの中から、まずは自分の課題（飛距離・方向性・弾道の高さなど）に合いそうなものを絞り込み、そのうえで価格タイミングの参考にスコアを使うのがおすすめです。",
        ],
      },
    ],
  },
  {
    slug: "iron-set-comparison",
    title: "アイアンセット比較：買い時スコアが高い順にチェック",
    description:
      "アイアンの中から、買い時スコアが高い順に商品を並べて比較できるページです。実際の価格データに基づいた順位のみを掲載しています。",
    publishedAt: "2026-09-25",
    relatedCategories: ["iron"],
    featured: { kind: "top_buy_signal", category: "iron", heading: "買い時スコアが高いアイアンセット" },
    sections: [
      {
        heading: "このページの見方",
        paragraphs: [
          "以下の商品カードは、当サイトに登録されているアイアンを、その時点の買い時スコアが高い順に並べたものです。スコアは各商品の価格推移（過去の実績データ）から算出しており、順位や表示商品は価格が更新されるたびに変わります。",
          "「比較」ボタンでチェックした商品同士は、価格や買い時スコアを並べて見比べることもできます。番手構成やシャフトの違いが気になる場合は、各商品ページの詳細も合わせて確認してください。",
        ],
      },
      {
        heading: "アイアンセット選びで価格以外に見ておきたいこと",
        paragraphs: [
          "アイアンはドライバー以上に「セット構成（何番から何番まで入っているか）」や「シャフトの素材（スチール・カーボン）」で実質的な価格差が生まれやすいカテゴリです。買い時スコアが高いモデルの中から、まず自分に必要な番手構成・シャフトが揃っているかを確認したうえで、価格タイミングの参考にスコアを使うのがおすすめです。",
        ],
      },
    ],
  },
  {
    slug: "ball-price-drops",
    title: "値下がり注目ボール：直近で値下がりしたゴルフボール一覧",
    description:
      "直近の価格更新で値下がりが確認されたゴルフボールをまとめました。当サイトが記録した直近2回の価格を比べて、値下がりしていた商品を掲載しています。",
    publishedAt: "2026-09-25",
    relatedCategories: ["ball"],
    featured: { kind: "price_drops", category: "ball", heading: "直近で値下がりしたボール" },
    sections: [
      {
        heading: "このページの見方",
        paragraphs: [
          "以下は、直近の価格更新で「前回価格より安くなった」ことが実際に記録されている商品のみを一覧にしたものです。推測や予測ではなく、当サイトが記録した2つの価格（前回・今回）を比較した結果です。ただし、比べた価格が同じ販売店・同じ条件（セット内容・クーポン・送料など）のものとは限らないため、値下がり率は目安として見て、購入前に必ず販売店のページで現在の価格と条件をご確認ください。",
          "ゴルフボールは消耗品としての性質上、型落ちを待つメリットがクラブほど大きくない一方、まとめ買いのタイミングで単価を抑えやすいアイテムでもあります。値下がりを確認できたタイミングでのまとめ買いも一つの選択肢です。",
        ],
      },
      {
        heading: "該当商品がない場合",
        paragraphs: [
          "直近で値下がりが確認された商品がない場合、このページには何も表示されません。実在しない値下がりを演出することはしない方針のため、その場合は空の状態のままご案内しています。しばらく時間をおいて再度確認してみてください。",
        ],
      },
    ],
  },
  {
    slug: "why-consider-last-years-model",
    title: "型落ちゴルフクラブは買うべき？メリットと注意点",
    description:
      "型落ちモデル（1〜2世代前のクラブ）を選ぶメリットと、購入前に確認しておきたい注意点を整理しました。",
    publishedAt: "2026-09-22",
    relatedCategories: ["driver", "iron"],
    sections: [
      {
        heading: "型落ちモデルとは",
        paragraphs: [
          "「型落ちモデル」とは、メーカーが新モデルを発売したことで一世代前になったクラブのことです。ゴルフクラブ、特にドライバーやアイアンは主要メーカーが年1回ペースで新モデルを発売するため、発売から1〜2年経ったモデルは実質的に型落ち扱いとなり、店頭価格・中古相場ともに下がっていきます。",
        ],
      },
      {
        heading: "型落ちを選ぶメリット",
        paragraphs: [
          "最大のメリットは価格です。新モデルの登場とともに値下がりが進む商品もありますが、下がり方は商品ごとに違います。実際の動きはPAR.の価格推移で確認できます。",
          "性能面でも、クラブの基本設計（ヘッド構造、シャフトのラインナップなど）はモデルチェンジのたびに劇的に変わるわけではなく、毎年少しずつ改良が積み重ねられていく形が一般的です。そのため、平均的なアマチュアゴルファーにとっては、最新モデルと1世代前のモデルの違いを実際のスコアやフィーリングで明確に体感するのは簡単ではありません。",
        ],
      },
      {
        heading: "購入前に確認したい注意点",
        paragraphs: [
          "型落ちモデルは在庫が限られるため、欲しいロフト角やシャフトの硬さ（フレックス）、長さなどの組み合わせが売り切れていることがあります。欲しいスペックが決まっている場合は在庫状況を早めに確認しましょう。",
          "また、極端な低価格（相場から大きく外れた値付け）の場合は、型落ちであること自体が理由ではなく、並行輸入品や状態に問題がある個体である可能性も考えられます。価格だけで判断せず、販売元の情報も確認することをおすすめします。",
        ],
      },
      {
        heading: "型落ちモデルを探すなら",
        paragraphs: [
          "当サイトでは、各商品の価格推移を1日1回記録し、過去の水準と比べて今が割安かどうかを買い時スコアで表示しています。型落ちモデルは価格が動きやすい時期があるため、狙っているモデルがあれば継続的にチェックしてみてください。",
          "具体例として、2026年9月に新モデルが発売されたスリクソンZXiについては、ガイド「スリクソンZXi 型落ちは買い時？価格の見方と待つ目安」で詳しく整理しています。",
        ],
      },
    ],
  },
  {
    slug: "driver-buying-timing",
    title: "ドライバーの買い替えタイミングはいつがベスト？",
    description: "新モデルの発売サイクルと価格変動の関係から、ドライバー購入に適したタイミングを解説します。",
    publishedAt: "2026-09-22",
    relatedCategories: ["driver"],
    sections: [
      {
        heading: "ドライバーの発売サイクル",
        paragraphs: [
          "国内外の主要メーカーは、ドライバーの新モデルをおおむね1年に1回のペースで発売しています。発売時期はメーカーによって差がありますが、多くは年明け〜春先にかけて新製品を投入する傾向があります。",
        ],
      },
      {
        heading: "価格が動きやすいタイミング",
        paragraphs: [
          "価格が最も動きやすいのは、新モデルの発売が正式にアナウンスされた直後です。店頭・通販ともに旧モデルの在庫整理が始まり、値下げやセールの対象になりやすくなります。",
          "また、決算期（多くの小売店で3月・9月前後）やボーナス商戦期（夏・年末）も、ゴルフ用品全般のセールが実施されやすい時期です。特定モデルを狙っている場合は、これらの時期に価格をチェックしておくと良いでしょう。",
        ],
      },
      {
        heading: "「待つ」べきか「今買う」べきか",
        paragraphs: [
          "スイングスピードや弾道に明確な課題があり、最新技術によるフィッティング効果を重視したい方は、多少価格が高くても最新モデルを選ぶ価値があります。一方、価格を重視する方や、今のクラブと大きく飛距離・弾道が変わらなくても良いと考える方は、型落ちのタイミングを待つのも合理的な選択です。",
        ],
      },
      {
        heading: "価格の動きを追いかける",
        paragraphs: [
          "「型落ちになったタイミング」を狙って動く場合、実際にいつ・どれくらい値下がりするかは店舗やモデルによって差があります。当サイトの商品ページでは日々の価格推移をグラフで確認できるので、狙っているドライバーがあれば購入前に一度チェックしてみてください。",
        ],
      },
    ],
  },
  // 2026-12-01 (marketing): retitled for "安い時期" searches; added PAR.'s own price-record numbers (docs/knowledge/market_ledger.csv
  // rows 2026-11-25 driver/iron and 2026-10-20..2026-12-01 driver; basis = backend/app/kpi.py market_price_trend, newest price in the last
  // 7 days vs 23-37 days ago, +-1% = unchanged). Added featured driver cards + relatedCategories so the page has a path to shops (it had none).
  // Numbers are dated snapshots - do not refresh them without a new ledger row as the source. No sale dates written here (they live in the sale guide).
  // 2027-01-01 (marketing, P-025): title/description lead with 年末年始・初売り + one real price example. No amount in the title (it goes stale);
  // amounts in the description/body carry their dates. Example = /api/products/odyssey-ai-one-2 price_history (24,800 on every record 9/21-12/24,
  // 21,800 on 12/29-12/31). Counts = docs/knowledge/market_ledger.csv rows 2027-01-01. TODO after 1/15: drop 初売り from the title.
  {
    slug: "golf-club-sale-timing",
    title: "ゴルフクラブが安い時期はいつ？年末年始・初売りと値下がり例",
    description:
      "ゴルフクラブが安い時期の傾向と、年末年始の実際の値下がり例。PAR.が記録した楽天市場の価格では、オデッセイ Ai-ONE #2 パターが24,800円（2026年12月24日）→21,800円（12月31日）。一方、ドライバーは101商品中70商品が約1か月前とほぼ同じでした。初売りで買う前の確かめ方も紹介します。",
    publishedAt: "2026-09-22",
    updatedAt: "2027-01-01",
    relatedCategories: ["driver", "iron", "putter"],
    featured: { kind: "top_buy_signal", category: "driver", heading: "買い時スコアが高いドライバー（PAR.の価格記録から）", dropsHeading: "同じ値段が続いたあと、値下がりした用品（楽天市場・PAR.の記録）" },
    sections: [
      {
        heading: "結論：時期より「その商品の価格の記録」で決める",
        paragraphs: [
          "ゴルフクラブは、年末年始・新モデルの発売後・小売店の決算期にセールが増える傾向があります。ただし、セールの時期でも価格が変わらない商品が多いため、狙っている商品の価格の記録を見てから決めると判断しやすくなります。",
        ],
      },
      {
        heading: "年末年始の値下がり例（楽天市場・2026年12月31日の記録）",
        paragraphs: [
          "例：オデッセイ Ai-ONE #2 パターは、PAR.が記録した楽天市場の価格で、2026年9月21日から12月24日まで、記録のある日はすべて24,800円でした。12月25日に24,200円、26日に22,152円、29日に21,800円と下がり、31日の記録も21,800円です。12月24日と比べて3,000円（約12%）の差です。",
          "下がらない商品のほうが多い点にも注意してください。直近7日の価格を約1か月前（23〜37日前）と比べた12月31日時点の集計では、ドライバー101商品のうち、下がったのは21商品、上がったのは10商品、ほぼ同じ（±1%以内）は70商品でした。アイアンは65商品のうち順に10商品、6商品、49商品です。約1か月前の時期（11月下旬〜12月上旬）は、楽天市場のブラックフライデーの最終日と、楽天スーパーSALEの期間の一部を含みます。",
          "上の例は、値下がりした商品から1つを選んだものです。価格は記録した時点のもので、今の価格とは違う場合があります。送料・ポイント・クーポンは含まず、販売店や出品の違いによる差の場合もあります。初売りで買う前に、商品ページの価格推移と、販売ページの最新の価格を確認してください。",
        ],
      },
      {
        heading: "PAR.の記録で見た実際の価格の動き（2026年10月〜12月）",
        paragraphs: [
          "PAR.は掲載商品の楽天市場の価格を1日1回記録しています。直近7日の価格と約1か月前（23〜37日前）の価格を比べた2026年11月25日の集計（楽天市場のブラックフライデー 11月19日〜25日と重なる期間）では、ドライバー95商品のうち1か月前より下がっていたのは11商品、上がっていたのは6商品、変わらなかった（±1%以内）のは78商品でした。アイアンは51商品のうち、下がったのが11商品、上がったのが4商品、変わらなかったのが36商品です。",
          "2026年10月20日から12月1日までの集計（記録のある日）でも、ドライバーで1か月前より下がっていたのは毎日7〜14商品（比べた商品の約7〜16%）で、価格の変化率の中央値はどの日も0.0%でした。「セールの時期は全体が安くなる」というより、「一部の商品だけが下がる」動きです。",
          "この集計は楽天市場の表示価格で、ポイント還元・クーポン・送料は含みません。セール中はポイントやクーポンで実際の負担が下がる場合があるため、購入前に各ショップのページで条件をご確認ください。過去の動きは、今後の値下がりを保証するものではありません。",
        ],
      },
      {
        heading: "年間を通じたセールの傾向",
        paragraphs: [
          "ゴルフ用品業界全体としては、以下のようなタイミングでセールや値引きが実施されやすい傾向があります。これはあくまで一般的な業界の傾向であり、個別の店舗・商品ごとの実施を保証するものではありません。",
        ],
      },
      {
        heading: "年末年始・冬のオフシーズン",
        paragraphs: [
          "ゴルフのオフシーズンにあたる冬場は、来シーズンに向けた需要喚起のためのセールが実施されやすい時期です。年末年始のセールで型落ちモデルや旧シーズンのウェアなどが値下がりする傾向があります。",
        ],
      },
      {
        heading: "新モデル発売直後",
        paragraphs: [
          "前述の通り、各メーカーの新モデル発売直後は旧モデルの在庫整理が進むタイミングです。ドライバー・アイアンなど発売サイクルが明確なカテゴリでは特に価格が動きやすくなります。",
        ],
      },
      {
        heading: "決算期・ボーナス商戦期",
        paragraphs: [
          "小売店の決算期（3月・9月が多い）や、夏・冬のボーナス商戦期は、ゴルフ用品に限らず幅広い商材でセールが実施されやすいタイミングです。",
        ],
      },
      {
        heading: "「安いタイミング」を逃さないために",
        paragraphs: [
          "セール時期はあくまで「値下がりしやすい傾向がある時期」であり、狙っている商品が値下がりするとは限りません。上の集計のとおり、実際の価格推移を商品ごとに確認するのが近道です。当サイトでは掲載商品の価格を1日1回記録し、過去の水準と比較して「今が買い時か」をスコア化しています。値下がり中の商品は一覧ページからまとめて確認できます。",
          "年末年始・初売りのセールの日程と確かめ方は、購入ガイド一覧にあるセールのガイドにまとめています（日程は各社の発表をもとに、確認日つきで載せています）。",
        ],
      },
    ],
  },
  {
    slug: "used-vs-new-model",
    title: "中古クラブと型落ち新品、どちらがお得？選び方のポイント",
    description: "中古クラブと型落ちの新品、それぞれのメリット・デメリットを比較し、選ぶ際のポイントを解説します。",
    publishedAt: "2026-09-22",
    relatedCategories: ["driver", "iron", "putter"],
    sections: [
      {
        heading: "価格だけで比較すると",
        paragraphs: [
          "一般的に、同じモデルであれば中古クラブの方が型落ち新品よりも安く手に入る傾向があります。特に発売から数年が経過したモデルほど中古相場は下がりやすくなります。",
        ],
      },
      {
        heading: "中古クラブのメリット・注意点",
        paragraphs: [
          "中古クラブの最大のメリットは価格ですが、個体ごとの状態（フェースのキズ、シャフトのコンディションなど）にばらつきがある点には注意が必要です。信頼できる販売店ではクラブの状態をランク分けして表示していることが多いので、購入前に必ず確認しましょう。",
          "また、中古の場合はメーカー保証の対象外となるケースが一般的です。長期間安心して使いたい場合は、保証の有無も確認しておくと良いでしょう。",
        ],
      },
      {
        heading: "型落ち新品のメリット・注意点",
        paragraphs: [
          "型落ちの新品は、中古ほど安くはならないものの、未使用品ならではの状態の良さと、多くの場合メーカー保証が受けられる安心感が魅力です。欲しいスペック（ロフト角・シャフト）が在庫として残っていれば、中古よりも選択肢が確実な場合もあります。",
        ],
      },
      {
        heading: "結局どちらを選ぶべきか",
        paragraphs: [
          "「とにかく価格を抑えたい」「多少の状態のばらつきは気にしない」という方には中古クラブ、「未使用品で安心して使いたいが最新モデルにはこだわらない」という方には型落ち新品が向いています。どちらの場合も、購入前に相場感（今の価格が高いのか安いのか）を把握しておくことが失敗しない買い物の第一歩です。",
          "当サイトでは新品の価格推移と買い時スコアを日々更新しています。型落ち新品を検討する際の相場チェックにお役立てください。",
        ],
      },
    ],
  },
  {
    slug: "iron-cavity-vs-muscleback",
    title: "アイアンの選び方：キャビティバックとマッスルバックの違い",
    description: "「飛距離重視」と「操作性重視」、2つのアイアン構造の違いと、自分に合うタイプの見極め方を解説します。",
    publishedAt: "2026-09-22",
    relatedCategories: ["iron"],
    sections: [
      {
        heading: "2つの構造タイプ",
        paragraphs: [
          "アイアンは大きく「キャビティバック（中空構造）」と「マッスルバック（肉厚な一枚構造）」に分けられます。キャビティバックは重量をヘッド周辺に配置することで、多少芯を外しても飛距離・方向性が安定しやすいのが特徴です。マッスルバックは重量がヘッド中央に集中しており、芯で捉えたときの打感や操作性に優れる一方、ミスヒット時のばらつきは大きくなりやすい傾向があります。",
        ],
      },
      {
        heading: "どちらを選ぶべきか",
        paragraphs: [
          "スコアの安定を重視するなら、まずはキャビティバック系が扱いやすい選択肢です。逆に、球筋を細かくコントロールしたい上級者や、すでに安定したスイングを持つ方はマッスルバック系も検討する価値があります。近年は両者の中間的な「マッスルキャビティ」型のモデルも増えており、実際の分類はメーカー・モデルごとに幅があります。",
        ],
      },
      {
        heading: "番手構成とシャフトも合わせて確認",
        paragraphs: [
          "アイアンは何番から何番までをセットで揃えるか（番手構成）や、シャフトが純正カーボンかスチールかによっても価格や打感が変わります。すでに他のクラブ（ウェッジなど）を持っている場合は、ロフト角の間隔（ギャッピング）が揃うように番手構成を選ぶと、セット全体の距離感がつかみやすくなります。",
        ],
      },
      {
        heading: "候補を探すなら",
        paragraphs: [
          "当サイトのアイアン一覧では、各モデルの価格推移と買い時スコアを確認できます。気になるモデルがあれば、価格が動くタイミングを継続的にチェックしてみてください。",
        ],
      },
    ],
  },
  {
    slug: "putter-mallet-vs-blade",
    title: "パターの選び方：マレット型とピン型（ブレード型）の違い",
    description: "パターの2大タイプの構造的な違いと、ストロークタイプ別の選び方のポイントをまとめました。",
    publishedAt: "2026-09-22",
    relatedCategories: ["putter"],
    sections: [
      {
        heading: "マレット型とピン型",
        paragraphs: [
          "パターは主に、ヘッドが大きく安定感のある「マレット型」と、コンパクトで操作性に優れる「ピン型（ブレード型）」に分けられます。マレット型は慣性モーメントが大きく、ストローク中にヘッドがぶれにくいため、まっすぐ打ち出しやすい設計です。ピン型は感覚的にヘッドの向きをコントロールしやすく、繊細なタッチを求めるプレーヤーに好まれる傾向があります。",
        ],
      },
      {
        heading: "ストロークタイプとの相性",
        paragraphs: [
          "ストロークがまっすぐ振り子のように動く「ストレート型」の方はピン型でも構えやすい一方、ヘッドの軌道が弧を描く「アーク型」の方はマレット型の安定感が活きやすいと言われています。実際の相性は個人差が大きいため、可能であれば試打してから選ぶのが理想的です。",
        ],
      },
      {
        heading: "長さ・ライ角も重要",
        paragraphs: [
          "ヘッド形状だけでなく、シャフトの長さやライ角が体格・構え方に合っているかも、構えやすさに大きく影響します。中古・型落ちのパターを検討する際は、長さの調整（カット・延長）が可能かどうかも確認しておくと安心です。",
        ],
      },
    ],
  },
  {
    slug: "golf-ball-selection-by-swing-speed",
    title: "ゴルフボールの選び方：スイングスピード別ガイド",
    description: "ディンプル構造とコアの圧縮率（コンプレッション）から、自分のスイングに合うボールの見極め方を解説します。",
    publishedAt: "2026-09-22",
    relatedCategories: ["ball"],
    sections: [
      {
        heading: "コンプレッション（圧縮率）とは",
        paragraphs: [
          "ゴルフボールのコア（芯材）の硬さを示す指標が「コンプレッション（圧縮率）」です。一般的に、ヘッドスピードが速いプレーヤーほど高圧縮のボールでエネルギーを効率よく伝えやすく、ヘッドスピードが遅めのプレーヤーは低圧縮のボールの方がしっかり潰れて飛距離が出やすいとされています。",
        ],
      },
      {
        heading: "スピン量とアプローチ性能",
        paragraphs: [
          "ディンプル構造とカバー素材（ウレタン系・サーリン系など）の組み合わせで、グリーン周りのスピン性能が変わります。ウレタンカバーは一般的にスピン性能に優れる一方、サーリン系は耐久性とコストの面で扱いやすいという特徴があります。スコアメイクを重視するならスピン性能、コストを重視するなら耐久性、という軸で選ぶと絞り込みやすくなります。",
        ],
      },
      {
        heading: "消耗品だからこそ、価格のタイミングが重要",
        paragraphs: [
          "ボールは使用頻度に応じて買い替える消耗品のため、型落ちを待つメリットはドライバーなどのクラブほど大きくありません。複数ダースまとめ買いできるセール時期（年末年始など）を狙うのが、最も効果的な節約方法です。当サイトの値下がり中ページでは、実際に値下がりしている商品をまとめて確認できます。",
        ],
      },
    ],
  },
  // 2026-11-23 (marketing, v3 final 2026-11-27): winter x ball guide. Numbers re-fetched from the public API on 2026-11-28 0:07 JST; audit fixes from the 11/25 meeting (label "今が買い時", PR sentence "このページには…含まれます").
  // Numbers in "価格の見方" are as of 2026-11-28 0:07 JST. If this is applied after 2026-11-28, re-fetch them first (they move daily).
  {
    slug: "winter-golf-ball-selection",
    title: "冬のゴルフボール選び：寒い時期の考え方と価格の動き",
    description:
      "気温が低い時期のボールの硬さ・スピンの変化と選び方の考え方を、解説記事をもとにまとめました。PAR.が記録した楽天市場の価格の動き（時点付き）も紹介します。",
    publishedAt: "2026-11-28",
    relatedCategories: ["ball"],
    featured: { kind: "price_drops", category: "ball", heading: "楽天市場の価格（PAR.の記録）で、前回記録より下がったボール" },
    sections: [
      {
        heading: "この記事の位置づけ（PR表記）",
        paragraphs: [
          "【PR】このページには、楽天市場・Yahoo!ショッピングなどのアフィリエイトリンク（広告）が含まれます。リンク先で商品が購入されると、PAR.が紹介料を受け取ることがあります。",
          "冷えたボールの性質についての説明は、ゴルフメディアの解説記事をもとにしています。メーカー公式の見解は確認できていないため、最終的には各メーカーの説明をご確認ください。",
        ],
      },
      {
        heading: "冬は飛距離が落ちやすい理由",
        paragraphs: [
          "気温が下がると、ゴルフボールは硬くなり、ボール初速やスピン量が変わりやすいと、ゴルフメディアの解説で説明されています。あわせて、体が動きにくくなる、厚着でスイングしにくい、乾燥した路面でランが増えるなど、ボール以外の要因も重なります。落ち幅は人・コース・気温によって異なるため、ここでは具体的なヤード数は断定しません。",
        ],
      },
      {
        heading: "ボール選びの考え方：やわらかさ・スピン・耐久性",
        paragraphs: [
          "冷えたボールが硬く感じられる時期は、コンプレッション（圧縮率）が低めの「やわらかいタイプ」や、カバーがウレタンのスピン系／サーリン系などの違いを意識すると選びやすくなります。一般的には、スピン系は気温の影響を受けやすく、ディスタンス系は気温差による変化が小さいと説明されることがあります。解説によって助言は分かれ、やわらかめのディスタンス系を勧めるものも、気温差の影響を受けにくい硬めのディスタンス系を勧めるものもあります。同じタイプでも製品ごとに設計は異なります。",
          "冬用のボールを別に買う必要はありません。普段のボールが冬に合わないと感じたとき、やわらかめのモデルを1ダース試す、という程度の使い方が現実的です。",
        ],
      },
      {
        heading: "価格の見方（2026年11月28日0時時点のPAR.の記録）",
        paragraphs: [
          "PAR.が掲載しているゴルフボール124件のうち、PAR.の判定が「買い時」または「今が買い時」なのは、価格記録のある商品で16件、「待つのが無難」は93件でした（楽天市場の価格を1日1回記録した直近約1か月との比較。Amazonの価格は取得していません）。つまり、値下がりしている商品は一部で、多くは平均と近いか高めの価格です。",
          "同じモデルでも、掲載（数量・セット内容・ショップ）ごとに価格と判定が異なります。たとえばSRIXON Z-STAR XVの1ダース掲載では、2026年11月28日0時時点で表示価格が同じ4,950円でも、判定は掲載によって「今が買い時」と「待つのが無難」に分かれました（判定は掲載ごとの直近約1か月の平均との比較のためです）。数量・送料・在庫は商品ごとに違うため、購入前に販売店のページで現在の価格と条件をご確認ください。",
        ],
      },
      {
        heading: "買い時の考え方",
        paragraphs: [
          "ボールは消耗品で、型落ち待ちの効果はクラブほど大きくありません。冬は「今すぐ必要」ではない人も多く、価格の動きを見ながらまとめ買いのタイミングを選ぶ方法もあります。ただし、値下がりが今後も続くとは限らず、値上がりすることもあります。PAR.の商品ページで価格の推移を確認し、判定が「待つのが無難」のときは無理に買わない、という使い方もできます。",
        ],
      },
    ],
  },
  {
    slug: "when-to-replace-golf-clubs",
    title: "ゴルフクラブの寿命はどれくらい？買い替えのサイン",
    description: "クラブの各パーツの経年劣化の目安と、買い替えを検討すべきサインについて解説します。",
    publishedAt: "2026-09-22",
    sections: [
      {
        heading: "クラブに「寿命」はあるのか",
        paragraphs: [
          "ゴルフクラブは家電製品のように明確な寿命があるわけではありませんが、使用頻度や保管状況によってパフォーマンスが徐々に変化していきます。特にウェッジやアイアンのフェース面は使用とともに摩耗し、スピン性能が落ちていく傾向があります。",
        ],
      },
      {
        heading: "パーツ別の目安",
        paragraphs: [
          "ウェッジ・アイアンは、フェースの溝（スコアライン）の摩耗によりスピン性能が落ちるため、頻繁に使う方は数年でのリフレッシュが検討対象になります。ドライバー・フェアウェイウッドはヘッド自体の劣化は緩やかですが、シャフトの経年劣化（しなりの変化）は使用年数とともに進みます。グリップはゴム素材の劣化が早く、握りの滑りやすさが変わるため、他のパーツより短いサイクルでの交換が一般的に推奨されています。",
        ],
      },
      {
        heading: "買い替えを検討したいサイン",
        paragraphs: [
          "以前と同じスイングをしているのに、以前より球が上がらない・スピンがかからないと感じる場合は、フェースの摩耗が一因である可能性があります。グリップが滑りやすくなった、ヘッドに目立つ傷やへこみがある、といった見た目の変化も買い替え検討の分かりやすいサインです。",
        ],
      },
      {
        heading: "買い替えるなら価格のタイミングも意識する",
        paragraphs: [
          "買い替えを決めたら、型落ちモデルや現行モデルの価格推移を確認してからの購入がおすすめです。当サイトでは主要モデルの価格を1日1回記録し、過去の水準と比較して「今が買い時か」を買い時スコアとして表示しています。",
        ],
      },
    ],
  },
  {
    slug: "how-to-read-price-forecast",
    title: "PAR.の価格予測の見方：「今買う」か「待つ」かを判断するには",
    description:
      "商品ページに表示される価格予測（予測レンジ・予測信頼度）が何を根拠にしているか、正しい読み方を解説します。",
    publishedAt: "2026-09-22",
    sections: [
      {
        heading: "価格予測は「過去の実績データ」から計算しています",
        paragraphs: [
          "PAR.の商品ページに表示される「PRICE FORECAST（価格予測）」は、AIが未来を言い当てているわけではありません。その商品自身の過去の価格推移（実績データ）から傾向線を計算し、その傾向がこのまま続いた場合に約1〜1.5ヶ月後の価格がどのあたりになりそうかを、単一の数字ではなく「予測レンジ（幅）」として示しています。",
          "画面上では、実際に記録された価格（実線）と、そこから先の予測（点線・網掛けのエリア）を明確に分けて表示しています。「ここからは予測です」という注記がある部分は、事実ではなく推測である点にご注意ください。",
        ],
      },
      {
        heading: "予測信頼度は「当たる確率」ではない",
        paragraphs: [
          "予測には「高・中・低」の3段階の「予測信頼度」が付いています。これは予測が「当たる確率」を示すものではなく、計算に使える過去データの量・期間に基づく確度です。価格データの蓄積期間が短い商品（登録されたばかりの商品など）は、たとえ傾向自体ははっきり見えても信頼度は低めに表示されます。",
          "また、十分なデータ（最低でも2週間・4件以上の価格記録）が蓄積されていない商品には、価格予測自体を表示していません。存在しないデータから無理に予測値を作ることはしない、というのがPAR.の方針です。",
        ],
      },
      {
        heading: "「買い時スコア」と数字が違って見えることがある理由",
        paragraphs: [
          "商品ページの買い時スコアと価格予測は、どちらも同じ価格データから計算していますが、見ている観点が異なります。買い時スコアは「今の価格が過去30日平均と比べてどうか」を中心に見ており、価格予測は「これまでの値動きの傾き」を中心に見ています。そのため、まれに「買い時スコアは様子見だが、傾向としては値下がり方向」といったケースも起こり得ます。両方の数字を照らし合わせて判断材料にしてください。",
        ],
      },
      {
        heading: "今できないこと",
        paragraphs: [
          "現時点の価格予測は、その商品自身の価格推移だけを根拠にしています。「次期モデルがいつ発売されるか」「発売サイクルは何年周期か」といった情報は、各商品の発売日データが十分に蓄積されていないため、まだ予測に反映していません。将来的にデータが揃い次第、対応を検討しています。",
          "同様に、天候やゴルフ用品業界全体の季節的な傾向についても、商品固有の予測としてではなく、カテゴリごとの一般的な参考情報として別セクションで案内しています。",
        ],
      },
      {
        heading: "「今買う」か「待つ」かの判断材料として使うには",
        paragraphs: [
          "価格予測セクションには「今買う場合」の現在価格と「待つ場合の予測」のレンジを並べて表示しており、待った場合にどれくらいの差額が見込めそうかも確認できます。ただしこれは判断材料の提示であり、「待った方が得」と断定するものではありません。欲しいタイミングで欲しい商品が買えることの価値も踏まえて、最終的な判断はご自身で行ってください。",
        ],
      },
    ],
  },
  {
    slug: "golf-gift-glove-ball-guide",
    title: "ゴルフ ギフトにグローブ・ボール：価格帯の目安と選び方",
    description:
      "ゴルフ好きへのギフトに使いやすいグローブ・ボールを、PAR.が記録した楽天市場の価格帯(2026年11月16日時点)で整理。サイズ・利き手・入数の選び間違いを防ぐ手順も解説します。",
    publishedAt: "2026-11-16",
    relatedCategories: ["glove", "ball"],
    pinned: false,
    sections: [
      {
        heading: "この記事の位置づけ(PR表記)",
        paragraphs: [
          "【PR】このページにはアフィリエイト広告(楽天市場・Yahoo!ショッピング等)へのリンクが含まれます。リンク先で購入されると、PAR.に報酬が入ることがあります。掲載の順序や内容は、報酬の有無で変えていません。",
          "価格帯の数字は、PAR.が記録した楽天市場の掲載価格から計算しています(Yahoo!ショッピングの価格は含みません)。Amazonの価格は取得していません。販売店・セット内容・クーポン・送料で変わるため、購入前に販売店のページで必ず現在の価格と条件をご確認ください。",
        ],
      },
      {
        heading: "ギフトで失敗しにくいのは消耗品(グローブ・ボール)",
        paragraphs: [
          "クラブは相手の好みやスペックに合わせる必要があり、贈り物としては難しくなりがちです。グローブとボールは消耗品で、使い切れること、価格帯が幅広いことから、ギフトに選ばれやすいジャンルです(一般的な選び方であり、PAR.の販売データではありません)。",
          "ただしどちらも「相手の使っているもの」に合わせないと使われないことがあります。贈る前に、普段使っているメーカー・モデル・サイズをさりげなく確認するのが一番の近道です。",
        ],
      },
      {
        heading: "グローブの価格帯(PAR.の記録 2026年11月16日時点)",
        paragraphs: [
          "PAR.が記録しているゴルフグローブは59商品で、現在価格の中央値は約1,980円でした。2,000円未満が30商品、2,000円台が10商品、3,000〜4,999円が11商品、5,000〜7,999円が6商品、8,000円以上が2商品でした。5枚セットなど複数枚の商品も含まれるため、1枚あたりの価格ではない商品があります。",
          "ブランド別の中央値は、FootJoy(29商品)が約2,500円、Titleist(13商品)が約2,512円、Callaway(6商品)が約1,730円でした。出典:PAR.公開API(2026年11月16日取得)。",
          "グローブは、利き手(左手用・右手用)とサイズ(cm)を間違えると使えません。ゴルフでは一般に利き手と逆の手にはめるため、「右利き=左手用」の商品が多くあります。商品名の「左手用」「右利き」の書き方は店舗によって異なるので、商品ページで装着する手を確認してください。",
        ],
      },
      {
        heading: "ボールの価格帯(PAR.の記録 2026年11月16日時点)",
        paragraphs: [
          "PAR.が記録しているゴルフボールは117商品で、現在価格の中央値は約6,660円でした。3,000〜4,999円が33商品、5,000〜7,999円が56商品、8,000〜11,999円が13商品、12,000円以上が15商品でした。入数(1ダース・複数ダース)が商品ごとに違うため、同じ価格帯でも1球あたりの値段は同じではありません。",
          "ブランド別の中央値は、Srixon(45商品)が約5,280円、Titleist(37商品)が約7,370円、Bridgestone(20商品)が約6,930円でした。出典:PAR.公開API(2026年11月16日取得)。",
          "ボールは、相手が普段使っているブランド・シリーズに合わせると外しにくくなります。わからない場合は、モデル名ではなく「入数」「価格帯」を基準に選ぶ方法もあります。",
        ],
      },
      {
        heading: "贈る前の確認リスト",
        paragraphs: [
          "グローブ:①利き手と装着する手 ②サイズ(cm) ③普段使うメーカー ④1枚か複数枚セットか。ボール:①普段使うブランド・シリーズ ②入数(1ダースか複数ダースか) ③色(白・イエロー等)。",
          "時期に余裕があれば、販売店の返品・交換の条件(ギフト用の場合の扱いを含む)も確認してください。条件は販売店ごとに違います。",
        ],
      },
      {
        heading: "価格を確かめるときの使い方",
        paragraphs: [
          "PAR.の商品ページでは、記録している期間の価格の動きと、買い時の判定(「買い時」「様子見」「待つのが無難」)を確認できます。判定は記録した価格だけから計算した目安で、今後の値下がりを約束するものではありません。ブラックフライデーなど各社のセール期間は、公式の発表か報道で確認できたものだけを、出典と確認日を付けてセール特集のガイドに載せています。",
        ],
      },
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

// STEP42: AI-authored guides (see app/content_optimizer.py's new_guide
// action) live in the DB, not this static file, so they're fetched
// separately and converted to the same shape the rest of this app already
// renders - one rendering path, not two that could drift apart.
function aiGuideToGuide(g: import("./api").AiGuideArticle): Guide {
  return {
    slug: g.slug,
    title: g.title,
    description: g.description,
    publishedAt: g.published_at,
    relatedCategories: g.related_categories.length > 0 ? g.related_categories : undefined,
    featured:
      g.featured_kind && g.featured_category
        ? {
            kind: g.featured_kind,
            category: g.featured_category,
            heading: g.featured_heading ?? "関連する注目商品",
            limit: g.featured_limit ?? undefined,
          }
        : undefined,
    sections: g.sections,
    isAiGenerated: true,
  };
}

// Static lookup first (fast, no network) - only falls back to the AI-
// authored DB-backed guides (fetched via GET /api/guides/{slug}) when the
// slug isn't one of the hand/AI-authored guides above. Returns undefined
// (never throws) when neither has it, so callers can notFound().
export async function getGuideBySlug(slug: string): Promise<Guide | undefined> {
  const staticGuide = getGuide(slug);
  if (staticGuide) return staticGuide;

  const { getAiGuide } = await import("./api");
  try {
    return aiGuideToGuide(await getAiGuide(slug));
  } catch {
    return undefined;
  }
}

// Same "static first, then AI-authored" merge for the /guides index page.
export async function listAllGuides(): Promise<Guide[]> {
  const { getAiGuides } = await import("./api");
  let aiGuides: Guide[] = [];
  try {
    aiGuides = (await getAiGuides()).map(aiGuideToGuide);
  } catch {
    aiGuides = [];
  }
  return [...GUIDES, ...aiGuides];
}
