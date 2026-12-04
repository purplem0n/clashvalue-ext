import {
  CURRENCY_STORAGE_KEY,
  DEFAULT_DISABLED_ITEM_KEYS,
  GEM_PRICE_KEY_BY_LOWER,
  GEM_PRICES,
  STORAGE_KEY,
  normalizeItemName,
  type ItemKey,
} from "./constants";
import type { CurrencySettings } from "./types";

function isValidItemKey(key: unknown): key is ItemKey {
  return (
    typeof key === "string" &&
    Object.prototype.hasOwnProperty.call(GEM_PRICES, key)
  );
}

function defaultDisabledItems(): Set<ItemKey> {
  return new Set(
    [...DEFAULT_DISABLED_ITEM_KEYS].filter((k) => isValidItemKey(k))
  );
}

function loadDisabledItems(): Set<ItemKey> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaults = defaultDisabledItems();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...defaults]));
      } catch {
        /* ignore quota / private mode */
      }
      return defaults;
    }
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter(isValidItemKey));
  } catch {
    return defaultDisabledItems();
  }
}

const disabledItems: Set<ItemKey> = loadDisabledItems();

export function resolveItemKey(itemName: string | null | undefined): ItemKey | null {
  if (!itemName) return null;
  const key = itemName.trim();
  if (isValidItemKey(key)) return key;
  return GEM_PRICE_KEY_BY_LOWER.get(normalizeItemName(key)) ?? null;
}

export function isItemKeyDisabled(key: ItemKey): boolean {
  return disabledItems.has(key);
}

export function isItemValueEnabled(itemName: string): boolean {
  const k = resolveItemKey(itemName);
  if (!k) return true;
  return !disabledItems.has(k);
}

export function getDisabledItemsCount(): number {
  return disabledItems.size;
}

function saveDisabledItems(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...disabledItems]));
  } catch {
    /* ignore quota / private mode */
  }
}

export function setItemValueEnabledState(key: string, enabled: boolean): boolean {
  if (!isValidItemKey(key)) return false;
  if (enabled) disabledItems.delete(key);
  else disabledItems.add(key);
  saveDisabledItems();
  return true;
}

export function loadCurrencySettings(): CurrencySettings {
  try {
    const raw = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (!raw) {
      return { storeCode: null, targetCode: null, conversionSuppressed: true };
    }
    const o: unknown = JSON.parse(raw);
    if (!o || typeof o !== "object") {
      return { storeCode: null, targetCode: null, conversionSuppressed: true };
    }
    const rec = o as Record<string, unknown>;
    const storeCode =
      typeof rec.storeCode === "string" && rec.storeCode.length === 3
        ? rec.storeCode.toUpperCase()
        : null;
    const targetCode =
      typeof rec.targetCode === "string" && rec.targetCode.length === 3
        ? rec.targetCode.toUpperCase()
        : null;
    const conversionSuppressed = rec.conversionSuppressed !== false;
    return { storeCode, targetCode, conversionSuppressed };
  } catch {
    return { storeCode: null, targetCode: null, conversionSuppressed: true };
  }
}

export function saveCurrencySettings(next: CurrencySettings): void {
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
