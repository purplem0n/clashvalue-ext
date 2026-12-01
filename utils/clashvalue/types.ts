export interface GemPriceEntry {
  readonly quantity: number;
  readonly gem_price: number;
}

export type BadgeTier = "great" | "good" | "fair" | "poor";

export interface CurrencySettings {
  storeCode: string | null;
  targetCode: string | null;
  conversionSuppressed: boolean;
}

export interface CurrencySymbolEntry {
  ambiguous: boolean;
  codes: string[];
}

export interface CurrencySymbolsMeta {
  symbols: Record<string, CurrencySymbolEntry>;
}

export interface CurrencyCatalogRow {
  name?: string;
  symbol?: string;
  symbolNative?: string;
}

export interface RatesCache {
  base: string | null;
  rates: Record<string, number> | null;
  fetchedAt: number;
}

export interface ParsedPrice {
  amount: number;
  currency: string;
}

export interface ResolvedCheckoutPrice {
  amount: number | null;
  currency: string;
}

export interface OfferItem {
  name: string;
  qty: number | null;
}

export interface Offer {
  title: string;
  price: number | null;
  currency: string;
  items: OfferItem[];
  gemGems: number | null;
  el: HTMLElement;
  isFree?: boolean;
}

export interface Baseline {
  title: string;
  gems: number;
  price: number;
  currency: string;
  rate: number;
}

export interface BaselineDisplayRate {
  rate: number | null;
  unit: string;
}

export interface ItemValuationLine {
  name: string;
  qty: number | null;
  gems: number | null;
  trader: GemPriceEntry | null;
  excluded: boolean;
}

export interface OfferValuation {
  gems: number | null;
  partial: boolean;
  unknown: string[];
  lines: ItemValuationLine[];
}

export interface BadgeDetail {
  offerTitle: string;
  price: number | null;
  currency: string;
  isFree: boolean;
  baseline: Baseline | null;
  lines: ItemValuationLine[];
  unknown: string[];
  partial: boolean;
  totalGems: number;
  pct: number | null;
  tier: BadgeTier;
}

export type SettingsSectionId =
  | "books"
  | "potions"
  | "ores"
  | "resources"
  | "runes"
  | "misc";

export interface SettingsSectionDef {
  readonly label: string;
  readonly id: SettingsSectionId;
}

export interface SettingsItemGroup {
  readonly label: string;
  readonly keys: readonly string[];
}

export interface CurrencyOption {
  readonly code: string;
  readonly name: string;
}
