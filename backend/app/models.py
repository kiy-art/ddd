import datetime
import json

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

# app/content_optimizer.py's decision log (STEP42) - what it decided, why,
# and (once evaluated) whether it actually helped.
OPTIMIZATION_ACTION_TYPES = ["rewrite_product", "new_guide", "reorder_homepage"]
OPTIMIZATION_ACTION_STATUSES = ["applied", "reverted", "failed"]
# "inconclusive": the copy being measured was replaced mid-window, so the
# effect can't be attributed to this decision (STEP43).
OPTIMIZATION_VERDICTS = ["improved", "no_change", "worse", "inconclusive"]

CATEGORIES = ["driver", "iron", "wedge", "putter", "ball", "glove", "rangefinder", "other"]

# Which real outbound destination a click went to - "official" covers the
# manufacturer's own product page (no affiliate relationship, still worth
# counting separately from a marketplace link).
#
# STEP75 (approval #004): "alpen" is Golf5/Alpen via ValueCommerce - a
# shop, recorded explicitly because a valuecommerce.com URL alone would be
# mistaken for Yahoo!. "partner" is a fitting/lesson offer slot (not a
# shop): PARTNER_OFFER_SHOPS are counted apart from the shop click rate
# (see kpi.py's shop_clicks / partner_clicks).
PARTNER_OFFER_SHOPS = ["partner"]
AFFILIATE_SHOPS = ["amazon", "rakuten", "yahoo", "official", "alpen", *PARTNER_OFFER_SHOPS]

BUY_SCORES = ["strong_buy", "buy", "neutral", "not_buy", "insufficient_data"]

# The manufacturer's own stated target skill level for this specific model
# (e.g. PING explicitly markets G440 MAX as its most forgiving/beginner-
# friendly driver in the line, and G440 LST as a lower-spin better-player
# model) - researched per product from official product pages/press
# releases, never inferred from price or guessed. "all_levels" is for a
# model a manufacturer explicitly positions as broadly suitable, not a
# default for "unresearched" (that's None).
SKILL_LEVELS = ["beginner", "all_levels", "advanced"]

# Likewise the manufacturer's own stated performance emphasis for this
# model within its lineup (a "MAX"/forgiveness variant vs an "LS"/low-spin
# distance variant vs a "Tour"/control-shaping variant, etc).
PERFORMANCE_TYPES = ["distance", "forgiveness", "control", "balanced"]


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(255))
    brand: Mapped[str] = mapped_column(String(255))
    category: Mapped[str] = mapped_column(String(50), index=True)
    model_number: Mapped[str | None] = mapped_column(String(255), nullable=True)
    image_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    product_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    affiliate_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)

    # Manually-curated facts, not touched by the daily price-fetch pipeline
    # (unlike current_price/average_price/etc below, which sync_product_analysis
    # recomputes from price history every run). msrp is the manufacturer's
    # suggested retail price at launch - a fixed reference point so "XX% off"
    # can mean something concrete, not just "below its own rolling average"
    # (which can itself already be a discounted price).
    msrp: Mapped[int | None] = mapped_column(Integer, nullable=True)
    release_date: Mapped[datetime.date | None] = mapped_column(Date, nullable=True)

    # Manufacturer-stated lineup positioning (see SKILL_LEVELS/PERFORMANCE_TYPES
    # above) and whether this is still the brand's current model in this
    # category as of when it was last checked - all three researched facts,
    # None meaning "not researched yet", never a guess from price/specs we
    # don't actually have.
    skill_level: Mapped[str | None] = mapped_column(String(20), nullable=True)
    performance_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_current_generation: Mapped[bool | None] = mapped_column(Boolean, nullable=True)

    # Rakuten Ichiba's own real-time bestseller rank for this product's
    # category (see app/popularity.py) - refreshed on every sync, and
    # cleared (not left stale) the moment the product drops out of that
    # ranking, unlike msrp/release_date above.
    popularity_rank: Mapped[int | None] = mapped_column(Integer, nullable=True)
    popularity_updated_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)

    # A second, independent price source (Yahoo!ショッピング, see app/yahoo.py)
    # alongside the Rakuten-sourced current_price below - auto-synced the
    # same way, cleared (not left stale) when a fetch finds no match. Never
    # feeds into buy_score/price_change_percent/forecast_*, which stay
    # anchored to the single Rakuten-sourced price_history series so the
    # existing analysis isn't disturbed by a second, independently-noisy
    # source; it exists purely for the store comparison table.
    yahoo_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    yahoo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    yahoo_updated_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)
    # STEP56: when a Yahoo lookup last completed (match or no match) - only
    # used to order the next run's lookups, oldest first.
    yahoo_checked_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)

    current_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    previous_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    lowest_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    average_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    price_change_percent: Mapped[float | None] = mapped_column(Float, nullable=True)
    buy_signal_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    history_span_days: Mapped[int] = mapped_column(Integer, default=0)

    buy_score: Mapped[str] = mapped_column(String(30), default="insufficient_data")
    buy_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Short-term price forecast (see app/forecast.py). All nullable: a
    # product without enough price history simply has no forecast rather
    # than a fabricated one - never backfilled with a guess.
    forecast_confidence: Mapped[str | None] = mapped_column(String(10), nullable=True)
    forecast_center_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    forecast_low_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    forecast_high_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    forecast_target_date: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)
    forecast_trend: Mapped[str | None] = mapped_column(String(10), nullable=True)
    forecast_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    # True for a product auto-discovered via the Rakuten catalog-search
    # pipeline (see app/discovery.py) that an admin hasn't reviewed yet.
    # Hidden from every public endpoint regardless of buy_score until an
    # admin approves it — auto-discovery has no human curation checking
    # brand/model/category are actually correct, unlike a manually-entered
    # or CSV-imported product.
    pending_review: Mapped[bool] = mapped_column(Boolean, default=False)

    ai_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_caution: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_generated_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)
    ai_content_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    # STEP43: id of the AiOptimizationAction whose goal/style currently
    # governs this product's ai_* copy (None = routine ai.py copy). Lets
    # pipeline.sync_product_analysis keep an optimizer rewrite's approach
    # when price facts change (instead of silently reverting to routine
    # copy the next day), and lets evaluate_past_actions tell whether the
    # copy it's measuring is still the one that decision produced.
    ai_copy_source_action_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # STEP68: which search intent this page's <title> leads with (an
    # app/seo_intent.py key, set by content_optimizer's retitle action from
    # real Search Console queries). None = the default title.
    seo_title_intent: Mapped[str | None] = mapped_column(String(20), nullable=True)

    # STEP61: the seller's stated specs (loft, shaft, ...) as a JSON object
    # {spec key: value as written}, parsed from the matched Rakuten
    # listing's description (app/spec_extractor.py). Read via .specs.
    specs_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    @property
    def specs(self) -> dict[str, str]:
        if not self.specs_json:
            return {}
        try:
            data = json.loads(self.specs_json)
        except ValueError:
            return {}
        return {str(k): str(v) for k, v in data.items()} if isinstance(data, dict) else {}

    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    price_history: Mapped[list["PriceHistory"]] = relationship(
        back_populates="product", cascade="all, delete-orphan", order_by="PriceHistory.recorded_at"
    )


# 2026-12-31 (SE): data/sample_products.csv was imported three times on
# 2026-09-20 (UTC 17:27-17:30) for product ids 1-6. Those are sample prices,
# not prices seen at a shop, so they are left out of lowest/average prices and
# the graph. The rows stay in the database.
SAMPLE_PRICE_WINDOW = (
    datetime.datetime(2026, 9, 20, 17, 27),
    datetime.datetime(2026, 9, 20, 17, 30),
)
SAMPLE_PRODUCT_IDS = range(1, 7)


def is_sample_price(row) -> bool:
    start, end = SAMPLE_PRICE_WINDOW
    return row.product_id in SAMPLE_PRODUCT_IDS and start <= row.recorded_at < end


class PriceHistory(Base):
    __tablename__ = "price_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), index=True)
    price: Mapped[int] = mapped_column(Integer)
    recorded_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())

    product: Mapped["Product"] = relationship(back_populates="price_history")


class PriceAlert(Base):
    """A "notify me when this drops below ¥X" subscription (spec: price-drop
    alerts). Delivery is email via Resend (see app/email.py,
    pipeline.send_price_alert_notifications) - a no-op until RESEND_API_KEY
    is configured, in which case this still only lets an admin see which
    alerts have already crossed their target (see routers/admin.py's
    list_price_alerts)."""

    __tablename__ = "price_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), index=True)
    email: Mapped[str] = mapped_column(String(255), index=True)
    target_price: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())
    notified_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)
    # STEP75 (approval #003): the secret in the unsubscribe link every alert
    # email carries - unguessable (secrets.token_urlsafe), never the row id.
    unsubscribe_token: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    # When the subscriber ticked "agree to the privacy policy". NULL on the
    # rows registered before the policy existed - those are never mailed
    # (see pipeline.send_price_alert_notifications).
    consented_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)

    product: Mapped["Product"] = relationship()


class ContactMessage(Base):
    """A message submitted through the public /contact form. No email
    provider is configured (see PriceAlert above for the same constraint),
    so this only records the message for an admin to read in the admin
    panel - nothing is sent automatically."""

    __tablename__ = "contact_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    email: Mapped[str] = mapped_column(String(255), index=True)
    message: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())
    read_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)


class AffiliateClick(Base):
    """A single outbound click on a shop/affiliate link (Amazon search,
    Rakuten, Yahoo!ショッピング, or a plain manufacturer link) from a product
    card, product detail page, or comparison view. GA4 already receives the
    same event client-side (see frontend/lib/analytics.ts's trackEvent), but
    that data is only reachable through the GA4 Data API (see
    analytics_ga4.py), which requires separate credentials that may not be
    configured. This table is the site's own first-party record, so the
    admin dashboard's click-count metrics never depend on GA4 being set up."""

    __tablename__ = "affiliate_clicks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("products.id", ondelete="SET NULL"), nullable=True, index=True
    )
    category: Mapped[str | None] = mapped_column(String(50), nullable=True)
    shop: Mapped[str] = mapped_column(String(20), index=True)
    placement: Mapped[str] = mapped_column(String(30))
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now(), index=True)


class ErrorLog(Base):
    __tablename__ = "error_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    level: Mapped[str] = mapped_column(String(20), default="error")
    source: Mapped[str] = mapped_column(String(50))
    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    message: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())


class PageMetricsSnapshot(Base):
    """One page's real GA4/Search Console numbers for one calendar day (see
    app/content_metrics.py). This is what makes "このページのCTRが落ちてい
    る" a checkable claim instead of a single-point-in-time guess - without
    a stored history there is no "before" to compare a "now" against, and
    app/content_optimizer.py refuses to flag a page as declining until at
    least two real snapshots exist for it (STEP42 - see
    docs/ai_company_guidelines.md's anti-fabrication rule)."""

    __tablename__ = "page_metrics_snapshots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    snapshot_date: Mapped[datetime.date] = mapped_column(Date, index=True)
    path: Mapped[str] = mapped_column(String(500), index=True)
    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("products.id", ondelete="SET NULL"), nullable=True, index=True
    )
    guide_slug: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    pageviews: Mapped[int | None] = mapped_column(Integer, nullable=True)
    active_users: Mapped[int | None] = mapped_column(Integer, nullable=True)
    bounce_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_engagement_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    search_clicks: Mapped[int | None] = mapped_column(Integer, nullable=True)
    search_impressions: Mapped[int | None] = mapped_column(Integer, nullable=True)
    search_ctr: Mapped[float | None] = mapped_column(Float, nullable=True)
    search_position: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())

    __table_args__ = (UniqueConstraint("snapshot_date", "path", name="uq_page_metrics_snapshot_date_path"),)


class AiOptimizationAction(Base):
    """A single autonomous content/layout change app/content_optimizer.py
    made, why (decision_basis quotes the real metrics that triggered it),
    what changed (content_before/content_after), and - filled in days
    later by evaluate_past_actions() - whether it actually helped
    (effect_summary/effect_verdict), using real PageMetricsSnapshot rows
    rather than a guess. This table is the "ナレッジ" the president asked
    for: a growing, queryable record of what the AI tried and whether it
    worked, not just a one-time log line (STEP42)."""

    __tablename__ = "ai_optimization_actions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    action_type: Mapped[str] = mapped_column(String(30), index=True)
    target_path: Mapped[str] = mapped_column(String(500))
    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("products.id", ondelete="SET NULL"), nullable=True, index=True
    )
    guide_slug: Mapped[str | None] = mapped_column(String(255), nullable=True)
    decision_basis: Mapped[str] = mapped_column(Text)
    content_before: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_after: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="applied")
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now(), index=True)
    effect_evaluated_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)
    effect_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    effect_verdict: Mapped[str | None] = mapped_column(String(20), nullable=True)
    reverted_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)
    # "manual" (the president pressed 元に戻す in /admin) or "auto_worse"
    # (STEP44: evaluate_past_actions measured a real, sufficiently-sampled
    # decline and undid it on its own). NULL while not reverted.
    revert_reason: Mapped[str | None] = mapped_column(String(30), nullable=True)

    product: Mapped["Product"] = relationship()


class GuideArticle(Base):
    """A "購入ガイド" article this AI wrote itself (see app/content_rewriter.py's
    draft_new_guide), stored in the DB - unlike the 11 hand/AI-authored
    guides in frontend/lib/guides.ts (static source files the backend has
    no way to edit or redeploy), a DB row here can genuinely be created and
    later revised by the daily optimization run without a deploy (STEP42).
    Rendered by frontend/app/guides/[slug]/page.tsx as a fallback when a
    slug isn't found in the static GUIDES array."""

    __tablename__ = "guide_articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text)
    published_at: Mapped[datetime.date] = mapped_column(Date)
    related_categories: Mapped[str | None] = mapped_column(String(255), nullable=True)  # comma-separated
    featured_kind: Mapped[str | None] = mapped_column(String(50), nullable=True)  # "top_buy_signal" | "price_drops"
    featured_category: Mapped[str | None] = mapped_column(String(50), nullable=True)
    featured_heading: Mapped[str | None] = mapped_column(String(255), nullable=True)
    featured_limit: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sections_json: Mapped[str] = mapped_column(Text)  # JSON list of {heading, paragraphs}
    source: Mapped[str] = mapped_column(String(30), default="ai_generated")
    based_on_query: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )


class ConsumableItem(Base):
    """A consumable (tee, glove, care item, value ball...) for the STEP52
    "AI厳選・高コスパ消耗品" corner - kept apart from Product on purpose:
    these aren't tracked as buy-timing products (no category pages, no buy
    score), just price-checked daily so the corner can show a real, current
    price. Seeded from app/consumables_catalog.py; prices come only from a
    Rakuten listing that passes the same accessory / non-retail checks as
    product prices plus this item's own name tokens (see
    app/consumables_merchandiser.py refresh_consumable_prices).

    msrp is the maker's list price and is ONLY ever set from researched,
    verifiable data (never estimated) - it's what a "〇% OFF" against a list
    price is computed from, so an invented value would be a false
    二重価格表示 (景品表示法)."""

    __tablename__ = "consumable_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    kind: Mapped[str] = mapped_column(String(20), index=True)
    brand: Mapped[str] = mapped_column(String(120))
    name: Mapped[str] = mapped_column(String(255))
    search_keyword: Mapped[str] = mapped_column(String(255))
    # "|"-separated alternatives per group, groups separated by ",": every
    # group must appear in a listing's name for it to count as this item.
    match_tokens: Mapped[str] = mapped_column(String(255))
    # Comma-separated season keys this item is especially relevant to.
    seasons: Mapped[str] = mapped_column(String(100), default="")
    msrp: Mapped[int | None] = mapped_column(Integer, nullable=True)
    current_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rakuten_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    image_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    price_updated_at: Mapped[datetime.datetime | None] = mapped_column(DateTime, nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)

    price_history: Mapped[list["ConsumablePriceHistory"]] = relationship(
        back_populates="item", cascade="all, delete-orphan", order_by="ConsumablePriceHistory.recorded_at"
    )


class ConsumablePriceHistory(Base):
    __tablename__ = "consumable_price_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("consumable_items.id", ondelete="CASCADE"), index=True)
    price: Mapped[int] = mapped_column(Integer)
    recorded_at: Mapped[datetime.datetime] = mapped_column(DateTime, server_default=func.now())

    item: Mapped["ConsumableItem"] = relationship(back_populates="price_history")


class RakutenRankingEntry(Base):
    """STEP59: one position in Rakuten Ichiba's own bestseller ranking for a
    category, as last fetched (app/popularity.py). The popularity page shows
    this list itself - most ranked listings aren't products in this
    catalog, and only showing matches left drivers/irons with one entry.

    Each category's rows are replaced as a whole on every successful fetch;
    a failed fetch leaves the previous snapshot, and the API only serves
    snapshots younger than popularity.RANKING_MAX_AGE_DAYS."""

    __tablename__ = "rakuten_ranking_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    category: Mapped[str] = mapped_column(String(50), index=True)
    rank: Mapped[int] = mapped_column(Integer)
    item_name: Mapped[str] = mapped_column(Text)  # Rakuten's own listing title
    display_name: Mapped[str] = mapped_column(Text)  # promo noise stripped (regex only)
    brand: Mapped[str | None] = mapped_column(String(100), nullable=True)
    price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    item_url: Mapped[str] = mapped_column(Text)
    affiliate_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    shop_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    review_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    review_average: Mapped[float | None] = mapped_column(Float, nullable=True)
    matched_product_id: Mapped[int | None] = mapped_column(
        ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    fetched_at: Mapped[datetime.datetime] = mapped_column(DateTime)
