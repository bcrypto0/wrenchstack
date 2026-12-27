import toolsData from '../data/tools.json';
import categoriesData from '../data/categories.json';
import awardsData from '../data/awards.json';
import reviewsData from '../data/reviews.json';
import leadGenData from '../data/lead_gen.json';
import insuranceData from '../data/insurance.json';
import payrollData from '../data/payroll.json';
import agenciesData from '../data/agencies.json';
import aiToolsData from '../data/ai_tools.json';
import paymentsData from '../data/payments.json';
import financingData from '../data/financing.json';
import accountingData from '../data/accounting.json';
import bankingData from '../data/banking.json';

export type ToolPricingModel =
  | 'per_user'
  | 'flat'
  | 'flat_plus_seat'
  | 'annual_per_user'
  | 'free_tier'
  | 'quote_only'
  | 'unclear';

export interface ToolPricing {
  starting_at_usd: number | null;
  /**
   * What `starting_at_usd` actually measures. Added 2026-09-09 after a hand
   * classification of all 69 paid entries found that only 16 of them are
   * genuinely per-user, while the site, llms.txt and seven press emails were
   * all labelling the mixed median "$75 per user per month".
   */
  pricing_model?: ToolPricingModel;
  tiers: string[];
  tier_prices_usd: (number | null)[] | null;
  pricing_note?: string;
  verified_date: string;
  free_trial_days?: number;
  /** The seat a per_user / annual_per_user price is charged for when it is not a
   *  user account, as a singular noun: 'route' (GorillaDesk), 'driver' (OptimoRoute).
   *  Unset means 'user'. Read it through seatUnit(), which ignores it on other
   *  pricing models. Added 2026-10-05. */
  seat_unit?: string;
  /** The per-seat prices are for the first seat only; the vendor prices added seats
   *  differently (GorillaDesk from its 28 October 2026 pricing page: first route $49 a
   *  month, added routes +$30 to +$100 by plan). Labels then read "$44.92/mo for the
   *  first route", not "$44.92/route/mo". Read it through firstSeatOnly(). Added
   *  2026-10-29. */
  seat_price_first_only?: boolean;
  /** Per-plan billing facts read from the vendor's pricing page (added 2026-10-08):
   *  what each plan costs on each billing term, what the price is charged for, and
   *  its user rules. Optional; read it through crewCost() / costAtCrewSize(). When
   *  present, depth_source_url and depth_read_date are required (the build fails
   *  without them, see validateDepthFields). */
  tier_details?: TierDetail[] | null;
  /** The page tier_details was read from, and the day it was read (YYYY-MM-DD). */
  depth_source_url?: string | null;
  depth_read_date?: string | null;
  /** Quote-only tools: what the vendor says its quote depends on (team size,
   *  modules, locations...), in the vendor's terms. Requires the source URL and the
   *  read date (YYYY-MM-DD) below. Added 2026-10-08. */
  quote_basis?: string | null;
  quote_basis_source_url?: string | null;
  quote_basis_read_date?: string | null;
  /** Set when tier_details or quote_basis was read but is not shown yet, with the reason
   *  (added 2026-10-08 after review: the headline prices or pricing note still differ
   *  from what the pricing page showed, and those changes wait for the owner's approval).
   *  While it is set, hasTierDetails() and hasQuoteBasis() are false, so no crew cost,
   *  quote block or dataset value comes from the held data. */
  depth_hold?: string | null;
  /** The fewest seats a per_user / annual_per_user starting price is charged for, as the
   *  vendor's page states it, for a tool whose tier_details do not record it (Smart
   *  Service: 3, smartservice.com/pricing, 2026-10-08). A whole number of 2 or more; read
   *  it through entrySeatMinimum(). Added 2026-10-08 (final review): compare pages set
   *  Smart Service's $129.99 per user against Service Fusion's $208 for the company and
   *  called Smart Service cheaper, though its smallest bill is 3 x $129.99. */
  seat_minimum?: number | null;
  /** The vendor's page publishes only a starting rate and says the full price needs a
   *  quote (Smart Service, 2026-10-08). Pages then say it "publishes a starting rate",
   *  not "publishes its prices"; see pricePublicationPhrase(). */
  starting_rate_only?: boolean | null;
  /** Each tier's price a month on annual and on monthly billing (USD, null where the page
   *  gives none), in the order of `tiers`. For a tool without tier_details whose billing
   *  terms are known but whose user rules do not fit a crew cost (JobTread's extra users
   *  are priced by band; Smart Service's per-user price falls with team size). Read by
   *  entryTerms() and tierBillingNote(); it feeds no crew cost. Added 2026-12-27. */
  tier_billing?: TierBilling[] | null;
}

export interface TierBilling { annual: number | null; monthly: number | null }

/** What a plan's price is charged for, as the vendor's page states it.
 *  'not_published' (or null): the price cannot be priced per user or per account from the
 *  page, because the page does not say what it is charged for, it is an account price with
 *  no stated user rule, or it is charged per route, location or application, or as an
 *  add-on, rather than per user (2026-10-08 re-review: the definition used to say only
 *  "the page does not say", which several of these plans' pages do). */
export type TierPriceBasis = 'per_account' | 'per_user' | 'per_technician' | 'not_published';

/** Something the vendor's page leaves unclear that a crew cost needs (added 2026-10-08):
 *  'billing_term': a price is shown without saying whether it is billed monthly or
 *    annually, so both price fields are null and the plan is not priced;
 *  'extra_user_period': an extra-user fee is shown without its period ('$29 each'), so
 *    it is not applied and crews above included_users are not priced on that plan;
 *  'user_count': the page gives the plan's user count two ways, in a form that does
 *    not read as one number ('+5 users'), or not at all for a priced plan that could be
 *    the cheapest (a free plan with no stated user limit, 2026-10-08 re-review);
 *    included_users holds the lower count (null when none is stated), and crews above it
 *    are not priced on that plan. */
export type TierUnclear = 'billing_term' | 'extra_user_period' | 'user_count';

/** One plan, as read from the vendor's pricing page. All prices are USD a month,
 *  exact cents kept (same convention as starting_at_usd). null means the page shows
 *  no such figure, shows only a starting price for the plan ("starting at $89 per user
 *  per month", kept in the pricing note), or shows a price without its billing term
 *  (unclear 'billing_term'). The starting-price case was added to this definition on
 *  2026-10-08 (final review: QFloors and FloorZap are recorded that way). */
export interface TierDetail {
  name: string;
  /** Price a month when billed annually (the per-month figure on annual billing). */
  price_annual_billed: number | null;
  /** Price a month when paid monthly. Some vendors require a 12-month contract for it
   *  (Leap, MarketSharp, STACK, Encircle); a limited-time promotional price is not
   *  recorded here (the list price is). */
  price_monthly_billed: number | null;
  price_basis: TierPriceBasis | null;
  /** per_account: users the account price includes. per_user / per_technician: the
   *  minimum number of users the price is charged for. null: none stated. */
  included_users: number | null;
  /** per_account only: fee a month for each user above included_users. Not used for
   *  per_user / per_technician plans, which charge their own price for every user. */
  extra_user_price: number | null;
  /** The user the extra fee is charged for, as a noun ('user', 'technician'). A unit
   *  naming a period other than the month ('user/year') is not priced. */
  extra_user_unit: string | null;
  /** Most users the plan allows. null: the page states no cap. */
  max_users: number | null;
  /** A job, appointment, project or other usage cap the page states for the plan, in
   *  words ('50 jobs a month'). Not part of the arithmetic; shown under a crew figure
   *  that uses this plan. null: none recorded (which is not a statement that the plan
   *  has no cap). */
  usage_limit?: string | null;
  /** The page prices or limits users by role (office users and crew members, admins
   *  and sub-users, full and field users): the rule as the page states it. Crew costs
   *  count every tech as a full user, so a tool with such a plan is not priced by crew
   *  size (crewCost reason 'field_users'). */
  field_user_rule?: string | null;
  /** What the page leaves unclear for this plan; see TierUnclear. */
  unclear?: TierUnclear | null;
}

export interface ProConItem {
  title: string;
  explanation: string;
}

export interface ToolFaq {
  q: string;
  a: string;
}

export interface Tool {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  // What the public affiliate ledger on /methodology/ says when affiliate_url
  // is not a tracked link. Unset = no relationship (not applied, or not
  // checked). 'unconfirmed' is the one value used WITH a tracked link: the link
  // is live on the site but the program's status has not been read in its
  // dashboard, so the ledger shows Unconfirmed instead of Active.
  // Source of truth: docs/affiliate-status-ledger.md.
  affiliate_status?: 'applied' | 'approved_unused' | 'declined' | 'no_program' | 'unconfirmed';
  affiliate_note?: string;
  tagline: string;
  verticals: string[];
  vertical_fit?: Record<string, number>;
  pricing: ToolPricing;
  key_features: string[];
  integrations: string[];
  best_for: string;
  best_team_size?: string;
  weaknesses: string;
  founded?: number;
  headquartered?: string;
  // --- Phase 2 custom content (optional; per-tool deep content for
  // flagship tools that get full reviews. Template falls back to
  // generated content when these are absent.) ---
  long_description?: string;        // 200-300 word product narrative
  pros_detail?: ProConItem[];        // 5-7 detailed pros with explanations
  cons_detail?: ProConItem[];        // 5-7 detailed cons with explanations
  implementation_notes?: string;    // 150-250 word tool-specific implementation detail
  tool_faqs?: ToolFaq[];             // 5+ tool-specific FAQs
}

export interface Vertical {
  slug: string;
  name: string;
  search_volume_estimate: string;
  buyer_intent: string;
  // --- Phase 3 custom content (optional; per-vertical deep content
  // for flagship verticals. Template falls back to generated content
  // when these are absent.) ---
  industry_context?: string;     // 300-400 word industry overview
  buying_personas?: string;      // 200-300 word buyer profiles
  feature_priorities?: string;   // 200-300 word feature priorities for this trade
  regulatory_notes?: string;     // 100-200 word industry compliance/certifications
  seasonality?: string;          // 100-150 word seasonal patterns
  vertical_faqs?: ToolFaq[];     // 5+ vertical-specific FAQs (replaces generic templated ones)
}

export const tools: Tool[] = toolsData.tools as Tool[];
export const verticals: Vertical[] = categoriesData.verticals as Vertical[];

export function verticalToUrl(slug: string): string {
  return slug.replace(/_/g, '-');
}

export function urlToVertical(url: string): string {
  return url.replace(/-/g, '_');
}

export function toolsForVertical(verticalSlug: string): Tool[] {
  return tools.filter((t) => t.verticals.includes(verticalSlug));
}

/** Tracked affiliate or referral links on software tools, split the way the methodology ledger splits them. */
export function softwareAffiliateLinkCounts() {
  const tracked = tools.filter((t) => t.affiliate_url.startsWith('http'));
  const unconfirmed = tracked.filter((t) => t.affiliate_status === 'unconfirmed');
  return {
    total: tools.length,
    tracked: tracked.length,
    active: tracked.length - unconfirmed.length,
    unconfirmed: unconfirmed.length,
    unconfirmedNames: unconfirmed.map((t) => t.name),
  };
}

/** The one sentence /disclosure/, /methodology/ and /editorial-standards/ print. */
export function softwareAffiliateLinkSentence(): string {
  const c = softwareAffiliateLinkCounts();
  const has = c.tracked === 1 ? 'has' : 'have';
  const split = c.unconfirmed === 0
    ? (c.tracked === 1 ? ', which is active' : ', all active')
    : `: ${c.active} active and ${c.unconfirmed} unconfirmed (${c.unconfirmedNames.join(', ')})`;
  return `Of the ${c.total} software tools in the directory, ${c.tracked} ${has} a tracked affiliate or referral link${split}.`;
}

export function getTool(slug: string): Tool | undefined {
  return tools.find((t) => t.slug === slug);
}

// International cross-market vendors map to a US tool via cross_market_link
// (e.g. "/tools/servicetitan/"). When that US tool carries a real affiliate
// URL, route the international click there so intl pages can earn commission
// too; otherwise fall back to the vendor's own site.
export function intlOutboundUrl(vendor: { vendor_url: string; cross_market_link?: string | null }): string {
  const m = vendor.cross_market_link?.match(/\/tools\/([^/]+)/);
  if (m) {
    const tool = getTool(m[1]);
    if (tool?.affiliate_url?.startsWith('http')) return tool.affiliate_url;
  }
  return vendor.vendor_url;
}

export function getVertical(slug: string): Vertical | undefined {
  return verticals.find((v) => v.slug === slug);
}

// Third-party review scores (G2, Capterra) are no longer stored or scored
// (2026-09-30): they could not be verified and the two that were checked were
// wrong. Tool pages link readers to the review sites instead. Kept as a stub
// so any stray caller gets "no rating" rather than a stale number.
export function aggregateRating(_t: Tool): number | null {
  return null;
}

export function verticalFitScore(t: Tool, verticalSlug: string): number {
  return t.vertical_fit?.[verticalSlug] ?? 5;
}

export function rankToolsForVertical(verticalSlug: string): Tool[] {
  const matched = toolsForVertical(verticalSlug);
  return matched.sort((a, b) => {
    const fitDiff = verticalFitScore(b, verticalSlug) - verticalFitScore(a, verticalSlug);
    if (fitDiff !== 0) return fitDiff;
    const scoreDiff = wrenchStackScore(b, verticalSlug) - wrenchStackScore(a, verticalSlug);
    if (scoreDiff !== 0) return scoreDiff;
    return a.name.localeCompare(b.name);
  });
}

// End a data-supplied phrase with exactly one full stop. Detail pages used to
// write `{field}.`, which printed ".." whenever the data already ended in a
// period (73 of 153 detail pages, fixed 2026-09-26).
export function asSentence(s: string | null | undefined): string {
  const t = (s ?? '').trim();
  if (!t) return '';
  return /[.!?]["'”’)\]]*$/.test(t) ? t : `${t}.`;
}

/** `withTerm` false leaves out "billed annually", for a caller that places it after a
 *  phrase of its own ("From $60/mo for the company, billed annually"). */
export function formatPrice(t: Tool, withTerm = true): string {
  const p = t.pricing;
  // A null starting price is not always a quote: trash-flow prices by module and
  // pylon-solar charges per project, both published (pricing_model 'unclear'). Until
  // 2026-10-01 both rendered "Custom quote".
  if (p.starting_at_usd === null) return isQuoteOnly(t) ? 'Custom quote' : 'No monthly plan (see pricing note)';
  if (p.starting_at_usd === 0) return 'Free tier available';
  return `From ${monthlyPriceShort(t, withTerm)}`;
}

/** The starting price as "$129/user/mo" for a per-seat price (seatUnit names the seat)
 *  and "$85/mo" otherwise. Listing cards printed every price as "From $X/mo" until
 *  2026-10-29 (review of nine listings), so GoCanvas's $29 per user read like a
 *  company price next to RazorSync's $85 for the company. An annual-billing figure ends
 *  "billed annually" since 2026-11-03 (entryTerms): Joist's "From $8.34/mo" is $10
 *  billed monthly. */
export function monthlyPriceShort(t: Tool, withTerm = true): string {
  const p = t.pricing.starting_at_usd;
  if (p === null) return '';
  const term = withTerm && entryTerms(t)?.term === 'annual' ? ', billed annually' : '';
  return (priceScaling(t) === 'per_user' ? `$${formatUsd(p)}${seatPriceSuffix(t)}` : `$${p.toLocaleString('en-US')}/mo`) + term;
}

export interface ScoreFactor {
  factor: string;
  weight: number; // 0-1
  raw: number;    // sub-score 0-10
}

// The weighted factors behind the WrenchStack Fit Score, exposed so the
// breakdown can be surfaced wherever the score appears (single source of truth
// for both the number and its explanation). v1.3 (2026-09-30): 60% vertical fit,
// 20% pricing transparency, 20% integration coverage. The 30% G2/Capterra user-rating
// factor was removed: the ratings were never verified and checked ones were wrong.
//
// v1.2 (2026-09-01): 'Feature depth' REMOVED. It scored min(key_features.length, 10),
// which counted array entries against an uncontrolled vocabulary: 234 distinct slugs
// across 125 tools, 118 appearing exactly once, containing duplicates like
// reporting/reports, routing/route_optimization/route_planning and
// customer_portal/client_portal, plus vendor product names (instapay, pricebook_pro)
// entered as features. It measured how granularly a researcher decomposed a product
// rather than the product, and it was trivially inflatable by a longer submission.
// A canonical-capability rewrite was built and rejected: it mapped 69% of slugs and
// scored AccuLynx 0/10 despite seven real features, because a generic vocabulary does
// not cover roofing. Fixing it properly needs the taxonomy normalised, which is a data
// project. Removal moved the mean score by 0.04 and no tool by more than 0.5, so the
// factor was noise. Same principle as refusing to invent a rating: an undefendable
// number is worse than an absent one.
export function wrenchStackScoreBreakdown(t: Tool, verticalSlug?: string): ScoreFactor[] {
  // Vertical fit: with trade context, score for that trade. Without context
  // (tool page, awards, migrations), use the tool's BEST trade fit: "how good
  // is this tool at the thing it is best at". Never a dummy constant.
  // (Fixed 2026-08-27; previously defaulted to a flat 7, which understated
  // every context-free score. Documented in the methodology changelog.)
  const fitValues = Object.values(t.vertical_fit ?? {});
  const bestFit = fitValues.length ? Math.max(...fitValues) : 5;
  const fit = verticalSlug ? verticalFitScore(t, verticalSlug) : bestFit;
  // Quote-only tools (no price anywhere) score 5; tools that publish prices score 10,
  // including the two that publish module or per-project prices (2026-10-01).
  const transparency = isQuoteOnly(t) ? 5 : 10;
  // Integration coverage scaled to a denominator that is actually reachable. It used to
  // be min(count, 10) while the directory maximum is 7 and the mean is 2.7, so no tool
  // could ever score above 7 on a 10-point factor and every tool took a silent haircut.
  // Six integrations is comprehensive for this category, so six or more earns full marks.
  const integrationScore = Math.min(10, (t.integrations.length / 6) * 10);
  const factors: ScoreFactor[] = [
    { factor: verticalSlug ? 'Vertical fit' : 'Vertical fit (best trade)', weight: 0.6, raw: fit },
    { factor: 'Pricing transparency', weight: 0.2, raw: transparency },
    { factor: 'Integration coverage', weight: 0.2, raw: integrationScore },
  ];
  const totalWeight = factors.reduce((s, f) => s + f.weight, 0);
  return factors.map((f) => ({ ...f, weight: f.weight / totalWeight }));
}

export function wrenchStackScore(t: Tool, verticalSlug?: string): number {
  const total = wrenchStackScoreBreakdown(t, verticalSlug).reduce((s, f) => s + f.raw * f.weight, 0);
  return Math.min(10, Math.round(total * 10) / 10);
}

export function getLogoUrl(t: Tool, size = 64): string {
  // Use Google's favicon service (reliable, free, no auth) for the vendor's
  // brand mark. ToolLogo falls back to a clean monogram if this fails to load.
  void size;
  try {
    const url = new URL(t.vendor_url);
    return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=128`;
  } catch {
    return '';
  }
}

export function readingTimeMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / 220));
}

// --- Smart alternatives: replace the rating-only sort that previously
// surfaced MaintainX/Limble (CMMS tools) as "alternatives" to FSM tools
// like ServiceTitan and Jobber on every page. The new ranking factors in
// (1) tool-type compatibility (FSM vs CMMS vs construction PM), (2) price
// tier proximity, (3) shared vertical fit strength, and (4) team-size
// bucket overlap, with rating as a tiebreaker, not the primary signal.

export type ToolType = 'fsm' | 'cmms' | 'construction_pm' | 'estimating' | 'crm' | 'specialty' | 'unknown';
// The 'quote-only' TIER means "no monthly starting price to place on the price axis".
// It holds the 49 quote-only tools AND the two that publish only module or
// per-project prices (Trash Flow, Pylon), and /trends-2026/ relies on that count
// (2026-10-01). Copy that says "quote-only" must test isQuoteOnly(tool), never this
// tier; nonMonthlyPricingOnly(tool) names the other two.
// 'quote-only' split out from 'enterprise' on 2026-09-01. They were one bucket, and
// they are not one thing: 45 of the 54 tools in the old 'enterprise' bucket simply do not
// publish a price, while 9 genuinely start at $250+. Presenting "we do not know" as
// "expensive" misled buyers filtering on price, and it made downstream copy assert an
// enterprise footprint for products that may well be $40/month.
export type PriceTier = 'free' | 'entry' | 'mid' | 'enterprise' | 'quote-only';
export type TeamSizeBucket = 'solo' | 'small' | 'mid' | 'large';

// Customer-facing FSM signature features. A tool with these is dispatch /
// scheduling / billing software customers see, i.e. real FSM.
const FSM_CORE_FEATURES = new Set([
  'scheduling',
  'dispatching',
  'invoicing',
  'invoice_automation',
  'automated_billing',
  'billing_automation',
  'online_invoicing',
  'estimates',
  'estimating',
  'quoting',
  'quotes',
  'mobile_quoting',
  'customer_portal',
  'job_management',
  'job_costing',
  'recurring_scheduling',
  'route_optimization',
  'recurring_services',
  // Same capabilities under the names other entries use. Added 2026-09-27: without
  // them ServiceTitan, FieldEdge, PestPac, GorillaDesk and others typed as 'unknown',
  // which skips the type checks, and ServiceTitan's closest alternative was Procore.
  'call_booking',
  'online_booking',
  'ai_dispatcher',
  'routing',
  'service_calendar',
  'automated_invoicing',
  'billing',
  'estimates_quotes',
  'mobile_estimates',
  'service_agreements',
  'agreements',
  'membership_management',
  'flat_rate_pricing',
  'flat_rate_pricebook',
  'pricebook',
  'pricebook_pro',
  'automated_reminders',
  'service_history',
]);

// CMMS / internal-maintenance signature features. Tools dominated by
// these are facility maintenance platforms, not FSM.
const CMMS_FEATURES = new Set([
  'preventive_maintenance',
  'asset_management',
  'asset_tracking',
  'qr_codes',
  'procedures',
  'incident_tracking',
  'work_orders',
]);

// Construction PM signature features.
const CONSTRUCTION_PM_FEATURES = new Set([
  'selection_management',
  'change_orders',
  'aia_billing',
  'submittals',
  'rfi_management',
  'punchlist',
  'daily_logs',
  'drawings',
]);

export function toolType(t: Tool): ToolType {
  const features = t.key_features ?? [];
  const fsmHits = features.filter((f) => FSM_CORE_FEATURES.has(f)).length;
  const cmmsHits = features.filter((f) => CMMS_FEATURES.has(f)).length;
  const constructionHits = features.filter((f) => CONSTRUCTION_PM_FEATURES.has(f)).length;

  // CMMS dominance: 2+ CMMS-only features AND no customer-facing FSM signal
  if (cmmsHits >= 2 && fsmHits === 0) return 'cmms';

  // Construction PM dominance: selection/change-order/AIA features present
  // AND construction or roofing vertical present
  if (constructionHits >= 2 && fsmHits <= 2) return 'construction_pm';

  // FSM dominance: 3+ customer-facing FSM features
  if (fsmHits >= 3) return 'fsm';

  // Estimating-only specialty (low feature count, has estimating)
  if (features.length <= 5 && features.some((f) => f.includes('estim') || f.includes('quot'))) {
    return 'estimating';
  }

  return 'unknown';
}

/**
 * Price tiers compare cost per user per month. A flat company plan, or the base
 * fee of a base-plus-seat plan, is spread across a reference team of this many
 * users first. Until 2026-09-27 the tier used the starting price alone, so a $399
 * flat company plan sat in the same tier as a $400-per-user plan, and the matcher
 * and the "top tier" copy treated them as the same kind of purchase.
 */
export const REFERENCE_TEAM_SIZE = 5;

/** Starting price per user per month, for price-band placement only (flat plans spread
 *  over REFERENCE_TEAM_SIZE). This is the band rule the trade, /tools/, /pricing/,
 *  /migrate/ and trends pages state. Pages never print this as a per-user price; a
 *  per-user figure for a company or account price comes only from referenceTeamCost.
 *  (2026-10-29: placing by the published 5-user cost was tried and reverted, because it
 *  moved Leap from entry to mid against the rule those pages publish.) */
export function perUserEquivalentUsd(t: Tool): number | null {
  const p = t.pricing.starting_at_usd;
  if (p === null || p === 0) return p;
  const s = priceScaling(t);
  if (s === 'flat' || s === 'base_plus_seat') return p / REFERENCE_TEAM_SIZE;
  // per_user as published; 'unclear' is left undivided because we cannot tell.
  return p;
}

/** The published monthly cost for a REFERENCE_TEAM_SIZE-user crew of a flat or
 *  base-plus-seat tool (crewCost, billed annually where offered), or null when its
 *  tier_details do not price that crew or the tool is priced another way. The one
 *  source for a per-user figure on a company or account price (2026-10-29). */
export function referenceTeamCost(t: Tool): CrewCost | null {
  const s = priceScaling(t);
  if (s !== 'flat' && s !== 'base_plus_seat') return null;
  const c = crewCost(t, REFERENCE_TEAM_SIZE, 'annual');
  return c.cost !== null && c.tier ? c : null;
}

/** A tier name without case, spacing or a bracketed suffix, for matching tiers[] to
 *  tier_details rows. */
const tierNameNorm = (s: string) => s.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const tierNameExact = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

/** A tier name that is a placeholder rather than a plan name ("Starting price (plan not
 *  named)", "The Customer Factor (single plan)"), so prose does not print it as a plan
 *  (2026-10-29 final review). */
export function isPlaceholderTierName(name: string | undefined): boolean {
  return !name || /plan not named|unnamed on page|no plan name|\(single plan\)/i.test(name);
}

/** The tier_details rows recorded for a tier name, matched without case and without a
 *  bracketed suffix on either side ("Freedom (Free)" and "FREEDOM", "Pro Team" and
 *  "PRO TEAM (annual plan)"). Empty when the tool has no tier_details shown. */
function tierDetailsNamed(t: Tool, tierName: string | undefined): TierDetail[] {
  if (!tierName || !hasTierDetails(t)) return [];
  // An exact match (without case or extra spaces) wins, so tiers that differ only inside
  // brackets stay apart (Encircle's "Field Documentation (up to 200 jobs/yr)" and
  // "(201-400 jobs/yr)", 2026-10-29 final review).
  const exact = tierNameExact(tierName);
  const same = t.pricing.tier_details!.filter((d) => tierNameExact(d.name) === exact);
  if (same.length) return same;
  const want = tierNameNorm(tierName);
  return want ? t.pricing.tier_details!.filter((d) => tierNameNorm(d.name) === want) : [];
}

/** The plan a tier_details row describes, named as the tool's tier list names it
 *  ("Basics" for the row "Basics (billed yearly)"), for prose. null for a tool with one
 *  tier, or a row named only by a bracketed placeholder, so the caller writes "its single
 *  plan". Added 2026-10-29: The Customer Factor's page printed "(single plan, unnamed on
 *  page)" as a plan name. */
export function tierDetailPlanName(t: Tool, d: TierDetail): string | null {
  const want = tierNameNorm(d.name);
  if (!want) return null;
  const named = t.pricing.tiers.find((n) => tierNameExact(n) === tierNameExact(d.name))
    ?? t.pricing.tiers.find((n) => tierNameNorm(n) === want);
  if (named) return named;
  return t.pricing.tiers.length === 1 ? null : d.name.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

/** The tier_details row for the entry plan: named like tiers[0] and priced at the
 *  starting price on one of its billing terms. null when none matches. */
export function entryTierDetail(t: Tool): TierDetail | null {
  const p = t.pricing.starting_at_usd;
  if (p === null || p === 0) return null;
  const near = (v: number | null) => typeof v === 'number' && Math.abs(v - p) < 0.5;
  return tierDetailsNamed(t, t.pricing.tiers[0]).find((d) => near(d.price_annual_billed) || near(d.price_monthly_billed)) ?? null;
}

/** A field_user_rule that counts the users a plan covers by role ("3 office users;
 *  unlimited crew members", "1 business user and 1 mobile license"), as opposed to one
 *  that prices a role ("field users are $10 a month each"). */
const ROLE_COUNT_RULE = /^(\d+|unlimited)\b/i;

/** The users an account-priced plan covers, as its tier_details row records them:
 *  'included' "3 users included" or "1 user included, up to 2 users"; 'limit' "1 user,
 *  the plan's limit"; 'max' "up to 5 users"; 'roles' "3 office users and unlimited crew
 *  members included" (a role rule that counts users, 2026-10-29 re-review: Elromco's
 *  "3 users included" were 3 office users with unlimited crew). null when the row is not
 *  per account, records none of these, or its user count is unclear. */
interface AccountUsers { kind: 'included' | 'limit' | 'max' | 'roles'; text: string }
function accountUsers(d: TierDetail): AccountUsers | null {
  if (d.price_basis !== ACCOUNT_BASIS || d.unclear === 'user_count') return null;
  const rule = typeof d.field_user_rule === 'string' ? d.field_user_rule.trim() : '';
  if (ROLE_COUNT_RULE.test(rule)) return { kind: 'roles', text: `${rule.replace(/\s*;\s*/g, ' and ')} included` };
  const users = (n: number) => `${n} ${n === 1 ? 'user' : 'users'}`;
  const inc = typeof d.included_users === 'number' && d.included_users > 0 ? d.included_users : null;
  const max = typeof d.max_users === 'number' && d.max_users > 0 ? d.max_users : null;
  if (inc !== null && max !== null && max <= inc) return { kind: 'limit', text: `${users(inc)}, the plan's limit` };
  if (inc !== null) return { kind: 'included', text: `${users(inc)} included${max !== null ? `, up to ${users(max)}` : ''}` };
  if (max !== null) return max === 1 ? { kind: 'limit', text: `1 user, the plan's limit` } : { kind: 'max', text: `up to ${users(max)}` };
  return null;
}

/** The users an account-priced entry plan includes, as tier_details record them, for
 *  prose after a price: "with 3 users included", "with 1 user included, up to 2 users",
 *  "for 1 user, the plan's limit", "for up to 5 users", "with 3 office users and
 *  unlimited crew members included". '' when the entry plan is not priced per account or
 *  records neither count, or its user count is unclear. Added 2026-10-29: pages said
 *  "$139/mo base, plus seats" for Estimate Rocket, whose Launch plan includes 3 full
 *  users. A phrase starting "with" names included users; see entryExtraUserPriced. */
export function entryUsersPhrase(t: Tool): string {
  const d = entryTierDetail(t);
  const u = d ? accountUsers(d) : null;
  if (!u) return '';
  return u.kind === 'included' || u.kind === 'roles' ? `with ${u.text}` : `for ${u.text}`;
}

/** The entry plan's tier_details row records a monthly fee for each user beyond those it
 *  includes. Pages say extra users are "charged on top" only then (2026-10-29 re-review:
 *  Housecall Pro's Basic includes 1 user and records no extra-user price). */
export function entryExtraUserPriced(t: Tool): boolean {
  return typeof entryTierDetail(t)?.extra_user_price === 'number';
}

/** What the entry plan's extra-user fee is charged for, plural, for "more for extra ...":
 *  "office seats" for MoversDesk, whose crew members are free (2026-11-03: its compare
 *  pages said "more for extra users"). The row's extra_user_unit without "additional"
 *  or a bracketed note ("additional user (cleaner, contractor or office manager)" reads
 *  "users"); "users" when none is recorded. */
export function entryExtraSeatWord(t: Tool): string {
  const raw = entryTierDetail(t)?.extra_user_unit ?? '';
  const unit = raw.replace(/\([^)]*\)/g, '').replace(/^\s*(additional|extra)\s+/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!unit || NON_MONTHLY_UNIT.test(unit) || /[/,;]/.test(unit)) return 'users';
  return /s$/.test(unit) ? unit : `${unit}s`;
}

/** A base-plus-seat entry plan whose tier_details row records no seat price, so labels
 *  say "base" without "plus seats" or "more as users are added" (2026-10-29 final review:
 *  Clear Estimates' Standard records none; only Pro charges $9 per added user). False
 *  when the entry plan has no tier_details row to check (JobTread). */
export function entrySeatPriceUnrecorded(t: Tool): boolean {
  return entryTierDetail(t) !== null && !entryExtraUserPriced(t);
}

/** How a tier_prices_usd figure is charged: per seat (named) a month or a year, per
 *  account a month, or null when our data does not say. per_user and annual_per_user
 *  read from pricing_model; a free_tier, flat or base-plus-seat tool's tiers from the
 *  price_basis of the tier_details rows named like the tier (all of them must agree).
 *  Added 2026-10-29: Mitti's Premium ($24 per user) and ServiceM8's Starter ($29 for the
 *  account) both printed "/mo" under a note that said the basis was not recorded.
 *  For an account price, `users` names the users it covers ("2 users included") and
 *  `wholeCompany` is true only when the rows record no user count, cap or extra-user
 *  fee, so "per company" is not printed for Contractor+'s Pro Team (2 users included,
 *  $20 per extra user). Flat and base-plus-seat tiers were added in the 2026-10-29
 *  re-review, so RazorSync's "$85/mo" and ServiceM8's "$29/mo per company" no longer
 *  sat side by side in one compare table. */
export interface TierPriceUnit { per: 'seat' | 'account'; seat: string; period: 'month' | 'year'; users: string; wholeCompany: boolean; first?: boolean }
export function tierPriceUnit(t: Tool, i: number): TierPriceUnit | null {
  const m = t.pricing.pricing_model;
  if (m === 'annual_per_user') return { per: 'seat', seat: seatUnit(t), period: 'year', users: '', wholeCompany: false };
  if (m === 'per_user') return { per: 'seat', seat: seatUnit(t), period: 'month', users: '', wholeCompany: false, first: firstSeatOnly(t) };
  if (m !== 'free_tier' && m !== 'flat' && m !== 'flat_plus_seat') return null;
  const rows = tierDetailsNamed(t, t.pricing.tiers[i]);
  const bases = new Set(rows.map((d) => d.price_basis ?? ''));
  if (bases.size !== 1) return null;
  const basis = [...bases][0];
  if (basis === 'per_user') return { per: 'seat', seat: 'user', period: 'month', users: '', wholeCompany: false };
  if (basis === 'per_technician') return { per: 'seat', seat: 'technician', period: 'month', users: '', wholeCompany: false };
  if (basis !== ACCOUNT_BASIS) return null;
  const texts = new Set(rows.map((d) => accountUsers(d)?.text ?? ''));
  const users = texts.size === 1 ? [...texts][0] : '';
  const wholeCompany = texts.size === 1 && users === ''
    && rows.every((d) => typeof d.extra_user_price !== 'number' && d.unclear !== 'user_count');
  return { per: 'account', seat: 'user', period: 'month', users, wholeCompany };
}

/** The unit after a per-seat tier price: "/user/mo", "/route/yr", or "/mo for the first
 *  route" where only the first seat is priced that way (firstSeatOnly). */
export function seatUnitSuffix(u: TierPriceUnit): string {
  if (u.first) return `/${u.period === 'year' ? 'yr' : 'mo'} for the first ${u.seat}`;
  return `/${u.seat}/${u.period === 'year' ? 'yr' : 'mo'}`;
}

/** What an account price covers, after "/mo": "per company" (no user count, cap or
 *  extra-user fee recorded), "per account, 2 users included", or "per account". */
export function accountUnitSuffix(u: TierPriceUnit): string {
  return u.wholeCompany ? 'per company' : u.users ? `per account, ${u.users}` : 'per account';
}

export function priceTier(t: Tool): PriceTier {
  const p = perUserEquivalentUsd(t);
  if (p === null) return 'quote-only';
  if (p === 0) return 'free';
  if (p < 100) return 'entry';
  if (p < 250) return 'mid';
  return 'enterprise';
}

export function teamSizeBucket(t: Tool): TeamSizeBucket {
  const ts = t.best_team_size ?? '';
  // "10+" has no upper bound. Until 2026-09-27 it fell through to 'small', which
  // put ServiceTitan, Procore and MarketSharp in the 3-15 person bucket.
  if (/^\s*\d+\s*\+\s*$/.test(ts)) return 'large';
  const match = ts.match(/(\d+)-(\d+)/);
  if (!match) {
    // Fall back to a small operation if unspecified
    return 'small';
  }
  const max = parseInt(match[2], 10);
  if (max <= 3) return 'solo';
  if (max <= 15) return 'small';
  if (max <= 50) return 'mid';
  return 'large';
}

// Deliberately excludes 'quote-only': it is the ABSENCE of a point on the price axis,
// not a point at the top of it. Anything comparing tiers must special-case it rather than
// let indexOf return -1 and silently score it as cheaper than free.
const PRICE_TIER_ORDER: PriceTier[] = ['free', 'entry', 'mid', 'enterprise'];
// Renamed from isQuoteOnly on 2026-10-01 so the exported isQuoteOnly(tool) below can
// take that name. This one tests a price TIER, which is 'quote-only' for every tool
// with no monthly starting price, including the two that publish module or
// per-project prices.
const isQuoteOnlyTier = (tier: PriceTier) => tier === 'quote-only';
const TEAM_BUCKET_ORDER: TeamSizeBucket[] = ['solo', 'small', 'mid', 'large'];

export interface ScoredAlternative {
  tool: Tool;
  score: number;
  reason: string;
}

function typesCompatible(sourceType: ToolType, candType: ToolType): boolean {
  // Same type is always compatible
  if (sourceType === candType) return true;
  // CMMS source: only suggest other CMMS. (Unknown specialty tools like
  // SafetyCulture/Connecteam/OptimoRoute share verticals but aren't real
  // CMMS alternatives.)
  if (sourceType === 'cmms') {
    return candType === 'cmms';
  }
  // FSM source: exclude pure CMMS (the original bug); allow construction PM
  // for GC trades; allow estimating since people upgrade from Joist to Jobber;
  // allow unknown specialty (some are credible alts like Coolfront for HVAC).
  if (sourceType === 'fsm') {
    return candType !== 'cmms';
  }
  // Construction PM: allow FSM (some construction operators switch to FSM);
  // exclude CMMS.
  if (sourceType === 'construction_pm') {
    return candType !== 'cmms';
  }
  // Estimating specialty source: allow FSM (people upgrade from Joist to Jobber).
  if (sourceType === 'estimating') {
    return candType !== 'cmms';
  }
  // Unknown source: permissive, but exclude CMMS as a safety net
  if (sourceType === 'unknown') {
    return candType !== 'cmms';
  }
  return true;
}

function buildAlternativeRationale(source: Tool, alt: Tool): string {
  const fragments: string[] = [];
  const sourceTier = priceTier(source);
  const altTier = priceTier(alt);
  const sourceTierIdx = PRICE_TIER_ORDER.indexOf(sourceTier);
  const altTierIdx = PRICE_TIER_ORDER.indexOf(altTier);
  const altPrice = alt.pricing.starting_at_usd;
  const sourcePrice = source.pricing.starting_at_usd;

  // 1. Pricing relationship
  if (isQuoteOnlyTier(altTier) || isQuoteOnlyTier(sourceTier)) {
    // One side has no monthly starting price, so any "cheaper" or "upgrade path" claim
    // would be invented. Say what is actually true instead. Until 2026-10-01 Trash Flow
    // and Pylon (module and per-project prices, both published) were called quote-only.
    if (isQuoteOnly(alt)) fragments.push('Quote-only pricing, so compare on fit not cost');
    else if (nonMonthlyPricingOnly(alt)) fragments.push('Publishes module or per-project prices, not a monthly plan');
    else if (altPrice === 0) fragments.push('Has a free tier');
    // A starting rate with the full price by quote (starting_rate_only: ZenFire, Smart
    // Service) is not "its price" (2026-10-27).
    else if (altPrice !== null) fragments.push(`${alt.pricing.starting_rate_only ? 'Publishes a starting rate' : 'Publishes its price'}: from ${entryPriceLabel(alt)}`);
  } else if (altTier === 'free' && sourceTier !== 'free') {
    fragments.push('Has a free tier');
  } else if (altPrice !== null && altPrice > 0 && sourcePrice !== null && sourcePrice > 0 && altTierIdx !== sourceTierIdx) {
    // Tiers compare cost per user (flat plans split over REFERENCE_TEAM_SIZE), so the tier
    // order and the raw starting prices can disagree: until 2026-10-01 a $208 flat plan
    // was called "Cheaper" than a $135-per-user plan. Only say cheaper or dearer when
    // both measures agree; otherwise state both prices with how each one scales.
    // (Was hardcoded to 'Enterprise-tier upgrade path' for ANY step up before 2026-09.)
    // The price names its seat when it is per seat ("$29/user/mo", 2026-10-29).
    // The prices are compared on one billing term since 2026-11-03 (entryBillsOnSameTerm),
    // and with none, neither is called cheaper.
    const same = entryBillsOnSameTerm(alt, source);
    if (same && altTierIdx < sourceTierIdx && same.a < same.b) fragments.push(`Cheaper at ${monthlyPriceShort(alt)}`);
    else if (same && altTierIdx > sourceTierIdx && same.a > same.b) fragments.push(`Costs more at ${monthlyPriceShort(alt)}`);
    else fragments.push(`Starts at ${entryPriceLabel(alt)}, against ${source.name} at ${entryPriceLabel(source)}`);
  } else if (altTierIdx > sourceTierIdx && altPrice !== null && altPrice > 0) {
    // Source is free, alternative is paid.
    fragments.push(`Costs more at ${monthlyPriceShort(alt)}`);
  } else if (altPrice !== null && altPrice > 0 && altPrice === sourcePrice) {
    // The same figure is the same price only when both are charged the same way: $49 per
    // user against $49 a month for the company matched only for a one-person team.
    // An 'unclear' model says nothing about scaling, so it never counts as a match.
    // Per-seat prices match only for the same seat: $35 per driver (OptimoRoute) is not
    // the same price as $35 per user (Method CRM). seatUnit is 'user' when unset.
    // And only on the same billing term (2026-11-03).
    const sameModel = alt.pricing.pricing_model === source.pricing.pricing_model
      && priceScaling(alt) !== 'unclear'
      && seatUnit(alt) === seatUnit(source)
      && (entryTerms(alt)?.term ?? null) === (entryTerms(source)?.term ?? null);
    fragments.push(
      sameModel
        ? 'Same starting price'
        : `Starts at ${entryPriceLabel(alt)}, against ${source.name} at ${entryPriceLabel(source)}`,
    );
  } else if (altPrice !== null && altPrice > 0) {
    // Same price band. "Similar price point" used to cover $10 against $208 (both under
    // $100 per user once a flat plan is split), so name the price instead.
    fragments.push(`Starts at ${entryPriceLabel(alt)}`);
  }

  // 2. Vertical specialty advantage
  const sourceVerticals = source.verticals;
  const sharedStrong = sourceVerticals.filter((v) => {
    const sFit = source.vertical_fit?.[v] ?? 5;
    const aFit = alt.vertical_fit?.[v] ?? 5;
    return aFit >= 9 && aFit > sFit;
  });
  if (sharedStrong.length > 0) {
    const vName = verticals.find((v) => v.slug === sharedStrong[0])?.name ?? sharedStrong[0];
    fragments.push(`stronger ${vName.toLowerCase()} specialty fit`);
  } else {
    // Check for shared strong fit (both ≥8)
    const sharedFit = sourceVerticals.filter((v) => {
      const sFit = source.vertical_fit?.[v] ?? 5;
      const aFit = alt.vertical_fit?.[v] ?? 5;
      return sFit >= 8 && aFit >= 8;
    });
    if (sharedFit.length > 0) {
      const vName = verticals.find((v) => v.slug === sharedFit[0])?.name ?? sharedFit[0];
      fragments.push(`also strong for ${vName.toLowerCase()}`);
    }
  }

  // 4. Free trial advantage
  const altTrial = alt.pricing.free_trial_days ?? 0;
  const srcTrial = source.pricing.free_trial_days ?? 0;
  if (altTrial > 0 && srcTrial === 0) {
    fragments.push(`${altTrial}-day free trial`);
  }

  if (fragments.length === 0) {
    return alt.best_for;
  }

  // Capitalize first fragment
  const joined = fragments[0].charAt(0).toUpperCase() + fragments[0].slice(1) +
    (fragments.length > 1 ? `; ${fragments.slice(1).join('; ')}` : '') + '.';
  return joined;
}

// Same-type bonus prevents construction-PM and specialty tools from
// out-ranking real FSM-to-FSM matches when vertical overlap is high.
const TYPE_MATCH_BONUS = 2.0;
// Penalty for unknown / specialty tools when source is a definite type;
// they can still surface if no better candidates exist, but they don't
// out-rank real category matches.
const TYPE_MISMATCH_PENALTY = 1.0;

// Features most tools list, which say nothing about what kind of tool it is.
const GENERIC_FEATURES = new Set([
  'mobile_app',
  'reporting',
  'reports',
  'custom_workflows',
  'workflow_automation',
  'offline_mode',
  'quickbooks_integration',
  'photo_documentation',
  'esignature',
  'payment_processing',
  'checklists',
  'document_management',
]);

export function smartAlternatives(t: Tool, n: number = 6): ScoredAlternative[] {
  const sourceType = toolType(t);
  const sourceTier = priceTier(t);
  const sourceBucket = teamSizeBucket(t);
  const sourceTierIdx = PRICE_TIER_ORDER.indexOf(sourceTier);
  const sourceBucketIdx = TEAM_BUCKET_ORDER.indexOf(sourceBucket);

  // Filter candidates
  const candidates = tools.filter((c) => {
    if (c.slug === t.slug) return false;
    // Must share at least one vertical. CMMS tools carry no trades (they serve
    // in-house maintenance teams), so two CMMS tools match on type instead.
    const bothCmms = sourceType === 'cmms' && toolType(c) === 'cmms';
    if (!bothCmms && !c.verticals.some((v) => t.verticals.includes(v))) return false;
    // Tool-type compatibility check
    if (!typesCompatible(sourceType, toolType(c))) return false;
    return true;
  });

  const scored: ScoredAlternative[] = candidates.map((c) => {
    // 1. Vertical fit overlap (max 10): count verticals where BOTH source and
    // candidate have meaningful fit (≥7). This rewards broad overlap (e.g.
    // Jobber vs Housecall Pro sharing 10 verticals at 7+) over narrow
    // specialty matches (e.g. Jobber vs ZenMaid sharing 1 vertical at 10).
    let strongOverlapCount = 0;
    let strongOverlapDepth = 0;
    let weakOverlapCount = 0;
    for (const v of t.verticals) {
      if (!c.verticals.includes(v)) continue;
      const tFit = t.vertical_fit?.[v] ?? 5;
      const cFit = c.vertical_fit?.[v] ?? 5;
      if (tFit >= 7 && cFit >= 7) {
        strongOverlapCount++;
        strongOverlapDepth += Math.min(tFit, cFit) - 7;
      }
      else if (tFit >= 5 && cFit >= 5) weakOverlapCount++;
    }
    // Strong overlap worth 2 points each (capped at 10), weak worth 0.5. Each strong
    // overlap also earns 0.2 per point both tools score above 7, so a pest specialist
    // (10/10) outranks a generalist rated 7/10 for pest: until 2026-09-27 both counted
    // the same and PestPac's closest alternative was Vonigo, not FieldRoutes.
    const vfNormalized = Math.min(10, strongOverlapCount * 2 + strongOverlapDepth * 0.2 + weakOverlapCount * 0.5);

    // 2. Price tier proximity (max 10): same tier = 10, 1 away = 5, 2+ = 0.
    // If either side is quote-only there is no distance to measure, so score it neutral
    // rather than pretending an unknown price sits next to $250+.
    const candTier = priceTier(c);
    const candTierIdx = PRICE_TIER_ORDER.indexOf(candTier);
    const tierScore = (isQuoteOnlyTier(candTier) || isQuoteOnlyTier(sourceTier))
      ? 5
      : Math.max(0, 10 - Math.abs(sourceTierIdx - candTierIdx) * 5);

    // 3. Team size proximity (max 10): same = 10, 1 away = 7, 2 = 4, 3+ = 0
    const candBucketIdx = TEAM_BUCKET_ORDER.indexOf(teamSizeBucket(c));
    const bucketDistance = Math.abs(sourceBucketIdx - candBucketIdx);
    const bucketScore = Math.max(0, 10 - bucketDistance * 3);

    // Composite: vertical fit, price tier and team size. A 15% third-party
    // rating term was removed 2026-09-30 (ratings are no longer stored); it
    // had become a constant, so candidate order is unchanged.
    let score =
      vfNormalized * 0.4 +
      tierScore * 0.3 +
      bucketScore * 0.15;

    // Type-match bonus / penalty: same category wins ties; specialty tools
    // penalized when source is a definite type.
    const candType = toolType(c);
    if (sourceType !== 'unknown' && candType !== 'unknown') {
      if (sourceType === candType) {
        score += TYPE_MATCH_BONUS;
      } else {
        score -= TYPE_MISMATCH_PENALTY;
      }
    } else if (sourceType !== 'unknown' && candType === 'unknown') {
      // Specialty tools surfacing as alternatives to definite-type sources
      // get a penalty so real category matches win.
      score -= TYPE_MISMATCH_PENALTY;
    } else if (sourceType === 'unknown') {
      // An unclassified source is a specialty (takeoff, time tracking, sales CRM,
      // photo app), so compare what the tools do: one point per distinctive feature in
      // common (up to three), and none in common counts as a mismatch. Until
      // 2026-09-27 these pairs were unscored, so MarketSharp (a sales CRM) was matched
      // to CompanyCam (a photo app) and PlanSwift (takeoff) to SafetyCulture.
      const shared = (c.key_features ?? []).filter(
        (f) => !GENERIC_FEATURES.has(f) && (t.key_features ?? []).includes(f),
      ).length;
      if (shared === 0) score -= TYPE_MISMATCH_PENALTY;
      else score += Math.min(shared, 3);
    }

    const reason = buildAlternativeRationale(t, c);
    return { tool: c, score, reason };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, n);
}

// --- Freshness signal: every tool's pricing has a verified_date. Surfacing
// "how fresh is this data?" as a UI pill is our single biggest direct
// attack on competitors' staleness (e.g. Capterra's ServiceTitan profile is
// 9 months out of date). Three tiers: fresh ≤90 days, aging 91-180, stale >180.

export type FreshnessTier = 'fresh' | 'aging' | 'stale';

export function daysSinceVerified(t: Tool): number {
  const verifiedDate = t.pricing.verified_date;
  if (!verifiedDate) return Number.POSITIVE_INFINITY;
  const verified = new Date(verifiedDate);
  const now = new Date();
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((now.getTime() - verified.getTime()) / msPerDay);
}

export function freshnessTier(t: Tool): FreshnessTier {
  const d = daysSinceVerified(t);
  if (d <= 90) return 'fresh';
  if (d <= 180) return 'aging';
  return 'stale';
}

// Human-readable freshness phrase: "6 days ago" / "3 months ago" / "stale"
export function freshnessLabel(t: Tool): string {
  const d = daysSinceVerified(t);
  if (d === Number.POSITIVE_INFINITY) return 'No verified date';
  if (d === 0) return 'Verified today';
  if (d === 1) return 'Verified yesterday';
  if (d < 14) return `Verified ${d} days ago`;
  if (d < 60) return `Verified ${Math.round(d / 7)} weeks ago`;
  if (d < 365) return `Verified ${Math.round(d / 30)} months ago`;
  return `Verified ${Math.round(d / 365)}+ year(s) ago`;
}

// Sitewide freshness stats: used on homepage widget.
export interface FreshnessStats {
  fresh: number;
  aging: number;
  stale: number;
  verifiedLast30Days: number;
  totalTools: number;
}


/** Directory-wide count of entries whose verified_date falls within N days:
 *  tools (pricing.verified_date) + AI tools + all 8 adjacent US categories.
 *  Matches the aggregation on /verification-log/ so the homepage trust strip
 *  and the log can never disagree (added 2026-08-27). */
export function directoryVerifiedWithinDays(days: number): number {
  // Calendar days from today's UTC date, as /verification-log/ counts them (2026-11-14).
  const today = Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
  const cutoff = today - days * 86400000;
  const dates: (string | undefined)[] = [
    ...tools.map((t) => t.pricing.verified_date),
    ...aiTools.map((a) => a.verified_date),
    ...leadGenPlatforms.map((e) => e.verified_date),
    ...insuranceProviders.map((e) => e.verified_date),
    ...payrollServices.map((e) => e.verified_date),
    ...marketingAgencies.map((e) => e.verified_date),
    ...paymentProcessors.map((e) => e.verified_date),
    ...financingProviders.map((e) => e.verified_date),
    ...accountingSoftware.map((e) => e.verified_date),
    ...bankingProviders.map((e) => e.verified_date),
  ];
  return dates.filter((d) => d && new Date(d + 'T00:00:00Z').getTime() >= cutoff).length;
}

export function freshnessStats(): FreshnessStats {
  let fresh = 0;
  let aging = 0;
  let stale = 0;
  let verifiedLast30Days = 0;
  for (const t of tools) {
    const tier = freshnessTier(t);
    if (tier === 'fresh') fresh++;
    else if (tier === 'aging') aging++;
    else stale++;
    if (daysSinceVerified(t) <= 30) verifiedLast30Days++;
  }
  return {
    fresh,
    aging,
    stale,
    verifiedLast30Days,
    totalTools: tools.length,
  };
}

// --- Cross-link audit: convert competitor tool name mentions in prose
// into clickable links to /tools/<slug>/. Used in the tool review template
// to make every Phase 2 narrative section discoverable to crawlers and
// human readers.
//
// Behaviour:
// - Word-boundary, case-sensitive matching (prevents false positives like
//   "joist" the wood beam matching the Joist tool, since brand names are
//   capitalized).
// - Longest-first matching so multi-word names ("Service Autopilot") win
//   over shorter substrings.
// - Excludes the current tool's own name (no self-links).
// - HTML-escapes input before injecting links (safe to use with set:html).
// - Includes optional aliases for tools whose brand name is commonly
//   shortened in prose (e.g. "Limble CMMS" also matched as "Limble").

const TOOL_NAME_ALIASES: Record<string, string> = {
  // alias -> canonical slug
  'Limble': 'limble',
  'Houzz': 'houzz-pro',
  'HCP': 'housecall-pro',
  'STitan': 'servicetitan',
};

// Tool names that are also plan names or ordinary words, or that another company
// shares. Auto-linking them made false links (found 2026-09-30): "Essential" plans at
// MaintainX, UpKeep and Leap linked to Essential Fire; "Solo" plans and "solo
// operators" linked to the Solo solar tool; "Leap Tools, Inc." (Roomvo's parent)
// linked to the unrelated Leap CRM. Link these tools explicitly where needed.
const NO_AUTOLINK_NAMES = new Set(['Essential', 'Solo']);
const NO_AUTOLINK_WHEN_FOLLOWED_BY: Record<string, RegExp> = { Leap: /^ Tools\b/ };

function escapeHtmlForLinkify(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function regexEscape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function linkifyTools(text: string | undefined, currentSlug: string): string {
  if (!text) return '';
  const escaped = escapeHtmlForLinkify(text);

  // Build mapping of display-name -> slug, excluding the current tool
  // and any alias whose target is the current tool.
  const nameToSlug = new Map<string, string>();
  for (const t of tools) {
    if (t.slug === currentSlug) continue;
    if (NO_AUTOLINK_NAMES.has(t.name)) continue;
    nameToSlug.set(t.name, t.slug);
  }
  for (const [alias, targetSlug] of Object.entries(TOOL_NAME_ALIASES)) {
    if (targetSlug === currentSlug) continue;
    if (!tools.some((t) => t.slug === targetSlug)) continue;
    // Don't overwrite if a full tool name already maps to this alias
    if (!nameToSlug.has(alias)) nameToSlug.set(alias, targetSlug);
  }
  if (nameToSlug.size === 0) return linkifyGlossary(escaped);

  // Sort names longest-first so "Service Autopilot" matches before "Service"
  const names = Array.from(nameToSlug.keys()).sort(
    (a, b) => b.length - a.length,
  );
  const pattern = new RegExp(`\\b(${names.map(regexEscape).join('|')})\\b`, 'g');

  // Track positions already wrapped so we don't double-link inside an <a>
  // that a longer name already created. The regex's left-to-right pass with
  // greedy alternation handles ordering, so we only need to guard against
  // post-replacement substring matches, but since we run the regex once
  // against the original escaped text, no double-linking happens.
  const withToolLinks = escaped.replace(pattern, (match, _name, offset: number, whole: string) => {
    const slug = nameToSlug.get(match);
    if (!slug) return match;
    const notBefore = NO_AUTOLINK_WHEN_FOLLOWED_BY[match];
    if (notBefore && notBefore.test(whole.slice(offset + match.length))) return match;
    return `<a href="/tools/${slug}/" class="font-medium underline decoration-orange-400 decoration-2 underline-offset-2 hover:decoration-orange-600">${match}</a>`;
  });

  // Then layer on glossary cross-references for jargon terms
  return linkifyGlossary(withToolLinks);
}

// --- Glossary cross-reference: links jargon terms in prose to /glossary/
// definitions. Wikipedia-style cross-references. Case-INsensitive matching
// for terms that appear naturally in lowercase prose ("dispatching",
// "service agreement"); abbreviations (FSM, CMMS, AIA) require the exact
// uppercase form. Only the first occurrence per text block gets linked
// to avoid clutter.

// Curated term → slug map. Pulled from /glossary/ categories. Sorted
// longest-first via .length comparator at use time. Each entry: [term,
// glossary-slug, case-sensitivity flag (true = exact case required)].
const GLOSSARY_TERMS: Array<[string, string, boolean]> = [
  // Multi-word terms first (longer = matched first)
  ['custom-quoted pricing', 'custom-quoted', false],
  ['per-company pricing', 'per-company-pricing', false],
  ['per-user pricing', 'per-user-pricing', false],
  ['implementation fee', 'implementation-fee', false],
  ['service agreement', 'service-agreement', false],
  ['service agreements', 'service-agreement', false],
  ['customer portal', 'customer-portal', false],
  ['route optimization', 'route-optimization', false],
  ['membership program', 'membership-program', false],
  ['consumer financing', 'consumer-financing', false],
  ['selection management', 'selection-management', false],
  ['chemical tracking', 'chemical-tracking', false],
  ['asset tracking', 'asset-tracking', false],
  ['preventive maintenance', 'preventive-maintenance', false],
  ['parallel run', 'parallel-run', false],
  ['vendor lockout', 'vendor-lockout', false],
  ['implementation manager', 'implementation-manager', false],
  ['adoption resistance', 'adoption-resistance', false],
  ['change orders', 'change-orders', false],
  ['two-way SMS', 'two-way-sms', false],
  ['AIA billing', 'aia-billing', true],
  ['Google Local Services Ads', 'lsa', true],
  ['QuickBooks Online', 'qbo-vs-desktop', true],
  ['QuickBooks Desktop', 'qbo-vs-desktop', true],
  ['Sage Intacct', 'sage-intacct-netsuite', true],
  // Single-word abbreviations require exact case
  ['FSM', 'fsm', true],
  ['CMMS', 'cmms', true],
  ['LSA', 'lsa', true],
  ['CRM', 'crm', true],
  ['Xero', 'xero', true],
  ['Stripe', 'stripe', true],
  ['Zapier', 'zapier', true],
  ['NetSuite', 'sage-intacct-netsuite', true],
];

function linkifyGlossary(html: string): string {
  // Track which terms we've already linked (first-occurrence-only policy)
  const alreadyLinked = new Set<string>();
  // Sort longest-first
  const sortedTerms = [...GLOSSARY_TERMS].sort((a, b) => b[0].length - a[0].length);

  let result = html;
  for (const [term, slug, caseSensitive] of sortedTerms) {
    if (alreadyLinked.has(slug)) continue;
    const flags = caseSensitive ? '' : 'i';
    const pattern = new RegExp(`\\b(${regexEscape(term)})\\b`, flags);
    // Find a match that isn't already inside an anchor tag.
    let match: RegExpExecArray | null = null;
    let searchFrom = 0;
    while (searchFrom < result.length) {
      const re = new RegExp(`\\b(${regexEscape(term)})\\b`, flags + 'g');
      re.lastIndex = searchFrom;
      const m = re.exec(result);
      if (!m) break;
      // Check if the match is inside an <a> tag: scan backwards from match for
      // an unclosed <a; if found before a </a, skip this match.
      const before = result.slice(0, m.index);
      const lastOpenA = before.lastIndexOf('<a ');
      const lastCloseA = before.lastIndexOf('</a>');
      if (lastOpenA > lastCloseA) {
        // Inside an existing link: skip this occurrence and continue
        searchFrom = m.index + m[0].length;
        continue;
      }
      match = m;
      break;
    }
    if (!match) continue;
    // Replace this single occurrence
    const matchedText = match[0];
    const replacement = `<a href="/glossary/#${slug}" class="border-b border-dotted border-slate-400 hover:border-orange-500 hover:text-orange-700">${matchedText}</a>`;
    result = result.slice(0, match.index) + replacement + result.slice(match.index + matchedText.length);
    alreadyLinked.add(slug);
  }
  return result;
}

// --- WrenchStack Awards 2026 (archived) --------------------------------------
// Chosen 2026-05-28 under an earlier Fit Score; archived, shown only on /awards/ and /awards/2026/.

export interface AwardCategory {
  slug: string;
  label: string;
  winner_slug: string;
  why: string;
  honorable_mentions: string[];
  buyer_signal: string;
}

export interface AwardsData {
  year: number;
  published_date: string;
  archived?: boolean;
  archived_date?: string;
  methodology_summary: string;
  categories: AwardCategory[];
}

export const awards: AwardsData = awardsData as AwardsData;

/** True once the 2026 awards are archived: no award is shown outside /awards/. */
export const awardsArchived = awards.archived === true;

export interface ToolAward {
  category: AwardCategory;
  kind: 'winner' | 'honorable_mention';
}

/** Returns all awards (wins + HMs) a tool received, in award-list order. */
export function awardsForTool(toolSlug: string): ToolAward[] {
  const result: ToolAward[] = [];
  for (const cat of awards.categories) {
    if (cat.winner_slug === toolSlug) {
      result.push({ category: cat, kind: 'winner' });
    } else if (cat.honorable_mentions.includes(toolSlug)) {
      result.push({ category: cat, kind: 'honorable_mention' });
    }
  }
  return result;
}

/** Returns only outright wins for a tool (used for prominent badges). */
export function winsForTool(toolSlug: string): AwardCategory[] {
  return awards.categories.filter((c) => c.winner_slug === toolSlug);
}

/** Awards to show on reviews and ledgers; empty once archived. */
export function currentAwardsForTool(toolSlug: string): ToolAward[] {
  return awardsArchived ? [] : awardsForTool(toolSlug);
}

// --- User reviews ------------------------------------------------------------
// Submissions arrive via Web3Forms. Approved reviews are added to reviews.json
// after manual moderation. Tool pages show the review block and form only for a
// tool with at least one approved review; there is no empty state.

export interface UserReview {
  id: string;
  tool_slug: string;
  rating: number;
  reviewer_role: 'owner' | 'tech' | 'admin' | 'manager' | 'other';
  team_size: string;
  vertical: string;
  pros: string;
  cons: string;
  would_recommend: boolean;
  verified_buyer: boolean;
  submitted_date: string;
  moderated_date: string;
}

export const reviews: UserReview[] = (reviewsData as { reviews: UserReview[] }).reviews;

export function reviewsForTool(toolSlug: string): UserReview[] {
  return reviews
    .filter((r) => r.tool_slug === toolSlug)
    .sort((a, b) => b.submitted_date.localeCompare(a.submitted_date));
}

export function userRatingForTool(toolSlug: string): { avg: number; count: number } | null {
  const rs = reviewsForTool(toolSlug);
  if (rs.length === 0) return null;
  const avg = rs.reduce((a, r) => a + r.rating, 0) / rs.length;
  return { avg, count: rs.length };
}

// --- Lead-gen platforms (Phase 1 multi-category expansion) -------------------

export type LeadModel =
  | 'exclusive'
  | 'shared'
  | 'pay-per-call'
  | 'marketplace-bid'
  | 'directory-listing'
  | 'display-ads'
  | 'call-tracking';

export type PricingModel =
  | 'pay-per-lead'
  | 'pay-per-quote'
  | 'pay-per-call'
  | 'pay-per-click'
  | 'subscription'
  | 'marketplace-bid'
  | 'daily-budget'
  | 'pay-per-impression';

export interface LeadGenRatings {
  trustpilot: number | null;
  bbb: string | null;
  reddit_sentiment: string | null;
}

export interface LeadGenFaq {
  q: string;
  a: string;
}

export interface LeadGenPlatform {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  lead_model: LeadModel;
  pricing_model: PricingModel;
  typical_cost: string;
  exclusivity: string;
  verticals: string[];
  geographic_coverage: string;
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: LeadGenRatings;
  key_features: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  platform_faqs: LeadGenFaq[];
}

export const leadGenPlatforms: LeadGenPlatform[] = (leadGenData as { platforms: LeadGenPlatform[] }).platforms;

export function getLeadGenPlatform(slug: string): LeadGenPlatform | undefined {
  return leadGenPlatforms.find((p) => p.slug === slug);
}

export function leadGenPlatformsForVertical(verticalSlug: string): LeadGenPlatform[] {
  return leadGenPlatforms.filter((p) => p.verticals.includes(verticalSlug));
}

export function leadGenPlatformsByModel(model: LeadModel): LeadGenPlatform[] {
  return leadGenPlatforms.filter((p) => p.lead_model === model);
}

/** Tier classification from verified facts only (2026-09-30): third-party ratings and
 *  forum sentiment are not inputs. F = reputation warning; S = no warning and each lead
 *  or call goes to one business (exclusive or pay-per-call); A = everything else. */
export function leadGenTier(p: LeadGenPlatform): 'S' | 'A' | 'F' {
  if (p.reputation_flag) return 'F';
  if (p.lead_model === 'exclusive' || p.lead_model === 'pay-per-call') return 'S';
  return 'A';
}

// --- Insurance providers (Phase 2 multi-category expansion) ------------------

export type ProviderType = 'direct-carrier' | 'broker' | 'mga' | 'mutual-carrier';
export type DistributionModel = 'direct-digital' | 'agent-only' | 'hybrid';

export interface InsuranceRatings {
  trustpilot: number | null;
  bbb: string | null;
  am_best: string | null;
  reddit_sentiment: string | null;
}

export interface InsuranceProvider {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  provider_type: ProviderType;
  distribution_model: DistributionModel;
  insurance_lines: string[];
  quote_speed: string;
  typical_premium_range: string;
  verticals: string[];
  geographic_coverage: string;
  states_note: string;
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: InsuranceRatings;
  key_features: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  provider_faqs: LeadGenFaq[];
}

export const insuranceProviders: InsuranceProvider[] = (insuranceData as { providers: InsuranceProvider[] }).providers;

export function getInsuranceProvider(slug: string): InsuranceProvider | undefined {
  return insuranceProviders.find((p) => p.slug === slug);
}

export function insuranceProvidersForVertical(verticalSlug: string): InsuranceProvider[] {
  return insuranceProviders.filter((p) => p.verticals.includes(verticalSlug));
}

/** Tier classification from verified facts only (2026-09-30). Nothing we can verify
 *  ranks insurers on quality (premiums are quoted, ratings are not reproduced), so there
 *  is no Tier S: F = reputation warning, A = no warning. Affiliate status is never an input. */
export function insuranceTier(p: InsuranceProvider): 'S' | 'A' | 'F' {
  return p.reputation_flag ? 'F' : 'A';
}

// --- Payroll services (Phase 3 multi-category expansion) ---------------------

export type PayrollServiceType = 'modern-saas' | 'embedded' | 'all-in-one-hr' | 'legacy-payroll' | 'peo' | 'specialty';

export interface PayrollRatings {
  g2: number | null;
  capterra: number | null;
  trustpilot: number | null;
  reddit_sentiment: string | null;
}

export interface PayrollService {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  service_type: PayrollServiceType;
  pricing_model: string;
  starting_price_usd: number | null;
  per_employee_fee_usd: number | null;
  pricing_summary: string;
  free_trial_days: number;
  verticals_supported: string[];
  geographic_coverage: string;
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: PayrollRatings;
  key_features: string[];
  integrations: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  service_faqs: LeadGenFaq[];
}

export const payrollServices: PayrollService[] = (payrollData as { services: PayrollService[] }).services;

export function getPayrollService(slug: string): PayrollService | undefined {
  return payrollServices.find((s) => s.slug === slug);
}

/** Tier classification for payroll services. */
export function payrollTier(s: PayrollService): 'S' | 'A' | 'B' {
  if (s.reputation_flag) return 'B';
  // Verified facts only (2026-09-30): third-party ratings are not inputs.
  // Legacy payroll and PEOs -> Tier B; online or specialty payroll with a
  // published starting price -> Tier S; everything else -> Tier A.
  if (s.service_type === 'legacy-payroll' || s.service_type === 'peo') return 'B';
  if ((s.service_type === 'modern-saas' || s.service_type === 'specialty') && s.starting_price_usd !== null) return 'S';
  return 'A';
}

/** Pick the right payroll service for a given employee-count bucket. */
export type EmployeeBucket = '1-5' | '6-20' | '20+';
export function payrollPicksForBucket(bucket: EmployeeBucket): PayrollService[] {
  const all = payrollServices;
  switch (bucket) {
    case '1-5':
      // Recommend cheapest tax-filing + Gusto for benefits
      return all.filter((s) => ['patriot-payroll', 'gusto', 'onpay', 'square-payroll', 'hourly'].includes(s.slug));
    case '6-20':
      // Sweet spot for modern SMB payroll
      return all.filter((s) => ['gusto', 'onpay', 'hourly', 'quickbooks-payroll', 'patriot-payroll'].includes(s.slug));
    case '20+':
      // Mid-market: Gusto Plus, Rippling, possibly legacy options
      return all.filter((s) => ['gusto', 'rippling', 'adp-run', 'paychex-flex', 'onpay'].includes(s.slug));
  }
}

// --- Marketing agencies (Phase 4 multi-category expansion) -------------------

export type AgencyType = 'trade-specific' | 'home-services-focus' | 'generalist' | 'lead-gen-hybrid';

export interface AgencyRatings {
  google: number | null;
  trustpilot: number | null;
  bbb: string | null;
  reddit_sentiment: string | null;
}

export interface MarketingAgency {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  agency_type: AgencyType;
  services_offered: string[];
  pricing_model: string;
  typical_retainer_usd: string;
  /** True when the agency's own site publishes the price of its core service (verified 2026-09-30). */
  pricing_published: boolean;
  /** The agency's published minimum term in months: 0 = no minimum term (month to month,
   *  no contract), null = no minimum term published. Month-to-month agencies stored 1
   *  until 2026-11-03, which pages printed as a "1-month minimum". */
  minimum_contract_months: number | null;
  /** Optional scope of the minimum term, shown in brackets after it (e.g. monthly plans only). */
  minimum_contract_note?: string;
  verticals_specialty: string[];
  geographic_coverage: string;
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: AgencyRatings;
  key_features: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  agency_faqs: LeadGenFaq[];
}

export const marketingAgencies: MarketingAgency[] = (agenciesData as { agencies: MarketingAgency[] }).agencies;

export function getMarketingAgency(slug: string): MarketingAgency | undefined {
  return marketingAgencies.find((a) => a.slug === slug);
}

export function agenciesForVertical(verticalSlug: string): MarketingAgency[] {
  return marketingAgencies.filter((a) => a.verticals_specialty.includes(verticalSlug) || a.agency_type === 'home-services-focus');
}

/** Tier classification for marketing agencies. */
export function agencyTier(a: MarketingAgency): 'S' | 'A' | 'F' {
  if (a.reputation_flag) return 'F';
  // Verified facts only (2026-09-30): Tier S = no warning and the agency's own
  // site publishes the price of its core service. Ratings are not inputs.
  if (a.pricing_published) return 'S';
  return 'A';
}

// --- AI tools (Phase 1 net-new category: AI front office for trades) ----------
// Distinct from FSM software: AI receptionists, estimating, marketing, etc.
// Many vendors are early-stage with volatile or sales-quoted pricing, so
// starting_price_usd / founded / headquartered are nullable and the template
// renders them conditionally.

export type AiToolCategory =
  | 'ai-receptionist'
  | 'ai-estimating'
  | 'ai-marketing'
  | 'ai-scheduling'
  | 'ai-all-in-one';

export interface AiToolRatings {
  g2: number | null;
  capterra: number | null;
  trustpilot: number | null;
  reddit_sentiment: string | null;
}

export interface AiTool {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  ai_category: AiToolCategory;
  pricing_summary: string;
  starting_price_usd: number | null;
  /** What the starting price is charged for or how it is billed, when it is not a plain
   *  month-to-month price ("per location, billed yearly"). Shown after the figure. */
  starting_price_terms?: string;
  free_trial_days: number | null;
  verticals_supported: string[];
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: AiToolRatings;
  key_features: string[];
  integrations: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  ai_faqs: LeadGenFaq[];
}

export const aiTools: AiTool[] = (aiToolsData as { ai_tools: AiTool[] }).ai_tools;

export function getAiTool(slug: string): AiTool | undefined {
  return aiTools.find((t) => t.slug === slug);
}

export const AI_CATEGORY_META: Record<AiToolCategory, { label: string; blurb: string }> = {
  'ai-receptionist': { label: 'AI Receptionists & Call Answering', blurb: 'AI voice agents that answer inbound calls, take messages and book jobs, so calls you miss on a job site still reach someone.' },
  'ai-estimating': { label: 'AI Estimating & Measurement', blurb: 'Roof and building measurements from phone photos or aerial and satellite imagery, and estimates drafted from site documentation, web forms, phone calls or video walk-throughs.' },
  'ai-scheduling': { label: 'AI Scheduling & Dispatch', blurb: 'Route optimization that plans each day of stops for drivers or crews.' },
  'ai-marketing': { label: 'AI Marketing & Reviews', blurb: 'Review requests and reputation management; some of these tools add AI assistants, customer messaging and payments.' },
  'ai-all-in-one': { label: 'AI All-in-One Assistants', blurb: 'Broad AI assistants spanning calls, follow-up, and back-office tasks.' },
};

export function aiToolsByCategory(): Array<{ category: AiToolCategory; tools: AiTool[] }> {
  const order: AiToolCategory[] = ['ai-receptionist', 'ai-estimating', 'ai-scheduling', 'ai-marketing', 'ai-all-in-one'];
  return order
    .map((category) => ({ category, tools: aiTools.filter((t) => t.ai_category === category) }))
    .filter((g) => g.tools.length > 0);
}

// --- Payment processors (Phase 2 new category: payments) ----------------------
// Trade-agnostic: every contractor takes payments. Grouped by pricing MODEL
// (flat-rate / interchange-plus / subscription), which is the core buyer decision.

export type PaymentPricingModel = 'flat-rate' | 'interchange-plus' | 'subscription' | 'tiered' | 'custom-quote';

export interface PaymentRatings {
  g2: number | null;
  capterra: number | null;
  trustpilot: number | null;
  reddit_sentiment: string | null;
}

export interface PaymentProcessor {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  pricing_model: PaymentPricingModel;
  pricing_summary: string;
  /** A number (dollars) for published flat fees, or descriptive text. */
  monthly_fee: string | number | null;
  verticals_supported: string[];
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: PaymentRatings;
  key_features: string[];
  integrations: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  faqs: LeadGenFaq[];
}

export const paymentProcessors: PaymentProcessor[] = (paymentsData as { processors: PaymentProcessor[] }).processors;

export function getPaymentProcessor(slug: string): PaymentProcessor | undefined {
  return paymentProcessors.find((p) => p.slug === slug);
}

export const PAYMENT_MODEL_META: Record<PaymentPricingModel, { label: string; blurb: string }> = {
  'flat-rate': { label: 'Flat-Rate Processors', blurb: 'One published rate per payment type, often a percentage plus a fixed fee (Square Free charges 2.6% + 15 cents in person). Easy to read on a statement; the processor\'s markup is built into each rate rather than shown separately.' },
  'interchange-plus': { label: 'Interchange-Plus Pricing', blurb: 'You pay the interchange cost set by the card networks plus a separate processor or platform markup. Statements can be more detailed than with a flat rate, and your total cost depends on the mix of cards your customers use.' },
  'subscription': { label: 'Subscription / Membership Pricing', blurb: 'A monthly fee (a subscription, gateway fee or software plan) on top of per-transaction costs. Stax says it passes interchange through at cost with no percentage markup; Authorize.Net and Clover also charge per-transaction processing fees. Compare the monthly fee with your card volume, including slow months.' },
  'tiered': { label: 'Tiered Pricing', blurb: 'Rates grouped into qualified, mid-qualified and non-qualified buckets. Ask which transactions fall into each bucket and get the rate for each in writing before you sign.' },
  'custom-quote': { label: 'Custom-Quote Processors', blurb: 'No public rate card: pricing is set in a sales quote. Get the full fee schedule, contract term and any early-termination fee in writing before you sign.' },
};

/** Display text for a processor's monthly fee (numbers become "$14.95"; text keeps its first clause). */
export function formatMonthlyFee(fee: string | number | null): string {
  if (fee === null || fee === undefined || fee === '') return 'Not listed';
  if (typeof fee === 'number') return `$${fee}`;
  return fee.split(';')[0].trim();
}

export function paymentsByModel(): Array<{ model: PaymentPricingModel; processors: PaymentProcessor[] }> {
  const order: PaymentPricingModel[] = ['flat-rate', 'interchange-plus', 'subscription', 'tiered', 'custom-quote'];
  return order
    .map((model) => ({ model, processors: paymentProcessors.filter((p) => p.pricing_model === model) }))
    .filter((g) => g.processors.length > 0);
}

// --- Financing providers (Phase 2 new category: consumer/contractor financing)
// Point-of-sale financing and lender marketplaces that let contractors offer
// monthly payments on big-ticket jobs. Grouped by financing MODEL.

export type FinancingModel = 'embedded-pos' | 'marketplace' | 'lender' | 'card';

export interface FinancingRatings {
  trustpilot: number | null;
  bbb: string | null;
  reddit_sentiment: string | null;
}

export interface FinancingProvider {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  financing_model: FinancingModel;
  pricing_summary: string;
  apr_range: string;
  loan_range: string;
  contractor_cost: string;
  verticals_supported: string[];
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: FinancingRatings;
  key_features: string[];
  integrations: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  faqs: LeadGenFaq[];
}

export const financingProviders: FinancingProvider[] = (financingData as { providers: FinancingProvider[] }).providers;

export function getFinancingProvider(slug: string): FinancingProvider | undefined {
  return financingProviders.find((p) => p.slug === slug);
}

export const FINANCING_MODEL_META: Record<FinancingModel, { label: string; blurb: string }> = {
  'embedded-pos': { label: 'Embedded Point-of-Sale Financing', blurb: 'Pay-over-time plans offered at the point of sale, from your software, quote, invoice or checkout. The business pays a fee on each financed sale, which not every provider publishes, and the customer repays over time.' },
  'marketplace': { label: 'Financing Marketplaces', blurb: 'Platforms that connect your customer with partner lenders instead of lending themselves. Hearth and Acorn Finance show customers offers from multiple lenders, and the loan funds go to the customer, who then pays you; PowerPay pays the provider directly. Contractor costs differ: Acorn says it charges contractors no fees, Hearth charges an annual subscription, and PowerPay does not publish its contractor fees.' },
  'lender': { label: 'Direct Lenders', blurb: 'Lenders that fund home-improvement loans directly.' },
  'card': { label: 'Promotional Credit Cards', blurb: 'Revolving credit with promotional financing plans for home projects, such as deferred-interest offers. The contractor pays a merchant fee that depends on the promotion.' },
};

export function financingByModel(): Array<{ model: FinancingModel; providers: FinancingProvider[] }> {
  const order: FinancingModel[] = ['embedded-pos', 'marketplace', 'lender', 'card'];
  return order
    .map((model) => ({ model, providers: financingProviders.filter((p) => p.financing_model === model) }))
    .filter((g) => g.providers.length > 0);
}

// --- Accounting software (Phase 2 new category: accounting) -------------------
// Trade-agnostic. Grouped by positioning (full double-entry / invoicing-first / free).

export type AccountingPositioning = 'full-accounting' | 'invoicing-first' | 'free' | 'enterprise' | 'bill-pay';

export interface AccountingRatings {
  g2: number | null;
  capterra: number | null;
  trustpilot: number | null;
  reddit_sentiment: string | null;
}

export interface AccountingSoftware {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  positioning: AccountingPositioning;
  pricing_summary: string;
  starting_price_usd: number | null;
  free_trial_days: number;
  verticals_supported: string[];
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: AccountingRatings;
  key_features: string[];
  integrations: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  faqs: LeadGenFaq[];
}

export const accountingSoftware: AccountingSoftware[] = (accountingData as { software: AccountingSoftware[] }).software;

export function getAccountingSoftware(slug: string): AccountingSoftware | undefined {
  return accountingSoftware.find((a) => a.slug === slug);
}

export const ACCOUNTING_POSITION_META: Record<AccountingPositioning, { label: string; blurb: string }> = {
  'full-accounting': { label: 'Full Double-Entry Accounting', blurb: 'Complete double-entry accounting (bank reconciliation, receivables and payables, reporting) for businesses with employees, inventory or an outside accountant. Check that your field service software syncs with the one you choose.' },
  'invoicing-first': { label: 'Invoicing-First Accounting', blurb: 'Built around invoicing, time tracking and getting paid, with lighter bookkeeping, for solo and small service businesses that care most about billing.' },
  'free': { label: 'Free Accounting', blurb: 'Core accounting and invoicing with no monthly fee on the base plan; the vendor earns from payments, payroll and paid add-ons. Suits very small or new businesses.' },
  // Was "Mid-Market / Enterprise: heavier accounting for larger or multi-entity
  // operations" until 2026-10-01; the one entry here (Striven) is an all-in-one platform
  // for small-to-mid contractors (best team size 5-50) and no entry records multi-entity.
  'enterprise': { label: 'All-in-One Platforms with Accounting', blurb: 'Accounting built into a per-user business platform, alongside job costing and technician scheduling.' },
  'bill-pay': { label: 'Bill Pay / Accounts Payable', blurb: 'Pays your vendors, subs, and suppliers (ACH, check, or card) and syncs to your books, an accounts-payable layer that sits alongside accounting rather than replacing it.' },
};

export function accountingByPosition(): Array<{ position: AccountingPositioning; software: AccountingSoftware[] }> {
  const order: AccountingPositioning[] = ['full-accounting', 'invoicing-first', 'free', 'enterprise', 'bill-pay'];
  return order
    .map((position) => ({ position, software: accountingSoftware.filter((a) => a.positioning === position) }))
    .filter((g) => g.software.length > 0);
}

// --- Banking providers (Phase 2 new category: business banking) ---------------
// Fintech business-banking platforms (FDIC-insured via partner banks). Grouped
// by focus (self-employed / business-checking / credit-and-lending).

export type BankingFocus = 'self-employed' | 'business-checking' | 'credit-and-lending';

export interface BankingRatings {
  trustpilot: number | null;
  bbb: string | null;
  reddit_sentiment: string | null;
}

export interface BankingProvider {
  slug: string;
  name: string;
  vendor_url: string;
  affiliate_url: string;
  tagline: string;
  banking_focus: BankingFocus;
  pricing_summary: string;
  monthly_fee: string;
  apy: string;
  verticals_supported: string[];
  founded: number | null;
  headquartered: string;
  long_description: string;
  how_it_works: string;
  pros_detail: ProConItem[];
  cons_detail: ProConItem[];
  best_for: string;
  best_team_size: string;
  weaknesses: string;
  reputation_flag: string | null;
  ratings: BankingRatings;
  key_features: string[];
  integrations: string[];
  affiliate_program: string;
  affiliate_payout_note: string;
  verified_date: string;
  faqs: LeadGenFaq[];
}

export const bankingProviders: BankingProvider[] = (bankingData as { providers: BankingProvider[] }).providers;

export function getBankingProvider(slug: string): BankingProvider | undefined {
  return bankingProviders.find((p) => p.slug === slug);
}

export const BANKING_FOCUS_META: Record<BankingFocus, { label: string; blurb: string }> = {
  'self-employed': { label: 'Self-Employed & Solo Banking', blurb: 'Banking apps aimed at solo and 1099 operators that pair checking with tax set-aside and bookkeeping tools. Check which plan includes each feature: some need a paid monthly plan.' },
  'business-checking': { label: 'Small-Business Checking', blurb: 'Business checking with a $0 monthly fee on the base plan, from fintechs that bank through partner banks (Novo, Relay, Mercury) and a national bank with branches (U.S. Bank). Relay is built around multiple accounts for methods like Profit First. Wire, cash-deposit and transaction fees differ, so compare them with how you get paid.' },
  'credit-and-lending': { label: 'Banking + Credit & Lending', blurb: 'Business checking from providers that also offer business credit: Bluevine pairs interest-bearing checking with lines of credit from $1,000 to $250,000, issued by Celtic Bank, and Chase and Bank of America are big banks with branches and business lending whose checking pays no interest.' },
};

export function bankingByFocus(): Array<{ focus: BankingFocus; providers: BankingProvider[] }> {
  const order: BankingFocus[] = ['self-employed', 'business-checking', 'credit-and-lending'];
  return order
    .map((focus) => ({ focus, providers: bankingProviders.filter((p) => p.banking_focus === focus) }))
    .filter((g) => g.providers.length > 0);
}




// Single source of truth for the median entry price.
//
// Added 2026-08-30. Four pages had each copy-pasted `prices[Math.floor(len/2)]`,
// which is the upper-middle value, not a median: with an even number of priced
// tools it silently overstates. trends-2026.astro was publishing $79 as the
// headline "median" while its own per-trade table (which did average the two
// middle values) used the correct method. The open CSV/JSON dataset carried the
// same overstatement, so anyone citing us inherited it.
export function medianUsd(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

/** Entry prices of every tool that publishes a real paid starting price. */
export function pricedEntryValues(list: Tool[] = tools): number[] {
  return list
    .filter((t) => t.pricing.starting_at_usd !== null && t.pricing.starting_at_usd > 0)
    .map((t) => t.pricing.starting_at_usd!);
}

// --- Directory-wide headline stats ------------------------------------------
//
// Added 2026-09-04, for the same reason medianUsd() was: a number that appears
// on more than one surface drifts. /reputation-flags/ hardcoded `725` as the
// directory total while the data files held 729, and public/llms.txt still
// published the pre-fix median of $75 four days after every page had moved to
// $77. Anything quoted as a headline figure belongs here, computed, so a data
// edit updates every surface at once.

/** Every US-category vendor list, in the order the site presents them. */
export function usVendorLists(): Array<{ label: string; count: number }> {
  return [
    { label: 'field-service software', count: tools.length },
    { label: 'lead generation', count: leadGenPlatforms.length },
    { label: 'insurance', count: insuranceProviders.length },
    { label: 'payroll', count: payrollServices.length },
    { label: 'marketing agencies', count: marketingAgencies.length },
    { label: 'AI tools', count: aiTools.length },
    { label: 'payments', count: paymentProcessors.length },
    { label: 'financing', count: financingProviders.length },
    { label: 'accounting', count: accountingSoftware.length },
    { label: 'banking', count: bankingProviders.length },
  ];
}

/** Total US vendors across all 10 categories. */
export function usVendorTotal(): number {
  return usVendorLists().reduce((n, c) => n + c.count, 0);
}

export interface FlaggedEntry {
  name: string;
  slug: string;
  url: string;
  flag: string;
  verified: string;
}

export interface FlagGroup {
  category: string;
  categoryUrl: string;
  /** Every vendor in the category, flagged or not. */
  total: number;
  entries: FlaggedEntry[];
}

function collectFlags(
  arr: Array<{ name: string; slug: string; reputation_flag?: string | null; verified_date?: string }>,
  category: string,
  prefix: string
): FlagGroup {
  return {
    category,
    categoryUrl: `/${prefix}/`,
    total: arr.length,
    entries: arr
      .filter((e) => e.reputation_flag)
      .map((e) => ({
        name: e.name,
        slug: e.slug,
        url: `/${prefix}/${e.slug}/`,
        flag: e.reputation_flag as string,
        verified: e.verified_date ?? '',
      })),
  };
}

/** Every documented reputation warning in the US directory, grouped by category.
 *  The one definition of the flag count: every page that quotes it reads this.
 *  AI tools added 2026-10-01: this list was written when no AI tool carried a
 *  flag, so NiceJob's (added 2026-09-30, shown as a reputation warning on its
 *  page) was missing here while /trends-2026/, /press/ and /research/index/
 *  counted it, and the totals differed (24 against 25). */
export function reputationFlagGroups(): FlagGroup[] {
  return [
    collectFlags(leadGenPlatforms, 'Lead generation', 'lead-gen'),
    collectFlags(financingProviders, 'Consumer financing', 'financing'),
    collectFlags(insuranceProviders, 'Insurance', 'insurance'),
    collectFlags(paymentProcessors, 'Payments', 'payments'),
    collectFlags(bankingProviders, 'Business banking', 'banking'),
    collectFlags(marketingAgencies, 'Marketing agencies', 'agencies'),
    collectFlags(payrollServices, 'Payroll', 'payroll'),
    collectFlags(accountingSoftware, 'Accounting', 'accounting'),
    collectFlags(aiTools, 'AI tools', 'ai-tools'),
  ].filter((g) => g.entries.length > 0);
}

export function totalReputationFlags(): number {
  return reputationFlagGroups().reduce((n, g) => n + g.entries.length, 0);
}

/** Quote-only: the vendor publishes no price at all (pricing_model 'quote_only').
 *  A null starting_at_usd is NOT the test: trash-flow (priced by module) and
 *  pylon-solar (per-project fees) have no monthly starting price but do publish
 *  prices, with pricing_model 'unclear'. Added 2026-10-01 as the one definition. */
export function isQuoteOnly(t: Tool): boolean {
  return t.pricing.pricing_model === 'quote_only';
}

/** Publishes prices, but no monthly starting price: module prices (Trash Flow) or
 *  per-project fees (Pylon). Not quote-only. Added 2026-10-01. */
export function nonMonthlyPricingOnly(t: Tool): boolean {
  return t.pricing.starting_at_usd === null && !isQuoteOnly(t);
}

/** The seat a per-seat price (per_user / annual_per_user) is charged for:
 *  pricing.seat_unit, else 'user'. Use it wherever a per-seat price gets a unit
 *  ("/route/mo", "per driver a month"): until 2026-10-05 every renderer hard-coded
 *  "user", so GorillaDesk's per-route price read "$49/user/mo". For any other
 *  pricing_model it returns 'user' whatever seat_unit says: no renderer words a
 *  flat_plus_seat extra-seat fee from seat_unit yet, so a key on such an entry has
 *  no effect until one does. */
/** A per-seat price that covers the first seat only (pricing.seat_price_first_only). */
export function firstSeatOnly(t: Tool): boolean {
  return priceScaling(t) === 'per_user' && t.pricing.seat_price_first_only === true;
}

/** The unit after a per-seat monthly starting price: "/user/mo", "/route/mo", or "/mo
 *  for the first route" (firstSeatOnly). */
export function seatPriceSuffix(t: Tool): string {
  return firstSeatOnly(t) ? `/mo for the first ${seatUnit(t)}` : `/${seatUnit(t)}/mo`;
}

export function seatUnit(t: Tool): string {
  const m = t.pricing.pricing_model;
  return m === 'per_user' || m === 'annual_per_user' ? (t.pricing.seat_unit ?? 'user') : 'user';
}

/** A tier price for display: whole dollars as they are ("49"), anything else with two
 *  decimals ("35.10", "29.99"). Until 2026-10-05 tier tables printed OptimoRoute's
 *  $35.10 and $44.10 as "$35.1" and "$44.1". Thousands get a comma since 2026-11-14
 *  (Projul's Pro tier printed "$1199" beside "$1,599 billed monthly"). Display only:
 *  never feed the result to structured data or arithmetic. */
export function formatUsd(p: number): string {
  return Number.isInteger(p)
    ? p.toLocaleString('en-US')
    : p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** The entry price with how it scales, for prose: "$47 per user a month",
 *  "$208 a month for the company", "a free tier". Read from pricing_model, so a
 *  sentence comparing two entry prices says what each one buys. Added 2026-10-01. */
export function entryPriceLabel(t: Tool): string {
  const p = t.pricing.starting_at_usd;
  if (isQuoteOnly(t)) return 'no published price (quote only)';
  if (p === null) return 'module or per-project prices (no monthly plan)';
  if (p === 0) return 'a free tier';
  switch (t.pricing.pricing_model) {
    case 'per_user': return (firstSeatOnly(t) ? `$${p} a month for the first ${seatUnit(t)}` : `$${p} per ${seatUnit(t)} a month`) + entryTermSuffix(t);
    case 'annual_per_user': return `$${p} per ${seatUnit(t)} a month, billed annually`;
    // With the users the entry plan includes, where tier_details record them (2026-10-29).
    // A user cap replaces "for the company" ("$49 a month for 1 user, the plan's limit",
    // not "for the company, for 1 user", 2026-10-29 re-review).
    case 'flat': {
      const users = entryUsersPhrase(t);
      return (users.startsWith('for ') ? `$${p} a month ${users}` : `$${p} a month for the company${users ? `, ${users}` : ''}`) + entryTermSuffix(t);
    }
    case 'flat_plus_seat': {
      const users = entryUsersPhrase(t);
      if (!users) return (entrySeatPriceUnrecorded(t) ? `$${p} a month base` : `$${p} a month base, more as users are added`) + entryTermSuffix(t);
      // "more for extra users" only after an included count, not after a user cap, and
      // only where the entry plan records an extra-user fee (Housecall Pro's Basic does
      // not, 2026-10-29 re-review). The fee names its seat (entryExtraSeatWord).
      return `$${p} a month ${users}${users.startsWith('with ') && entryExtraUserPriced(t) ? `, more for extra ${entryExtraSeatWord(t)}` : ''}` + entryTermSuffix(t);
    }
    default: return `$${p} a month`;
  }
}

// --- Billing term of the starting price (added 2026-11-03) -------------------------
//
// 32 starting prices are the per-month figure on annual billing (Kickserv $60, $75 billed
// monthly; Fasite $165.83, $199 billed monthly), and compare pages set them against
// month-to-month prices without saying so: "ZenMaid's entry price is $146.83 a month
// lower" put ZenMaid's $19 (it publishes no annual price) against Fasite's annual
// $165.83. The term is read from the entry plan's tier_details row, so it is known only
// where tier_details or tier_billing record it (Jobber's $29 is annual-billed by its
// pricing note, but it has neither, so no term is claimed for it).

/** The billing term the starting price is charged on, with the entry plan's price a month
 *  on each term (null where none is recorded). */
export interface EntryTerms { term: BillingTerm; annual: number | null; monthly: number | null }
export function entryTerms(t: Tool): EntryTerms | null {
  const p = t.pricing.starting_at_usd;
  if (p === null || p === 0 || isQuoteOnly(t)) return null;
  if (t.pricing.pricing_model === 'annual_per_user') return { term: 'annual', annual: p, monthly: null };
  const near = (v: number | null) => typeof v === 'number' && Math.abs(v - p) < 0.5;
  if (!hasTierDetails(t)) {
    const b = t.pricing.tier_billing?.[0];
    if (!b) return null;
    if (near(b.monthly)) return { term: 'monthly', monthly: p, annual: b.annual };
    if (near(b.annual)) return { term: 'annual', annual: p, monthly: b.monthly };
    return null;
  }
  // Rows named like the entry tier; then rows named with the tool's name in front
  // (SingleOps: "SingleOps Essential (billed annually)" and "(billed monthly)"); then
  // the one row of a one-plan tool, whatever it is called (The Customer Factor).
  let rows = tierDetailsNamed(t, t.pricing.tiers[0]);
  if (!rows.length && t.pricing.tiers[0]) rows = tierDetailsNamed(t, `${t.name} ${t.pricing.tiers[0]}`);
  if (!rows.length && t.pricing.tiers.length === 1 && t.pricing.tier_details!.length === 1) rows = t.pricing.tier_details!;
  // The entry plan's price on the other term: on the matched row, else the one price
  // its rows record on that term.
  const priceOn = (key: 'price_annual_billed' | 'price_monthly_billed', row: TierDetail): number | null => {
    if (typeof row[key] === 'number') return row[key] as number;
    const vals = [...new Set(rows.map((d) => d[key]).filter((v): v is number => typeof v === 'number'))];
    return vals.length === 1 ? vals[0] : null;
  };
  // A start that equals the month-to-month price is on monthly billing, whatever the
  // annual price.
  const monthlyRow = rows.find((d) => near(d.price_monthly_billed));
  if (monthlyRow) return { term: 'monthly', monthly: p, annual: priceOn('price_annual_billed', monthlyRow) };
  const annualRow = rows.find((d) => near(d.price_annual_billed));
  if (annualRow) return { term: 'annual', annual: p, monthly: priceOn('price_monthly_billed', annualRow) };
  return null;
}

/** "Billed annually ($199 billed monthly)" for a tier price that is its plan's annual-
 *  billing price on tier_details (with the month-to-month price where one is recorded),
 *  for the tool page's pricing table: Fasite's only row read "$165.83/mo" with an empty
 *  note (2026-11-03). "" otherwise, and for annual_per_user tiers, which are priced a
 *  year. */
export function tierBillingNote(t: Tool, i: number): string {
  const price = t.pricing.tier_prices_usd?.[i];
  if (typeof price !== 'number' || price <= 0 || t.pricing.pricing_model === 'annual_per_user') return '';
  const near = (v: number | null) => typeof v === 'number' && Math.abs(v - price) < 0.5;
  const b = hasTierDetails(t) ? undefined : t.pricing.tier_billing?.[i];
  if (b) {
    if (near(b.monthly) || !near(b.annual)) return '';
    return `Billed annually${b.monthly !== null ? ` ($${formatUsdAmount(b.monthly)} billed monthly)` : ''}`;
  }
  let rows = tierDetailsNamed(t, t.pricing.tiers[i]);
  if (!rows.length && t.pricing.tiers[i]) rows = tierDetailsNamed(t, `${t.name} ${t.pricing.tiers[i]}`);
  if (!rows.length && t.pricing.tiers.length === 1 && hasTierDetails(t) && t.pricing.tier_details!.length === 1) rows = t.pricing.tier_details!;
  if (rows.some((d) => near(d.price_monthly_billed))) return '';
  const row = rows.find((d) => near(d.price_annual_billed));
  if (!row) return '';
  const monthly = typeof row.price_monthly_billed === 'number'
    ? row.price_monthly_billed
    : (() => {
        const vals = [...new Set(rows.map((d) => d.price_monthly_billed).filter((v): v is number => typeof v === 'number'))];
        return vals.length === 1 ? vals[0] : null;
      })();
  return `Billed annually${monthly !== null ? ` ($${formatUsdAmount(monthly)} billed monthly)` : ''}`;
}

/** ", billed annually ($199 billed monthly)" after an entry price charged on annual
 *  billing; "" for a month-to-month price or a term our data does not record. */
export function entryTermSuffix(t: Tool): string {
  const e = entryTerms(t);
  if (!e || e.term !== 'annual') return '';
  return `, billed annually${e.monthly !== null ? ` ($${formatUsdAmount(e.monthly)} billed monthly)` : ''}`;
}

/** What one entry price is charged for: 'company' (a flat price, or the base of a
 *  base-plus-seat plan) or the seat of a per-seat price (seatUnit: user, route, driver);
 *  null for free, quote-only and unclear prices. Moved here from the compare page
 *  2026-11-03 so the alternatives page uses the same rule. */
export function entryPriceBasis(t: Tool): string | null {
  const s = priceScaling(t);
  if (s === 'flat' || s === 'base_plus_seat') return 'company';
  if (s === 'per_user') return seatUnit(t);
  return null;
}

/** Two tools' smallest entry bills (entryMinimumBill) on one billing term, so a gap
 *  between them compares like with like. As published when both figures are on the same
 *  term, when our data records neither term, or when either is a free tier; otherwise
 *  both entry plans' prices on the first term each records (billed monthly, then billed
 *  annually), with `converted` set. null when either has no monthly price, or when no
 *  pair exists: one figure's term is not recorded, or the two plans share no term. */
export interface SameTermBills { a: number; b: number; term: BillingTerm | null; converted: boolean }
export function entryBillsOnSameTerm(a: Tool, b: Tool): SameTermBills | null {
  const aMin = entryMinimumBill(a);
  const bMin = entryMinimumBill(b);
  if (aMin === null || bMin === null) return null;
  if (aMin === 0 || bMin === 0) return { a: aMin, b: bMin, term: null, converted: false };
  const ea = entryTerms(a);
  const eb = entryTerms(b);
  if ((ea?.term ?? null) === (eb?.term ?? null)) return { a: aMin, b: bMin, term: ea?.term ?? null, converted: false };
  if (!ea || !eb) return null;
  for (const term of ['monthly', 'annual'] as const) {
    const pa = ea[term];
    const pb = eb[term];
    if (pa !== null && pb !== null) {
      return { a: roundCents(pa * entrySeatMinimum(a)), b: roundCents(pb * entrySeatMinimum(b)), term, converted: true };
    }
  }
  return null;
}

/** The tool with the lower smallest entry bill: compared on one billing term where the
 *  data allows (entryBillsOnSameTerm). Otherwise one tool is lower only when every price
 *  its entry plan records (on either term) is below every price the other's records; a
 *  figure with no recorded term counts as its own only price, since starting_at_usd is
 *  the lowest monthly figure a vendor publishes. null on a tie, on overlapping figures,
 *  or when either has no monthly price. (2026-11-03 re-review: with no shared term the
 *  published figures were compared, so Fasite's annual $165.83 read as lower than
 *  Buildxact's $169, though Fasite's monthly price is $199.) */
export function lowerEntryTool(a: Tool, b: Tool): Tool | null {
  const s = entryBillsOnSameTerm(a, b);
  if (s) return s.a === s.b ? null : s.a < s.b ? a : b;
  const range = (t: Tool): [number, number] | null => {
    const bill = entryMinimumBill(t);
    if (bill === null) return null;
    const e = entryTerms(t);
    const bills = (e ? [e.annual, e.monthly] : [t.pricing.starting_at_usd])
      .filter((v): v is number => typeof v === 'number')
      .map((v) => roundCents(v * entrySeatMinimum(t)));
    return bills.length ? [Math.min(...bills), Math.max(...bills)] : [bill, bill];
  };
  const ra = range(a);
  const rb = range(b);
  if (!ra || !rb) return null;
  if (ra[1] < rb[0]) return a;
  if (rb[1] < ra[0]) return b;
  return null;
}

// --- Feature labels (added 2026-11-03) ----------------------------------------------
//
// key_features are each entry's own labels, not a controlled vocabulary, so one feature
// carries several names. Compare and alternatives pages list the features one entry
// records and the other does not by these keys, so Jobber's "quotes" and Fasite's
// "estimates_quotes" no longer show as two features each listed for one tool only. Only
// labels for the same feature are grouped: "estimating" (cost or takeoff estimating) is
// not a customer quote and stays apart.
const FEATURE_SYNONYMS: Record<string, string> = {
  quotes: 'estimates_quotes',
  quoting: 'estimates_quotes',
  estimates: 'estimates_quotes',
  mobile_quoting: 'estimates_quotes',
  e_signature: 'esignature',
  digital_signatures: 'esignature',
  payments: 'payment_processing',
  card_payments: 'payment_processing',
  credit_card_payments: 'payment_processing',
  credit_card_processing: 'payment_processing',
  stripe_payments: 'payment_processing',
  client_portal: 'customer_portal',
  reports: 'reporting',
  recurring_jobs: 'recurring_scheduling',
  recurring_services: 'recurring_scheduling',
  offline_access: 'offline_mode',
  quickbooks_sync: 'quickbooks_integration',
  quickbooks_native_sync: 'quickbooks_integration',
  quickbooks_sync_realtime: 'quickbooks_integration',
  quickbooks_sync_two_way: 'quickbooks_integration',
  appointment_reminders: 'automated_reminders',
  multi_language: 'multilingual',
  material_takeoffs: 'takeoffs',
  work_order_management: 'work_orders',
  digital_checklists: 'checklists',
  online_invoicing: 'invoicing',
  proposal_builder: 'proposals',
  crew_time_tracking: 'time_tracking',
  booking_page: 'online_booking',
};
export function featureKey(f: string): string {
  return FEATURE_SYNONYMS[f] ?? f;
}

// An integration that is the feature: a card-payment processor takes payments (Jobber
// lists Stripe and no "payment_processing" feature), and a QuickBooks integration is the
// quickbooks_integration feature.
const PAYMENT_INTEGRATIONS: ReadonlySet<string> = new Set(['stripe', 'square', 'paypal', 'authorize_net', 'remedy_payments', 'xplor_pay', 'global_payments', 'paysimple', 'worldpay', 'tiger_payment_solutions']);

/** The features an entry records, as feature keys, counting the integrations above. */
export function featureKeys(t: Tool): Set<string> {
  const keys = new Set(t.key_features.map(featureKey));
  if (t.integrations.some((i) => PAYMENT_INTEGRATIONS.has(i))) keys.add('payment_processing');
  if (t.integrations.some((i) => i.startsWith('quickbooks') && i !== 'quickbooks_time' && i !== 'quickbooks_payroll')) keys.add('quickbooks_integration');
  return keys;
}

/** t's key features that `other` does not record under any label, one label per feature,
 *  in t's order. */
export function featuresListedOnlyBy(t: Tool, other: Tool): string[] {
  const otherKeys = featureKeys(other);
  const seen = new Set<string>();
  return t.key_features.filter((f) => {
    const k = featureKey(f);
    if (otherKeys.has(k) || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** t's key features that `other` also records, under any label (t's label kept), one
 *  label per feature. */
export function featuresListedByBoth(t: Tool, other: Tool): string[] {
  const otherKeys = featureKeys(other);
  const seen = new Set<string>();
  return t.key_features.filter((f) => {
    const k = featureKey(f);
    if (!otherKeys.has(k) || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** The fewest seats the entry price is charged for: pricing.seat_minimum, else the
 *  included_users of the entry plan (the tier_details row named like tiers[0]) when that
 *  plan is priced per seat (GoCanvas 3, Praxedo 5), else 1. Always 1 for a price that is
 *  not per seat. Added 2026-10-08 (final review). */
export function entrySeatMinimum(t: Tool): number {
  if (priceScaling(t) !== 'per_user') return 1;
  const m = t.pricing.seat_minimum;
  if (typeof m === 'number' && Number.isInteger(m) && m > 1) return m;
  if (hasTierDetails(t)) {
    const entry = t.pricing.tier_details!.find((d) => d.name === t.pricing.tiers[0]);
    const perSeat = entry?.price_basis === 'per_user' || entry?.price_basis === 'per_technician';
    if (entry && perSeat && typeof entry.included_users === 'number' && entry.included_users > 1) return entry.included_users;
  }
  return 1;
}

/** The smallest monthly bill at the entry price: a per-seat price times
 *  entrySeatMinimum(), any other price as it is; null when there is no monthly price.
 *  Compare pages rank entry prices by this since 2026-10-08 (final review): they ranked
 *  the raw per-seat price, so Smart Service ($129.99 per user, 3-user minimum, so at
 *  least $389.97) read as cheaper than Service Fusion's $208 for the company. */
export function entryMinimumBill(t: Tool): number | null {
  const p = t.pricing.starting_at_usd;
  if (p === null || isQuoteOnly(t)) return null;
  return Math.round(p * entrySeatMinimum(t) * 100) / 100;
}

/** "3-user minimum" for prose beside an entry price, or '' when there is none. */
export function seatMinimumPhrase(t: Tool): string {
  const n = entrySeatMinimum(t);
  return n > 1 ? `${n}-${seatUnit(t)} minimum` : '';
}

/** "publishes its prices", or "publishes a starting rate" for a tool whose page gives
 *  only a starting rate and says the full price needs a quote (starting_rate_only). */
export function pricePublicationPhrase(t: Tool): string {
  return t.pricing.starting_rate_only ? 'publishes a starting rate' : 'publishes its prices';
}

/** A tool has a free tier when its starting price is $0, whatever its paid tiers cost. */
export function hasFreeTier(t: Tool): boolean {
  return t.pricing.starting_at_usd === 0;
}

/** Number of quote-only tools in a list (default: the whole directory). */
export function quoteOnlyCount(list: Tool[] = tools): number {
  return list.filter(isQuoteOnly).length;
}

/** Share of field-service tools that publish no price at all (quote-only).
 *  Counted with isQuoteOnly since 2026-10-01; it used starting_at_usd === null,
 *  which also counted the two tools that publish module or per-project prices. */
export function quoteOnlyPct(): number {
  return Math.round((quoteOnlyCount() / tools.length) * 100);
}

/** Share of field-service tools integrating with QuickBooks. */
export function quickbooksPct(): number {
  const n = tools.filter((t) => t.integrations.some((i) => /quickbooks/i.test(i))).length;
  return Math.round((n / tools.length) * 100);
}

// --- Pricing models ---------------------------------------------------------
//
// Added 2026-09-09. `starting_at_usd` had no companion field saying WHAT it
// measures, so every median computed over it silently averaged per-seat rates
// against flat platform fees. A hand read of all 69 paid entries (two
// independent classifications per entry, third read on every disagreement)
// found the split is 16 per-user against 46 flat, i.e. the label "per user per
// month" described 23% of the set it was attached to.
//
// Never take a median across models again. Ask for the one you mean.

/** Tools whose starting price is genuinely a per-seat monthly rate. */
export function perUserTools(list: Tool[] = tools): Tool[] {
  return list.filter((t) => t.pricing.pricing_model === 'per_user');
}

/** Tools whose starting price is a flat monthly platform fee (with or without included seats). */
export function flatFeeTools(list: Tool[] = tools): Tool[] {
  return list.filter(
    (t) => t.pricing.pricing_model === 'flat' || t.pricing.pricing_model === 'flat_plus_seat'
  );
}

/** Median of the genuinely per-user starting prices. Safe to label "per user per month". */
export function perUserMedian(): number {
  return medianUsd(perUserTools().map((t) => t.pricing.starting_at_usd!).filter((v) => v > 0));
}

/** Median of the flat monthly platform fees. Safe to label "per month". */
export function flatFeeMedian(): number {
  return medianUsd(flatFeeTools().map((t) => t.pricing.starting_at_usd!).filter((v) => v > 0));
}

/**
 * How a tool's published entry price scales with team size, read from
 * pricing_model. Use this instead of matching pricing_note text: until
 * 2026-09-10 several pages guessed from phrases like "unlimited users" or
 * "per month" and labelled per-user tools as flat per-company pricing.
 */
export type PriceScaling = 'per_user' | 'flat' | 'base_plus_seat' | 'free' | 'quote' | 'unclear';
export function priceScaling(t: Tool): PriceScaling {
  const p = t.pricing;
  if (p.starting_at_usd === null) return 'quote';
  if (p.starting_at_usd === 0) return 'free';
  if (p.pricing_model === 'per_user' || p.pricing_model === 'annual_per_user') return 'per_user';
  if (p.pricing_model === 'flat') return 'flat';
  if (p.pricing_model === 'flat_plus_seat') return 'base_plus_seat';
  return 'unclear';
}

/** Counts by pricing model, for prose that needs to say how big each group is. */
export function pricingModelCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of tools) {
    const m: string = t.pricing.pricing_model ?? 'unclear';
    out[m] = (out[m] ?? 0) + 1;
  }
  return out;
}

// --- Cost by crew size (added 2026-10-08) ------------------------------------
//
// The /pricing/[vertical]/ scenario table used to multiply only per-user starting
// prices; flat and base-plus-seat plans showed their entry price in every column
// (Joist read $8.34 at 25 techs) and free plans showed "From $0". These helpers
// price a crew only from pricing.tier_details, the per-plan facts read from the
// vendor's own pricing page. They never estimate: when a figure the sum needs is
// not recorded, the answer is null.

export type BillingTerm = 'annual' | 'monthly';

/** TierDetail keys in export order (CSV tier_details_* columns, JSON tier_details). */
export const TIER_DETAIL_KEYS = [
  'name',
  'price_annual_billed',
  'price_monthly_billed',
  'price_basis',
  'included_users',
  'extra_user_price',
  'extra_user_unit',
  'max_users',
  'usage_limit',
  'field_user_rule',
  'unclear',
] as const satisfies readonly (keyof TierDetail)[];

/** Why a crew cost is null:
 *  'no_depth': the tool carries no tier_details (none recorded, or held: depth_hold);
 *  'field_users': the page prices users by role (field_user_rule), and the figures here
 *    count every tech as a full user;
 *  'unclear': a plan that allows the crew, and could cost less than any priced plan,
 *    cannot be priced because the page leaves something unclear (see `unclear`);
 *  'not_published': the page gives no price for that many users. */
export type CrewCostReason = 'no_depth' | 'field_users' | 'unclear' | 'not_published';

export interface CrewCost {
  /** USD a month, exact cents; null when the recorded data cannot price this crew. */
  cost: number | null;
  /** The plan that gives `cost` (the cheapest one that allows the crew), or for reason
   *  'unclear' the plan the page leaves unclear. */
  tier: TierDetail | null;
  /** The price used. An 'annual' request falls back to the month-to-month price for a
   *  plan with no annual-billing price ("billed annually where offered"). */
  billed: BillingTerm | null;
  reason: CrewCostReason | null;
  /** For reason 'unclear': what the page leaves unclear. */
  unclear: TierUnclear | null;
}

const ACCOUNT_BASIS = 'per_account';
const SEAT_BASES: ReadonlySet<string> = new Set(['per_user', 'per_technician']);
const KNOWN_BASES: ReadonlySet<string> = new Set(['per_account', 'per_user', 'per_technician', 'not_published', 'not published']);
const KNOWN_UNCLEAR: ReadonlySet<string> = new Set(['billing_term', 'extra_user_period', 'user_count']);
const NON_MONTHLY_UNIT = /\b(year|yr|annual|annually|week|day|quarter)\b/i;
const roundCents = (n: number) => Math.round(n * 100) / 100;

const isHeld = (t: Tool) => typeof t.pricing.depth_hold === 'string' && t.pricing.depth_hold.trim() !== '';

/** A tool carries per-plan billing facts that are shown (not held by depth_hold). */
export function hasTierDetails(t: Tool): boolean {
  return Array.isArray(t.pricing.tier_details) && t.pricing.tier_details.length > 0 && !isHeld(t);
}

/** A tool records what its quote depends on, and it is shown (not held by depth_hold). */
export function hasQuoteBasis(t: Tool): boolean {
  return typeof t.pricing.quote_basis === 'string' && t.pricing.quote_basis.trim() !== '' && !isHeld(t);
}

function tierPriceFor(d: TierDetail, term: BillingTerm): { price: number; billed: BillingTerm } | null {
  const annual = typeof d.price_annual_billed === 'number' ? d.price_annual_billed : null;
  const monthly = typeof d.price_monthly_billed === 'number' ? d.price_monthly_billed : null;
  if (term === 'monthly') return monthly !== null ? { price: monthly, billed: 'monthly' } : null;
  if (annual !== null) return { price: annual, billed: 'annual' };
  return monthly !== null ? { price: monthly, billed: 'monthly' } : null;
}

/** One plan at one crew size: its cost, or why it has none. `blocked` is set when the
 *  plan allows the crew but the page leaves unclear what it costs; `floor` is then the
 *  least it can cost (its recorded price on that term, or 0 when none is recorded). */
interface TierEval { cost: number | null; blocked: TierUnclear | null; floor: number }

function evalTier(d: TierDetail, crew: number, term: BillingTerm): TierEval {
  const none: TierEval = { cost: null, blocked: null, floor: 0 };
  if (!Number.isInteger(crew) || crew < 1) return none;
  if (typeof d.max_users === 'number' && crew > d.max_users) return none;
  const unclear = d.unclear ?? null;
  const p = tierPriceFor(d, term);
  const floor = p ? p.price : 0;
  if (unclear === 'billing_term') return { cost: null, blocked: unclear, floor };
  if (!p) return none;
  const included = typeof d.included_users === 'number' ? d.included_users : null;
  const basis: string = d.price_basis ?? '';
  if (SEAT_BASES.has(basis)) {
    // Price per user, charged for at least the stated minimum (included_users).
    return { cost: roundCents(p.price * Math.max(crew, included ?? 0)), blocked: null, floor };
  }
  if (basis === ACCOUNT_BASIS) {
    const extra = typeof d.extra_user_price === 'number' ? d.extra_user_price : null;
    if (included === null) {
      if (unclear) return { cost: null, blocked: unclear, floor };
      // No included-user count: with an extra-user fee we cannot tell where it starts;
      // without one, the account price is the price for any crew the cap allows.
      return extra === null ? { cost: roundCents(p.price), blocked: null, floor } : none;
    }
    if (crew <= included) return { cost: roundCents(p.price), blocked: null, floor };
    if (unclear) return { cost: null, blocked: unclear, floor };
    if (extra === null || NON_MONTHLY_UNIT.test(d.extra_user_unit ?? '')) return none;
    return { cost: roundCents(p.price + (crew - included) * extra), blocked: null, floor };
  }
  // 'not_published' or no basis: the price cannot be read per user or per account (the
  // page does not say what it is charged for, gives an account price with no user rule,
  // or charges per route, location, application or as an add-on).
  return none;
}

/** One plan's monthly cost for `crew` users, or null when its recorded facts do not
 *  cover that crew. */
export function tierCostAtCrewSize(d: TierDetail, crew: number, term: BillingTerm = 'annual'): number | null {
  return evalTier(d, crew, term).cost;
}

/** The tool prices or limits users by role on at least one plan (field_user_rule). */
export function hasFieldUserRule(t: Tool): boolean {
  return (t.pricing.tier_details ?? []).some((d) => typeof d.field_user_rule === 'string' && d.field_user_rule.trim() !== '');
}

/** The cheapest plan that allows `crew` users, with its monthly cost. Ties keep the
 *  plan listed first. No figure is given when a plan the page leaves unclear allows
 *  the crew and could cost less than the cheapest priced plan, because "cheapest plan"
 *  would then be unproven. */
export function crewCost(t: Tool, crew: number, term: BillingTerm = 'annual'): CrewCost {
  const empty = (reason: CrewCostReason): CrewCost => ({ cost: null, tier: null, billed: null, reason, unclear: null });
  if (!hasTierDetails(t)) return empty('no_depth');
  if (hasFieldUserRule(t)) return empty('field_users');
  let best: CrewCost | null = null;
  const blockers: { d: TierDetail; e: TierEval }[] = [];
  for (const d of t.pricing.tier_details!) {
    const e = evalTier(d, crew, term);
    if (e.cost !== null) {
      if (!best || e.cost < (best.cost as number)) {
        best = { cost: e.cost, tier: d, billed: tierPriceFor(d, term)!.billed, reason: null, unclear: null };
      }
    } else if (e.blocked) {
      blockers.push({ d, e });
    }
  }
  const blocker = blockers.find((b) => best === null || b.e.floor < (best.cost as number));
  if (blocker) return { cost: null, tier: blocker.d, billed: null, reason: 'unclear', unclear: blocker.e.blocked };
  return best ?? empty('not_published');
}

/** Cell text for a crew cost, shared by the scenario table and the tool-page block:
 *  the figure and its plan (with the plan's usage cap, where one is recorded), or the
 *  reason there is no figure. */
export function crewCellText(c: CrewCost, opts: { markMonthly: boolean }): { text: string; sub: string } {
  if (c.cost !== null && c.tier) {
    // A row named only by a bracketed placeholder ("(single plan, unnamed on page)")
    // reads as "single plan" (2026-10-29 re-check, The Customer Factor).
    const parts = [/^\(.*\)$/.test(c.tier.name.trim()) ? 'single plan' : c.tier.name];
    if (opts.markMonthly && c.billed === 'monthly') parts.push('billed monthly');
    if (c.tier.usage_limit) parts.push(c.tier.usage_limit);
    return { text: `$${formatUsdAmount(c.cost)}/mo`, sub: parts.join(', ') };
  }
  switch (c.reason) {
    case 'no_depth': return { text: 'Not recorded', sub: '' };
    case 'field_users': return { text: 'See pricing note', sub: 'Users priced by role' };
    case 'unclear': {
      const plan = c.tier?.name ?? '';
      if (c.unclear === 'billing_term') return { text: 'Billing frequency not stated', sub: plan };
      if (c.unclear === 'extra_user_period') return { text: 'Extra-user fee period not stated', sub: plan };
      return { text: "Plan's user count unclear", sub: plan };
    }
    default: return { text: 'Not published', sub: '' };
  }
}

/** One sentence per cell label, for the footnotes under crew figures. Keys are the
 *  label texts crewCellText returns for a null cost. */
export const CREW_LABEL_NOTES: Record<string, string> = {
  'Not published': `"Not published" means the vendor's pricing page, on the date it was read, gives no price for that many users: no plan with a published price allows them, the fee for extra users is not published, the page does not state how many users a price includes, it gives only a starting price, it does not say whether the price is per user or per account, or it prices by route, location or application rather than by user.`,
  'Billing frequency not stated': `"Billing frequency not stated" means the page shows a price for a plan that allows that many users but does not say whether it is billed monthly or annually, so it is not used here; the price is in the pricing note.`,
  'Extra-user fee period not stated': `"Extra-user fee period not stated" means a plan that could cost less charges a fee for each extra user without saying whether the fee is per month or per year, so that crew size is not priced.`,
  "Plan's user count unclear": `"Plan's user count unclear" means the page gives a plan's user count two ways, as a count that does not read as one number, or not at all (a free plan with no stated user limit, for example), and that plan could cost less, so that crew size is not priced.`,
  'See pricing note': `"See pricing note" means the vendor prices or limits users by role (office users and crew members, for example), while these figures count every tech as a full user, so no figure is given.`,
  'Not recorded': `"Not recorded" means this site does not list that tool's plan prices and user rules, so no figure is shown; see its pricing note.`,
};

/** Monthly cost for a crew of `crew` users from pricing.tier_details: the cheapest plan
 *  that allows the crew (max_users respected). per_account: price plus
 *  max(0, crew - included_users) x extra_user_price. per_user / per_technician:
 *  price x max(crew, included_users). 'annual' uses the annual-billing price where the
 *  plan has one. Returns null when the data needed is missing (not published). */
export function costAtCrewSize(t: Tool, crew: number, term: BillingTerm = 'annual'): number | null {
  return crewCost(t, crew, term).cost;
}

/** A crew cost for display: "1,234" or "1,234.50". */
export function formatUsdAmount(n: number): string {
  return Number.isInteger(n)
    ? n.toLocaleString('en-US')
    : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** A source link's visible text: host and path, without www. or a trailing slash. */
export function sourceLabel(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '');
  } catch {
    return url;
  }
}

// Fails the build on depth data that would render without its source, or that the
// helpers above would silently misread (an unknown basis would read as "not
// published"). Runs at module load, after every declaration above.
function validateDepthFields(list: Tool[]): void {
  const problems: string[] = [];
  const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const isUrl = (v: unknown) => typeof v === 'string' && /^https?:\/\//.test(v);
  const numOrNull = (v: unknown) => v === null || v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= 0);
  const intOrNull = (v: unknown, min: number) => v === null || v === undefined || (Number.isInteger(v) && (v as number) >= min);
  for (const t of list) {
    const p = t.pricing;
    const td: unknown = p.tier_details;
    if (td !== undefined && td !== null) {
      if (!Array.isArray(td)) {
        problems.push(`${t.slug}: tier_details is not an array`);
      } else if (td.length > 0) {
        if (!isUrl(p.depth_source_url)) problems.push(`${t.slug}: tier_details without an http(s) depth_source_url`);
        if (!isDate(p.depth_read_date)) problems.push(`${t.slug}: tier_details without a YYYY-MM-DD depth_read_date`);
        (td as TierDetail[]).forEach((d, i) => {
          const at = `${t.slug}: tier_details[${i}]`;
          if (!d || typeof d !== 'object') { problems.push(`${at} is not an object`); return; }
          if (typeof d.name !== 'string' || !d.name.trim()) problems.push(`${at}.name is empty`);
          // '|' separates plans in the CSV tier_details_* columns.
          if (String(d.name ?? '').includes('|') || String(d.extra_user_unit ?? '').includes('|')) problems.push(`${at} has a '|' in name or extra_user_unit`);
          if (!numOrNull(d.price_annual_billed)) problems.push(`${at}.price_annual_billed is not a number or null`);
          if (!numOrNull(d.price_monthly_billed)) problems.push(`${at}.price_monthly_billed is not a number or null`);
          if (!numOrNull(d.extra_user_price)) problems.push(`${at}.extra_user_price is not a number or null`);
          if (!intOrNull(d.included_users, 0)) problems.push(`${at}.included_users is not a whole number or null (null = none stated)`);
          if (!intOrNull(d.max_users, 1)) problems.push(`${at}.max_users is not a whole number or null (null = no published cap)`);
          if (d.price_basis !== null && d.price_basis !== undefined && !KNOWN_BASES.has(d.price_basis)) {
            problems.push(`${at}.price_basis '${d.price_basis}' is not per_account, per_user, per_technician, not_published or null`);
          }
          if (d.extra_user_unit !== null && d.extra_user_unit !== undefined && typeof d.extra_user_unit !== 'string') {
            problems.push(`${at}.extra_user_unit is not a string or null`);
          }
          // 2026-10-08 review fields: usage cap, user roles, what the page leaves unclear.
          for (const k of ['usage_limit', 'field_user_rule'] as const) {
            const v = d[k];
            if (v !== null && v !== undefined && (typeof v !== 'string' || !v.trim() || v.includes('|'))) {
              problems.push(`${at}.${k} is not a non-empty string without '|', or null`);
            }
          }
          if (d.unclear !== null && d.unclear !== undefined) {
            if (!KNOWN_UNCLEAR.has(d.unclear)) problems.push(`${at}.unclear '${d.unclear}' is not billing_term, extra_user_period, user_count or null`);
            if (d.unclear === 'billing_term' && (typeof d.price_annual_billed === 'number' || typeof d.price_monthly_billed === 'number')) {
              problems.push(`${at}: unclear billing_term with a recorded price`);
            }
            if (d.unclear === 'extra_user_period' && typeof d.extra_user_price !== 'number') {
              problems.push(`${at}: unclear extra_user_period without an extra_user_price`);
            }
            if (d.unclear === 'user_count' && d.price_basis !== 'per_account') {
              problems.push(`${at}: unclear user_count on a plan that is not per_account`);
            }
          }
        });
      }
    }
    const tb: unknown = p.tier_billing;
    if (tb !== undefined && tb !== null) {
      if (!Array.isArray(tb) || tb.length !== p.tiers.length) problems.push(`${t.slug}: tier_billing does not have one row per tier`);
      else if (tb.some((b) => !b || !numOrNull(b.annual) || !numOrNull(b.monthly))) problems.push(`${t.slug}: tier_billing has a price that is not a number or null`);
    }
    // 2026-10-08 final review: a seat minimum outside tier_details, and the starting-rate flag.
    if (p.seat_minimum !== null && p.seat_minimum !== undefined) {
      if (!Number.isInteger(p.seat_minimum) || p.seat_minimum < 2) problems.push(`${t.slug}: seat_minimum is not a whole number of 2 or more, or null`);
      if (p.pricing_model !== 'per_user' && p.pricing_model !== 'annual_per_user') problems.push(`${t.slug}: seat_minimum on a pricing_model that is not per_user or annual_per_user`);
    }
    if (p.starting_rate_only !== null && p.starting_rate_only !== undefined && typeof p.starting_rate_only !== 'boolean') {
      problems.push(`${t.slug}: starting_rate_only is not true, false or null`);
    }
    if (p.depth_hold !== null && p.depth_hold !== undefined && (typeof p.depth_hold !== 'string' || !p.depth_hold.trim())) {
      problems.push(`${t.slug}: depth_hold is not a non-empty string or null`);
    }
    // Held quote bases are checked too (hasQuoteBasis is false while depth_hold is set).
    if (typeof p.quote_basis === 'string' && p.quote_basis.trim() !== '') {
      if (!isUrl(p.quote_basis_source_url)) problems.push(`${t.slug}: quote_basis without an http(s) quote_basis_source_url`);
      if (!isDate(p.quote_basis_read_date)) problems.push(`${t.slug}: quote_basis without a YYYY-MM-DD quote_basis_read_date`);
    }
  }
  if (problems.length) {
    throw new Error(`tools.json pricing depth fields are invalid:\n- ${problems.join('\n- ')}`);
  }
}
validateDepthFields(tools);
