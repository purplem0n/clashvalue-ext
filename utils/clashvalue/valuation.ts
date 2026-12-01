import {
  GEM_PRICES,
  MISC_ITEM_KEY_ORDER,
  NOT_IN_TRADER_KEYS,
  SETTINGS_ITEM_SECTIONS,
  type ItemKey,
} from "./constants";
import {
  conversionEnabled,
  convertAmount,
  getEffectiveStoreCode,
  getEffectiveTargetCode,
  isRatesFetchInFlight,
} from "./currency";
import { escapeHtml, gemIconHtml } from "./dom";
import { isGemPackTitle } from "./parser";
import { isItemValueEnabled, resolveItemKey } from "./settings-store";
import type {
  BadgeDetail,
  BadgeTier,
  Baseline,
  BaselineDisplayRate,
  GemPriceEntry,
  ItemValuationLine,
  Offer,
  OfferValuation,
  SettingsItemGroup,
  SettingsSectionId,
} from "./types";

export function lookupGemPrice(itemName: string): GemPriceEntry | null {
  const k = resolveItemKey(itemName);
  return k ? GEM_PRICES[k] : null;
}

export function gemValueForItem(name: string, qty: number | null): number | null {
  const row = lookupGemPrice(name);
  if (!row || !qty || !row.quantity) return null;
  if (!isItemValueEnabled(name)) return 0;
  return (qty / row.quantity) * row.gem_price;
}

export function hasKnownTraderItem(offer: Offer): boolean {
  return offer.items.some((it) => lookupGemPrice(it.name) != null);
}

export function totalGemValue(offer: Offer): OfferValuation {
  if (!offer.items.length) {
    return { gems: null, partial: false, unknown: [], lines: [] };
  }
  let total = 0;
  const unknown: string[] = [];
  const lines: ItemValuationLine[] = [];
  for (const it of offer.items) {
    const row = lookupGemPrice(it.name);
    const excluded = row != null && !isItemValueEnabled(it.name);
    const v = gemValueForItem(it.name, it.qty);
    lines.push({ name: it.name, qty: it.qty, gems: v, trader: row, excluded });
    if (v == null) unknown.push(it.name);
    else total += v;
  }
  if (unknown.length && total === 0) {
    return { gems: null, partial: false, unknown, lines };
  }
  return { gems: total, partial: unknown.length > 0, unknown, lines };
}

export function findBaseline(offers: readonly Offer[]): Baseline | null {
  const packs = offers.filter(
    (o): o is Offer & { gemGems: number; price: number } =>
      isGemPackTitle(o.title) && Boolean(o.gemGems) && Boolean(o.price)
  );
  if (!packs.length) return null;
  packs.sort((a, b) => b.gemGems - a.gemGems);
  const top = packs[0];
  if (!top) return null;
  return {
    title: top.title,
    gems: top.gemGems,
    price: top.price,
    currency: top.currency,
    rate: top.gemGems / top.price,
  };
}

export function baselineRateForDisplay(baseline: Baseline): BaselineDisplayRate {
  const storeCode = getEffectiveStoreCode();
  const targetCode = getEffectiveTargetCode();
  if (conversionEnabled()) {
    const convertedPrice = convertAmount(baseline.price, storeCode, targetCode);
    if (convertedPrice != null && convertedPrice > 0) {
      return { rate: baseline.gems / convertedPrice, unit: targetCode };
    }
    if (isRatesFetchInFlight(storeCode)) {
      return { rate: null, unit: targetCode };
    }
  }
  return {
    rate: baseline.rate,
    unit: baseline.currency || storeCode || "unit",
  };
}

export function tierForPct(pct: number): BadgeTier {
  if (pct >= 130) return "great";
  if (pct >= 101) return "fair";
  if (pct < 100) return "poor";
  return "fair";
}

export function formatPct(pct: number): string {
  return `${pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%`;
}

export function formatGemsShort(n: number): string {
  const v = Math.round(n);
  if (v >= 10000) return `${Math.round(v / 1000)}k`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return v.toLocaleString();
}

export function formatOfferQty(qty: number | null): string {
  if (qty == null) return "—";
  if (qty >= 1_000_000) {
    const m = qty / 1_000_000;
    return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, "")}M`;
  }
  return qty.toLocaleString();
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, "")}mil`;
  }
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(n);
}

export function formatTraderRateHtml(
  row: GemPriceEntry | null | undefined,
  itemKey: string | null
): string {
  if (!row) return "";
  const rate = `${escapeHtml(formatCompactCount(row.gem_price))} ${gemIconHtml(
    12
  )} / ${escapeHtml(formatCompactCount(row.quantity))}`;
  if (itemKey && NOT_IN_TRADER_KEYS.has(itemKey)) return rate;
  return `${rate} in Trader`;
}

export function buildBadgeDetail(
  offer: Offer,
  baseline: Baseline | null,
  val: OfferValuation & { gems: number },
  pct: number | null,
  tier: BadgeTier
): BadgeDetail {
  return {
    offerTitle: offer.title,
    price: offer.price,
    currency: offer.currency,
    isFree: !!(offer.isFree || offer.price === 0),
    baseline: baseline
      ? {
          title: baseline.title,
          gems: baseline.gems,
          price: baseline.price,
          currency: baseline.currency,
          rate: baseline.rate,
        }
      : null,
    lines: val.lines,
    unknown: val.unknown,
    partial: val.partial,
    totalGems: val.gems,
    pct,
    tier,
  };
}

function settingsItemCategory(key: ItemKey): SettingsSectionId {
  if (key.startsWith("Book of ")) return "books";
  if (key.endsWith(" Potion")) return "potions";
  if (key.endsWith(" Ore")) return "ores";
  if (
    key === "Gold" ||
    key === "Elixir" ||
    key === "Dark Elixir" ||
    key === "Builder Gold" ||
    key === "Builder Elixir"
  ) {
    return "resources";
  }
  if (key.startsWith("Rune of ")) return "runes";
  return "misc";
}

function buildSettingsItemGroups(): readonly SettingsItemGroup[] {
  const buckets: Record<SettingsSectionId, ItemKey[]> = {
    books: [],
    potions: [],
    ores: [],
    resources: [],
    runes: [],
    misc: [],
  };
  for (const key of Object.keys(GEM_PRICES) as ItemKey[]) {
    buckets[settingsItemCategory(key)].push(key);
  }
  for (const section of SETTINGS_ITEM_SECTIONS) {
    const list = buckets[section.id];
    if (section.id === "misc") {
      list.sort((a, b) => {
        const ia = MISC_ITEM_KEY_ORDER.indexOf(a);
        const ib = MISC_ITEM_KEY_ORDER.indexOf(b);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return a.localeCompare(b);
      });
    } else {
      list.sort((a, b) => a.localeCompare(b));
    }
  }
  return SETTINGS_ITEM_SECTIONS.map((s) => ({
    label: s.label,
    keys: buckets[s.id],
  })).filter((g) => g.keys.length > 0);
}

/** Static grouped item keys — computed once since GEM_PRICES is immutable */
export const SETTINGS_ITEM_GROUPS: readonly SettingsItemGroup[] =
  buildSettingsItemGroups();
