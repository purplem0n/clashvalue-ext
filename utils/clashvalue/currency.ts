import {
  CURRENCY_LIST_URL,
  CURRENCY_SYMBOLS_URL,
  EXCHANGE_RATES_URL,
  RATES_CACHE_MS,
  STORE_AMOUNT_ATTR,
  STORE_CURRENCY_ATTR,
} from "./constants";
import { parsePrice } from "./parser";
import { loadCurrencySettings, saveCurrencySettings } from "./settings-store";
import type {
  CurrencyCatalogRow,
  CurrencyOption,
  CurrencySettings,
  CurrencySymbolsMeta,
  Offer,
  RatesCache,
} from "./types";

const currencySettings: CurrencySettings = loadCurrencySettings();
let currencySymbolsMeta: CurrencySymbolsMeta | null = null;
let currencyNameByCode: Record<string, string> | null = null;
let cachedSortedOptions: CurrencyOption[] | null = null;
let detectedStoreSymbol = "";
let ratesCache: RatesCache = { base: null, rates: null, fetchedAt: 0 };
const ratesFetchByBase = new Map<string, Promise<RatesCache | null>>();
let currencyBootstrapPromise: Promise<void> | null = null;

const intlMoneyFormatCache = new Map<string, Intl.NumberFormat>();

export function getCurrencySettings(): Readonly<CurrencySettings> {
  return currencySettings;
}

export function getDetectedStoreSymbol(): string {
  return detectedStoreSymbol;
}

export function isRatesFetchInFlight(baseCode?: string): boolean {
  if (baseCode) return ratesFetchByBase.has(baseCode);
  return ratesFetchByBase.size > 0;
}

function intlCurrencyGlyph(code: string, locale: string): string {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(1);
    return parts.find((p) => p.type === "currency")?.value ?? "";
  } catch {
    return "";
  }
}

function guessCurrencyFromLocale(candidates?: readonly string[]): string {
  if (Array.isArray(candidates) && candidates.length) {
    const sym = detectedStoreSymbol;
    const locales = [navigator.language, "en-US"].filter(Boolean);
    for (const locale of locales) {
      for (const code of candidates) {
        const glyph = intlCurrencyGlyph(code, locale);
        if (
          sym &&
          glyph &&
          (glyph === sym || sym.includes(glyph) || glyph.includes(sym))
        ) {
          return code;
        }
      }
    }
    return candidates[0];
  }
  return "USD";
}

function buildSymbolsMetaFromCurrencies(
  currenciesByCode: Record<string, CurrencyCatalogRow> | null | undefined
): CurrencySymbolsMeta {
  const bucket: Record<string, Set<string>> = {};
  for (const [code, row] of Object.entries(currenciesByCode || {})) {
    if (!row || typeof row !== "object") continue;
    for (const field of ["symbol", "symbolNative"] as const) {
      const sym = row[field];
      if (!sym || typeof sym !== "string") continue;
      if (!bucket[sym]) bucket[sym] = new Set();
      bucket[sym].add(code);
    }
  }
  const symbols: CurrencySymbolsMeta["symbols"] = {};
  for (const [sym, codesSet] of Object.entries(bucket)) {
    const codes = [...codesSet].sort();
    symbols[sym] = { ambiguous: codes.length > 1, codes };
  }
  return { symbols };
}

export function codesForStoreSymbol(symbol: string): string[] {
  if (!symbol || !currencySymbolsMeta?.symbols) return [];
  const entry = currencySymbolsMeta.symbols[symbol];
  if (entry?.codes?.length) return entry.codes;
  const trimmed = String(symbol).trim();
  for (const [sym, val] of Object.entries(currencySymbolsMeta.symbols)) {
    if (sym === trimmed && val?.codes?.length) return val.codes;
  }
  if (/^[A-Z]{3}$/i.test(trimmed)) return [trimmed.toUpperCase()];
  return [];
}

export function isAmbiguousStoreSymbol(symbol: string): boolean {
  const entry = currencySymbolsMeta?.symbols?.[symbol];
  return !!(entry?.ambiguous || codesForStoreSymbol(symbol).length > 1);
}

export function autoStoreCurrencyCode(): string {
  const codes = codesForStoreSymbol(detectedStoreSymbol);
  const first = codes[0];
  if (codes.length === 1 && first) return first;
  if (codes.length > 1 && first) {
    const localeGuess = guessCurrencyFromLocale(codes);
    if (codes.includes(localeGuess)) return localeGuess;
    return first;
  }
  return guessCurrencyFromLocale();
}

export function getEffectiveStoreCode(): string {
  if (currencySettings.storeCode) return currencySettings.storeCode;
  return autoStoreCurrencyCode();
}

export function getEffectiveTargetCode(): string {
  if (currencySettings.targetCode) return currencySettings.targetCode;
  return getEffectiveStoreCode();
}

export function conversionConfigured(): boolean {
  return getEffectiveTargetCode() !== getEffectiveStoreCode();
}

export function conversionEnabled(): boolean {
  return conversionConfigured() && !currencySettings.conversionSuppressed;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "omit" });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return (await res.json()) as T;
}

function mergeCurrencyNames(source: unknown): void {
  if (!source || typeof source !== "object") return;
  if (!currencyNameByCode) currencyNameByCode = {};
  let changed = false;
  for (const [code, name] of Object.entries(source as Record<string, unknown>)) {
    if (
      typeof code === "string" &&
      code.length === 3 &&
      typeof name === "string"
    ) {
      const upper = code.toUpperCase();
      if (currencyNameByCode[upper] !== name) {
        currencyNameByCode[upper] = name;
        changed = true;
      }
    }
  }
  if (changed) cachedSortedOptions = null;
}

function mergeCurrencyNamesFromCatalog(
  currenciesByCode: Record<string, CurrencyCatalogRow> | null | undefined
): void {
  if (!currenciesByCode || typeof currenciesByCode !== "object") return;
  const names: Record<string, string> = {};
  for (const [code, row] of Object.entries(currenciesByCode)) {
    if (row?.name) names[code] = row.name;
  }
  mergeCurrencyNames(names);
}

async function loadCurrencySymbolsMeta(): Promise<CurrencySymbolsMeta> {
  if (currencySymbolsMeta) return currencySymbolsMeta;
  const raw = await fetchJson<
    CurrencySymbolsMeta | Record<string, CurrencyCatalogRow>
  >(CURRENCY_SYMBOLS_URL);
  if ("symbols" in raw && raw.symbols && typeof raw.symbols === "object") {
    currencySymbolsMeta = raw as CurrencySymbolsMeta;
  } else {
    const catalog = raw as Record<string, CurrencyCatalogRow>;
    mergeCurrencyNamesFromCatalog(catalog);
    currencySymbolsMeta = buildSymbolsMetaFromCurrencies(catalog);
  }
  return currencySymbolsMeta;
}

export function ensureCurrencyBootstrap(): Promise<void> {
  if (!currencyBootstrapPromise) {
    currencyBootstrapPromise = Promise.all([
      loadCurrencySymbolsMeta(),
      fetchJson<Record<string, string>>(CURRENCY_LIST_URL)
        .then((d) => mergeCurrencyNames(d))
        .catch(() => {}),
    ])
      .then(() => undefined)
      .catch((err) => {
        console.warn("[ClashValue] currency metadata failed to load", err);
        currencyBootstrapPromise = null;
      });
  }
  return currencyBootstrapPromise;
}

interface ExchangeRatesApiResponse {
  base?: string;
  rates?: Record<string, number>;
}

export async function ensureExchangeRates(
  baseCode?: string
): Promise<RatesCache | null> {
  const code = baseCode || getEffectiveStoreCode();
  if (!code) return null;
  const target = getEffectiveTargetCode();
  if (target === code) {
    ratesCache = { base: code, rates: { [code]: 1 }, fetchedAt: Date.now() };
    return ratesCache;
  }

  const now = Date.now();
  const cacheFresh =
    ratesCache.base === code &&
    ratesCache.rates != null &&
    ratesCache.rates[target] != null &&
    now - ratesCache.fetchedAt < RATES_CACHE_MS;
  if (cacheFresh) return ratesCache;

  const existing = ratesFetchByBase.get(code);
  if (existing) return existing;

  const promise = fetchJson<ExchangeRatesApiResponse>(
    `${EXCHANGE_RATES_URL}?from=${encodeURIComponent(code)}`
  )
    .then((data) => {
      const nextCache: RatesCache = {
        base: data.base || code,
        rates: { ...(data.rates || {}), [code]: 1 },
        fetchedAt: Date.now(),
      };
      if (getEffectiveStoreCode() === code) {
        ratesCache = nextCache;
      }
      return nextCache;
    })
    .catch((err) => {
      console.warn("[ClashValue] exchange rates unavailable", err);
      return null;
    })
    .finally(() => {
      ratesFetchByBase.delete(code);
    });

  ratesFetchByBase.set(code, promise);
  return promise;
}

export function convertAmount(
  amount: number | string,
  fromCode?: string,
  toCode?: string
): number | null {
  const n = Number(amount);
  if (!Number.isFinite(n)) return null;
  const from = fromCode || getEffectiveStoreCode();
  const to = toCode || getEffectiveTargetCode();
  if (!from || !to || from === to) return n;
  if (ratesCache.base !== from || !ratesCache.rates) return null;
  const rate = ratesCache.rates[to];
  if (rate == null || !Number.isFinite(rate)) return null;
  return n * rate;
}

export function formatIntlMoney(
  amount: number | string,
  currencyCode?: string
): string {
  const code = currencyCode || getEffectiveTargetCode();
  const n = Number(amount);
  if (!Number.isFinite(n) || !code) return "";
  const maxFrac = n >= 100 ? 0 : 2;
  const cacheKey = `${code}:${maxFrac}`;
  try {
    let fmt = intlMoneyFormatCache.get(cacheKey);
    if (!fmt) {
      fmt = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: code,
        maximumFractionDigits: maxFrac,
      });
      intlMoneyFormatCache.set(cacheKey, fmt);
    }
    return fmt.format(n);
  } catch {
    return `${code} ${n.toFixed(2)}`;
  }
}

export function formattedConvertedAmount(amount: number | string): string {
  const n = Number(amount);
  if (!Number.isFinite(n) || !conversionConfigured()) return "";
  const storeCode = getEffectiveStoreCode();
  const targetCode = getEffectiveTargetCode();
  const converted = convertAmount(n, storeCode, targetCode);
  if (converted != null) return formatIntlMoney(converted, targetCode);
  if (isRatesFetchInFlight(storeCode)) return "…";
  return "";
}

export function formatMoneyPrice(
  amount: number | string,
  currencySymbol?: string
): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "";
  const storeCode = getEffectiveStoreCode();
  if (conversionEnabled()) {
    const converted = formattedConvertedAmount(amount);
    if (converted) return converted;
  }
  if (storeCode) return formatIntlMoney(n, storeCode);
  const body = String(Math.round(n));
  return currencySymbol ? `${currencySymbol}${body}` : body;
}

export function refreshDetectedStoreSymbol(
  offers: readonly Offer[],
  chainOffers: readonly Offer[]
): void {
  const all = [...offers, ...chainOffers];
  for (const o of all) {
    if (o.price != null && o.price > 0 && o.currency) {
      detectedStoreSymbol = o.currency;
      return;
    }
  }
  if (!detectedStoreSymbol) {
    const btn = document.querySelector('[data-offer-id] button[data-type="buy"]');
    const p = btn ? parsePrice(btn) : null;
    detectedStoreSymbol = p?.currency || "";
  }
}

export function updateCurrencyPreferenceState(
  field: "store" | "target",
  code: string | null
): void {
  const upper = code ? String(code).toUpperCase() : null;
  if (field === "store") {
    currencySettings.storeCode = upper;
    ratesCache = { base: null, rates: null, fetchedAt: 0 };
    document.querySelectorAll(`[${STORE_AMOUNT_ATTR}]`).forEach((el) => {
      el.removeAttribute(STORE_AMOUNT_ATTR);
      el.removeAttribute(STORE_CURRENCY_ATTR);
    });
  } else {
    currencySettings.targetCode = upper;
  }
  saveCurrencySettings(currencySettings);
}

export function setConversionSuppressedState(suppressed: boolean): void {
  currencySettings.conversionSuppressed = suppressed;
  saveCurrencySettings(currencySettings);
}

export function sortedCurrencyOptions(): readonly CurrencyOption[] {
  if (!currencyNameByCode) return [];
  if (!cachedSortedOptions) {
    cachedSortedOptions = Object.entries(currencyNameByCode)
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  return cachedSortedOptions;
}
