# 2026-12-10 Yahoo 429(上限到達)をwarning化するpatch

## 事実
- 最新error: 12/9 18:52 UTC「Yahoo: quota exhausted(429)、977件スキップ」。日次ジョブでYahoo更新16/スキップ990が続く。直近7日 error 7・warning 336(出典: 全体統括 2026-12-10_事実.md)。
- 既に1回目の429で早期停止する仕組みあり(backend/app/pipeline.py fetch_yahoo_prices、テスト test_fetch_yahoo_prices_stops_early_on_quota_exceeded)。無駄な呼び出しは増えていない。問題は「毎日1件のerrorが積まれ、目標(週error 20件以下)を押し上げる」点。

## 成果物
patch: `01_部内検討/2026-12-10_yahoo-quota-warning.patch`(git apply --check 済み)
- pipeline.py: 上限到達ログを level="warning" に。
- self_heal.py: 抽出条件を `level=="error" OR message LIKE "Yahoo: quota exhausted%"` に。warning化だけだとself_healの「利用上限のため明日自動で再開」報告が消えるため。
- tests: test_pipeline に level=="warning" の確認、test_self_heal に warning行でも quota_limited になる新テスト。
- daily_report.py の yahoo_quota_hit はlevel不問のLIKEなので影響なし。

## 適用時に走らせるテスト
`cd backend && pytest tests/test_pipeline.py tests/test_self_heal.py tests/test_daily_report.py`(ビルド不要)。

## デメリット・リスク
- 本物の枠切れ(キー失効等で429)も warning になり、error監視から見えなくなる。緩和:メッセージ判定は429かつ"AppID is denied"相当のYahooQuotaExceeded(yahoo.py の _QUOTA_EXCEEDED_MARKER)のみ。ただし警告336件に埋もれる懸念は残る(推測)。
- KPIの数字を下げるだけで根本(Yahoo 990件がほぼ毎日未更新=価格比較の鮮度)は未解決。枠自体の増減は外部要因・未確認。
- 「週20件以下」はerror定義の変更で達成しやすくなる面がある。社長/監査に定義変更として見せる必要あり。
- 工数見積: 調べる0.3h・作る0.3h・テスト0.3h・本番確認0.2h、合計約1.1h(±30%)。元に戻せる(revert)、本番データ無変更、6:00ジョブと重ならない時間に反映すれば可。

## 未確認・次の確認
- 本番ブランチ12/2以降コミットなしの原因(未確認)。
- GitHub Actions の success 表示がskip混じりか(未確認)。
- 12/8 初回開始が15:59 JST と遅い件(cron遅延か手動か、未確認)。予備cronのskip確認と日付判定は次回。
- マーケのguides.ts改題の技術確認(dateModified/lastmodのupdatedAt追従)は今夜は未実施(適用後に確認)。

使ったスキル:pro-se(rampstack-seo:seo-technical はSkillツール無しのため スキル未取得、従来どおり)
