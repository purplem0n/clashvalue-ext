import type { GemPriceEntry, SettingsSectionDef } from "./types";

/** Keep in sync with clash-prices.json (gem bundles) — trader bundle size + total gem cost */
export const GEM_PRICES = {
  "Starry Ore": { quantity: 15, gem_price: 150 },
  "Glowy Ore": { quantity: 60, gem_price: 90 },
  "Shiny Ore": { quantity: 300, gem_price: 75 },
  "Book of Heroes": { quantity: 1, gem_price: 500 },
  "Book of Building": { quantity: 1, gem_price: 925 },
  "Book of Fighting": { quantity: 1, gem_price: 925 },
  "Book of Spells": { quantity: 1, gem_price: 925 },
  "Book of Everything": { quantity: 1, gem_price: 925 },
  "Builder Potion": { quantity: 1, gem_price: 285 },
  "Research Potion": { quantity: 1, gem_price: 120 },
  "Resource Potion": { quantity: 1, gem_price: 60 },
  "Power Potion": { quantity: 1, gem_price: 150 },
  "Hero Potion": { quantity: 1, gem_price: 150 },
  "Pet Potion": { quantity: 1, gem_price: 120 },
  "Clock Tower Potion": { quantity: 1, gem_price: 75 },
  "Super Potion": { quantity: 1, gem_price: 300 },
  "Wall Ring": { quantity: 5, gem_price: 175 },
  Gold: { quantity: 33000000, gem_price: 1000 },
  Elixir: { quantity: 33000000, gem_price: 1000 },
  "Dark Elixir": { quantity: 530000, gem_price: 2000 },
  "Rune of Dark Elixir": { quantity: 1, gem_price: 2000 },
  "Rune of Gold": { quantity: 1, gem_price: 1000 },
  "Rune of Elixir": { quantity: 1, gem_price: 1000 },
  "Shovel of Obstacles": { quantity: 1, gem_price: 500 },
  "Rune of Builder Gold": { quantity: 1, gem_price: 1000 },
  "Rune of Builder Elixir": { quantity: 1, gem_price: 1000 },
  "Builder Gold": { quantity: 6500000, gem_price: 1000 },
  "Builder Elixir": { quantity: 6500000, gem_price: 1000 },
  "Builder Star Jar": { quantity: 1, gem_price: 100 },
  Gems: { quantity: 1, gem_price: 1 },
  "B.O.T.O's Shack": { quantity: 1, gem_price: 1000 },
  "Builder's Hut": { quantity: 1, gem_price: 1666 },
} as const satisfies Record<string, GemPriceEntry>;

export type ItemKey = keyof typeof GEM_PRICES;

export function normalizeItemName(name: string): string {
  return name.trim().replace(/[\u2018\u2019]/g, "'").toLowerCase();
}

/** Precomputed O(1) lowercase lookup map for item keys */
export const GEM_PRICE_KEY_BY_LOWER: ReadonlyMap<string, ItemKey> = new Map(
  (Object.keys(GEM_PRICES) as ItemKey[]).map((k) => [normalizeItemName(k), k])
);

export const BADGE_CLASS = "clashvalue-gem-badge";
export const BASELINE_ATTR = "data-clashvalue-baseline";
export const ROOT_ID = "clashvalue-styles";
export const MODAL_ROOT_ID = "clashvalue-modal-root";
export const SETTINGS_MODAL_ROOT_ID = "clashvalue-settings-modal-root";
export const SETTINGS_BAR_ID = "clashvalue-settings-bar";
export const SETTINGS_BTN_ID = "clashvalue-settings-btn";
export const CONVERSION_TOGGLE_ID = "clashvalue-conversion-toggle";
export const MATERIAL_SYMBOLS_LINK_ID = "clashvalue-material-symbols";
export const GEM_ICON_CLASS = "clashvalue-gem-icon";
export const GEM_ICON_PENDING_ATTR = "data-clashvalue-gem-pending";

/** Gems section header icon; asset filename hash may change between deploys */
export const GEM_ICON_IMG_SELECTORS: readonly string[] = [
  "#gems > div > div > img",
];

export const STORAGE_KEY = "clashvalue-disabled-items";
export const CURRENCY_STORAGE_KEY = "clashvalue-currency-settings";

/** ISO 4217 codes + symbols (public CDN). Symbol→code map is built client-side from this file. */
export const CURRENCY_SYMBOLS_URL =
  "https://cdn.jsdelivr.net/gh/ourworldincode/currency@main/currencies.json";
/** ISO 4217 labels — Frankfurter (ECB-backed, no API key). */
export const CURRENCY_LIST_URL = "https://api.frankfurter.dev/v1/currencies";
export const EXCHANGE_RATES_URL = "https://api.frankfurter.dev/v1/latest";

export const STORE_AMOUNT_ATTR = "data-clashvalue-store-amount";
export const STORE_CURRENCY_ATTR = "data-clashvalue-store-currency";
export const CONVERTED_LABEL_ATTR = "data-clashvalue-converted-label";
export const PRICE_LOCK_RESET_KEY = "clashvalue-price-lock-reset-v2";
export const RATES_CACHE_MS = 12 * 60 * 60 * 1000;

/** Web-store items with no in-game Trader listing — gem value set manually */
export const NOT_IN_TRADER_KEYS: ReadonlySet<string> = new Set([
  "Book of Everything",
  "Gems",
  "B.O.T.O's Shack",
  "Builder's Hut",
]);

export const MANUAL_TRADER_NOTE =
  "Book of Everything is not sold in the in-game Trader; its value is set arbitrarily at 925 gems (same as Book of Building, Spells, and Fighting).";

export const MODAL_ROOTS = `:is(#${MODAL_ROOT_ID}, #${SETTINGS_MODAL_ROOT_ID})`;
export const MODAL_IDS: readonly string[] = [
  MODAL_ROOT_ID,
  SETTINGS_MODAL_ROOT_ID,
];

export const RESOURCE_ITEM_KEYS: ReadonlySet<ItemKey> = new Set([
  "Gold",
  "Elixir",
  "Dark Elixir",
  "Rune of Dark Elixir",
  "Rune of Gold",
  "Rune of Elixir",
  "Resource Potion",
]);

/** Off by default until enabled in item settings (resources, home-village runes, and selected potions). Builder runes stay on — BB loot is harder to farm so players value it more. */
export const DEFAULT_DISABLED_ITEM_KEYS: ReadonlySet<ItemKey> = new Set([
  ...RESOURCE_ITEM_KEYS,
  "Wall Ring",
  "Shovel of Obstacles",
  "Hero Potion",
  "Power Potion",
  "Super Potion",
]);

export const TOOLTIP_ATTR = "data-clashvalue-tooltip";
export const TOOLTIP_EL_ID = "clashvalue-instant-tooltip";

export const OWN_UI_ROOT_IDS: ReadonlySet<string> = new Set([
  ROOT_ID,
  MODAL_ROOT_ID,
  SETTINGS_MODAL_ROOT_ID,
  SETTINGS_BAR_ID,
  TOOLTIP_EL_ID,
  MATERIAL_SYMBOLS_LINK_ID,
]);

export const SETTINGS_ITEM_SECTIONS: readonly SettingsSectionDef[] = [
  { label: "Books", id: "books" },
  { label: "Potions", id: "potions" },
  { label: "Ores", id: "ores" },
  { label: "Resources", id: "resources" },
  { label: "Runes", id: "runes" },
  { label: "Misc", id: "misc" },
];

export const MISC_ITEM_KEY_ORDER: readonly string[] = [
  "Wall Ring",
  "Shovel of Obstacles",
];

export const SETTINGS_BTN_ICON_HTML = `<span class="clashvalue-settings-btn__icon material-symbols-outlined" aria-hidden="true">settings</span>`;
