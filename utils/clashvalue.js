export function initClashValue() {
  "use strict";

  /** Keep in sync with clash-prices.json (gem bundles) — trader bundle size + total gem cost */
  const GEM_PRICES = {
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
    "Builder Star Jar": { quantity: 1, gem_price: 100 }
  };

  const BADGE_CLASS = "clashvalue-gem-badge";
  const BASELINE_ATTR = "data-clashvalue-baseline";
  const ROOT_ID = "clashvalue-styles";
  const MODAL_ROOT_ID = "clashvalue-modal-root";
  const SETTINGS_MODAL_ROOT_ID = "clashvalue-settings-modal-root";
  const SETTINGS_BAR_ID = "clashvalue-settings-bar";
  const SETTINGS_BTN_ID = "clashvalue-settings-btn";
  const CONVERSION_TOGGLE_ID = "clashvalue-conversion-toggle";
  const MATERIAL_SYMBOLS_LINK_ID = "clashvalue-material-symbols";
  const GEM_ICON_CLASS = "clashvalue-gem-icon";
  const GEM_ICON_PENDING_ATTR = "data-clashvalue-gem-pending";
  /** Gems section header icon; asset filename hash may change between deploys */
  const GEM_ICON_IMG_SELECTORS = ["#gems > div > div > img"];
  let gemIconSrc = "";
  const STORAGE_KEY = "clashvalue-disabled-items";
  const CURRENCY_STORAGE_KEY = "clashvalue-currency-settings";
  /** ISO 4217 codes + symbols (public CDN). Symbol→code map is built client-side from this file. */
  const CURRENCY_SYMBOLS_URL =
    "https://cdn.jsdelivr.net/gh/ourworldincode/currency@main/currencies.json";
  /** ISO 4217 labels — Frankfurter (ECB-backed, no API key). */
  const CURRENCY_LIST_URL = "https://api.frankfurter.dev/v1/currencies";
  const EXCHANGE_RATES_URL = "https://api.frankfurter.dev/v1/latest";
  const STORE_AMOUNT_ATTR = "data-clashvalue-store-amount";
  const STORE_CURRENCY_ATTR = "data-clashvalue-store-currency";
  const BUY_HTML_ATTR = "data-clashvalue-buy-html";
  const PRICE_LOCK_RESET_KEY = "clashvalue-price-lock-reset-v2";
  const RATES_CACHE_MS = 12 * 60 * 60 * 1000;

  /** Web-store items with no in-game Trader listing — gem value set manually */
  const NOT_IN_TRADER_KEYS = new Set(["Book of Everything"]);
  const MANUAL_TRADER_NOTE =
    "Book of Everything is not sold in the in-game Trader; its value is set manually at 925 gems (same as Book of Building, Spells, and Fighting).";
  const CURRENCY_CONVERSION_BUY_NOTE =
    "Turn off conversion (↔ next to ClashValue, or set Show as to store currency) before clicking or buying an offer. The store page's state management can break while conversion is on.";
  const MODAL_ROOTS = `:is(#${MODAL_ROOT_ID}, #${SETTINGS_MODAL_ROOT_ID})`;
  const MODAL_IDS = [MODAL_ROOT_ID, SETTINGS_MODAL_ROOT_ID];
  const RESOURCE_ITEM_KEYS = new Set([
    "Gold",
    "Elixir",
    "Dark Elixir",
    "Rune of Dark Elixir",
    "Rune of Gold",
    "Rune of Elixir",
    "Resource Potion"
  ]);
  /** Off by default until enabled in item settings (resources, home-village runes, and selected potions). Builder runes stay on — BB loot is harder to farm so players value it more. */
  const DEFAULT_DISABLED_ITEM_KEYS = new Set([
    ...RESOURCE_ITEM_KEYS,
    "Wall Ring",
    "Hero Potion",
    "Power Potion"
  ]);
  const TOOLTIP_ATTR = "data-clashvalue-tooltip";
  const TOOLTIP_EL_ID = "clashvalue-instant-tooltip";
  const badgeData = new WeakMap();
  const offerDetails = new Map();
  let badgeClickHandler = null;
  let badgeKeydownHandler = null;
  let tooltipAnchor = null;

  function setInstantTooltip(el, text) {
    if (!el) return;
    const t = text ? String(text).trim() : "";
    if (t) {
      el.setAttribute(TOOLTIP_ATTR, t);
      el.removeAttribute("title");
    } else {
      el.removeAttribute(TOOLTIP_ATTR);
      el.removeAttribute("title");
    }
    if (tooltipAnchor === el && !t) hideInstantTooltip();
  }

  function ensureTooltipElement() {
    let tip = document.getElementById(TOOLTIP_EL_ID);
    if (!tip) {
      tip = document.createElement("div");
      tip.id = TOOLTIP_EL_ID;
      tip.setAttribute("role", "tooltip");
      tip.hidden = true;
      document.body.appendChild(tip);
    }
    return tip;
  }

  function positionInstantTooltip(tip, anchor) {
    const rect = anchor.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    tip.style.visibility = "hidden";
    tip.style.left = "0";
    tip.style.top = "0";
    tip.style.transform = "translateX(-50%)";
    let top = rect.bottom + gap;
    let left = rect.left + rect.width / 2;
    const tipRect = tip.getBoundingClientRect();
    left = Math.min(Math.max(left, margin + tipRect.width / 2), vw - margin - tipRect.width / 2);
    if (top + tipRect.height > vh - margin) {
      top = rect.top - gap - tipRect.height;
    }
    if (top < margin) top = margin;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.style.visibility = "";
  }

  function showInstantTooltip(anchor) {
    const text = anchor?.getAttribute?.(TOOLTIP_ATTR);
    if (!text) {
      hideInstantTooltip();
      return;
    }
    const tip = ensureTooltipElement();
    tooltipAnchor = anchor;
    tip.textContent = text;
    tip.hidden = false;
    positionInstantTooltip(tip, anchor);
  }

  function hideInstantTooltip() {
    tooltipAnchor = null;
    const tip = document.getElementById(TOOLTIP_EL_ID);
    if (tip) tip.hidden = true;
  }

  function initInstantTooltips() {
    if (initInstantTooltips.bound) return;
    initInstantTooltips.bound = true;
    ensureTooltipElement();
    document.addEventListener(
      "mouseover",
      (e) => {
        const el = e.target.closest?.(`[${TOOLTIP_ATTR}]`);
        if (el) {
          showInstantTooltip(el);
          return;
        }
        if (tooltipAnchor && !e.target.closest?.(`[${TOOLTIP_ATTR}]`)) {
          hideInstantTooltip();
        }
      },
      true
    );
    document.addEventListener(
      "mouseout",
      (e) => {
        if (!tooltipAnchor) return;
        const left = e.target.closest?.(`[${TOOLTIP_ATTR}]`);
        if (left !== tooltipAnchor) return;
        const related = e.relatedTarget;
        if (related && tooltipAnchor.contains(related)) return;
        hideInstantTooltip();
      },
      true
    );
    document.addEventListener("focusin", (e) => {
      const el = e.target.closest?.(`[${TOOLTIP_ATTR}]`);
      if (el) showInstantTooltip(el);
    });
    document.addEventListener("focusout", (e) => {
      if (!tooltipAnchor) return;
      if (e.target.closest?.(`[${TOOLTIP_ATTR}]`) === tooltipAnchor) {
        hideInstantTooltip();
      }
    });
    window.addEventListener(
      "scroll",
      () => {
        if (tooltipAnchor) hideInstantTooltip();
      },
      true
    );
  }

  function loadDisabledItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const defaults = new Set(
          [...DEFAULT_DISABLED_ITEM_KEYS].filter((k) =>
            Object.prototype.hasOwnProperty.call(GEM_PRICES, k)
          )
        );
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify([...defaults]));
        } catch {
          /* ignore quota / private mode */
        }
        return defaults;
      }
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return new Set();
      return new Set(arr.filter((k) => Object.prototype.hasOwnProperty.call(GEM_PRICES, k)));
    } catch {
      return new Set(
        [...DEFAULT_DISABLED_ITEM_KEYS].filter((k) =>
          Object.prototype.hasOwnProperty.call(GEM_PRICES, k)
        )
      );
    }
  }

  let disabledItems = loadDisabledItems();

  function loadCurrencySettings() {
    try {
      const raw = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (!raw) {
        return { storeCode: null, targetCode: null, conversionSuppressed: true };
      }
      const o = JSON.parse(raw);
      if (!o || typeof o !== "object") {
        return { storeCode: null, targetCode: null, conversionSuppressed: true };
      }
      const storeCode =
        typeof o.storeCode === "string" && o.storeCode.length === 3
          ? o.storeCode.toUpperCase()
          : null;
      const targetCode =
        typeof o.targetCode === "string" && o.targetCode.length === 3
          ? o.targetCode.toUpperCase()
          : null;
      const conversionSuppressed = o.conversionSuppressed !== false;
      return { storeCode, targetCode, conversionSuppressed };
    } catch {
      return { storeCode: null, targetCode: null, conversionSuppressed: true };
    }
  }

  function saveCurrencySettings(next) {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  let currencySettings = loadCurrencySettings();
  let currencySymbolsMeta = null;
  let currencyNameByCode = null;
  let detectedStoreSymbol = "";
  let ratesCache = { base: null, rates: null, fetchedAt: 0 };
  let ratesFetchPromise = null;
  let currencyBootstrapPromise = null;

  function intlCurrencyGlyph(code, locale) {
    try {
      const parts = new Intl.NumberFormat(locale, {
        style: "currency",
        currency: code,
        currencyDisplay: "narrowSymbol"
      }).formatToParts(1);
      return parts.find((p) => p.type === "currency")?.value ?? "";
    } catch {
      return "";
    }
  }

  function guessCurrencyFromLocale(candidates) {
    if (Array.isArray(candidates) && candidates.length) {
      const sym = detectedStoreSymbol;
      const locales = [navigator.language, "en-US"].filter(Boolean);
      for (const locale of locales) {
        for (const code of candidates) {
          const glyph = intlCurrencyGlyph(code, locale);
          if (sym && glyph && (glyph === sym || sym.includes(glyph) || glyph.includes(sym))) {
            return code;
          }
        }
      }
      return candidates[0];
    }
    return "USD";
  }

  function buildSymbolsMetaFromCurrencies(currenciesByCode) {
    const bucket = {};
    for (const [code, row] of Object.entries(currenciesByCode || {})) {
      if (!row || typeof row !== "object") continue;
      for (const field of ["symbol", "symbolNative"]) {
        const sym = row[field];
        if (!sym || typeof sym !== "string") continue;
        if (!bucket[sym]) bucket[sym] = new Set();
        bucket[sym].add(code);
      }
    }
    const symbols = {};
    for (const [sym, codesSet] of Object.entries(bucket)) {
      const codes = [...codesSet].sort();
      symbols[sym] = { ambiguous: codes.length > 1, codes };
    }
    return { symbols };
  }

  function codesForStoreSymbol(symbol) {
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

  function isAmbiguousStoreSymbol(symbol) {
    const entry = currencySymbolsMeta?.symbols?.[symbol];
    return !!(entry?.ambiguous || codesForStoreSymbol(symbol).length > 1);
  }

  function autoStoreCurrencyCode() {
    const codes = codesForStoreSymbol(detectedStoreSymbol);
    if (codes.length === 1) return codes[0];
    if (codes.length > 1) {
      const localeGuess = guessCurrencyFromLocale(codes);
      if (codes.includes(localeGuess)) return localeGuess;
      return codes[0];
    }
    return guessCurrencyFromLocale();
  }

  function getEffectiveStoreCode() {
    if (currencySettings.storeCode) return currencySettings.storeCode;
    return autoStoreCurrencyCode();
  }

  function getEffectiveTargetCode() {
    if (currencySettings.targetCode) return currencySettings.targetCode;
    return getEffectiveStoreCode();
  }

  function conversionConfigured() {
    return getEffectiveTargetCode() !== getEffectiveStoreCode();
  }

  function conversionEnabled() {
    return conversionConfigured() && !currencySettings.conversionSuppressed;
  }

  function setConversionSuppressed(suppressed) {
    currencySettings.conversionSuppressed = suppressed;
    saveCurrencySettings(currencySettings);
    if (suppressed) {
      location.reload();
      return;
    }
    updateConversionToggle();
    const settingsRoot = document.getElementById(SETTINGS_MODAL_ROOT_ID);
    if (settingsRoot) updateSettingsCurrencyRows(settingsRoot);
    ensureExchangeRates(getEffectiveStoreCode()).then(() => run());
  }

  async function fetchJson(url) {
    const res = await fetch(url, { credentials: "omit" });
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    return res.json();
  }

  function mergeCurrencyNames(source) {
    if (!source || typeof source !== "object") return;
    if (!currencyNameByCode) currencyNameByCode = {};
    for (const [code, name] of Object.entries(source)) {
      if (typeof code === "string" && code.length === 3 && typeof name === "string") {
        currencyNameByCode[code.toUpperCase()] = name;
      }
    }
  }

  function mergeCurrencyNamesFromCatalog(currenciesByCode) {
    if (!currenciesByCode || typeof currenciesByCode !== "object") return;
    const names = {};
    for (const [code, row] of Object.entries(currenciesByCode)) {
      if (row?.name) names[code] = row.name;
    }
    mergeCurrencyNames(names);
  }

  async function loadCurrencySymbolsMeta() {
    if (currencySymbolsMeta) return currencySymbolsMeta;
    const raw = await fetchJson(CURRENCY_SYMBOLS_URL);
    if (!raw?.symbols) mergeCurrencyNamesFromCatalog(raw);
    currencySymbolsMeta = raw?.symbols
      ? raw
      : buildSymbolsMetaFromCurrencies(raw);
    return currencySymbolsMeta;
  }

  function ensureCurrencyBootstrap() {
    if (!currencyBootstrapPromise) {
      currencyBootstrapPromise = Promise.all([
        loadCurrencySymbolsMeta(),
        fetchJson(CURRENCY_LIST_URL)
          .then((d) => mergeCurrencyNames(d))
          .catch(() => {})
      ]).catch((err) => {
        console.warn("[ClashValue] currency metadata failed to load", err);
      });
    }
    return currencyBootstrapPromise;
  }

  async function ensureExchangeRates(baseCode) {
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
      ratesCache.rates &&
      ratesCache.rates[target] != null &&
      now - ratesCache.fetchedAt < RATES_CACHE_MS;
    if (cacheFresh) return ratesCache;

    if (ratesFetchPromise) return ratesFetchPromise;

    ratesFetchPromise = fetchJson(
      `${EXCHANGE_RATES_URL}?from=${encodeURIComponent(code)}`
    )
      .then((data) => {
        ratesCache = {
          base: data.base || code,
          rates: { ...(data.rates || {}), [code]: 1 },
          fetchedAt: Date.now()
        };
        return ratesCache;
      })
      .catch((err) => {
        console.warn("[ClashValue] exchange rates unavailable", err);
        return null;
      })
      .finally(() => {
        ratesFetchPromise = null;
      });

    return ratesFetchPromise;
  }

  function convertAmount(amount, fromCode, toCode) {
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

  function formatIntlMoney(amount, currencyCode) {
    const code = currencyCode || getEffectiveTargetCode();
    const n = Number(amount);
    if (!Number.isFinite(n) || !code) return "";
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: code,
        maximumFractionDigits: n >= 100 ? 0 : 2
      }).format(n);
    } catch {
      return `${code} ${n.toFixed(2)}`;
    }
  }

  function refreshDetectedStoreSymbol(offers, chainOffers) {
    const all = [...(offers || []), ...(chainOffers || [])];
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

  function setCurrencyPreference(field, code) {
    const upper = code ? String(code).toUpperCase() : null;
    if (field === "store") currencySettings.storeCode = upper;
    else if (field === "target") {
      currencySettings.targetCode = upper;
    }
    saveCurrencySettings(currencySettings);
    updateConversionToggle();
    if (field === "store") {
      ratesCache = { base: null, rates: null, fetchedAt: 0 };
      document.querySelectorAll(`[${STORE_AMOUNT_ATTR}]`).forEach((el) => {
        el.removeAttribute(STORE_AMOUNT_ATTR);
        el.removeAttribute(STORE_CURRENCY_ATTR);
      });
    }
    ensureExchangeRates(getEffectiveStoreCode()).then(() => {
      updateSettingsCurrencyRows(document.getElementById(SETTINGS_MODAL_ROOT_ID));
      run();
    });
    if (!conversionEnabled()) run();
  }

  function sortedCurrencyOptions() {
    if (!currencyNameByCode) return [];
    return Object.entries(currencyNameByCode)
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function updateSettingsCurrencyRows(root) {
    if (!root) return;
    const storeSel = root.querySelector("[data-clashvalue-currency-store]");
    const targetSel = root.querySelector("[data-clashvalue-currency-target]");
    if (!storeSel || !targetSel) return;

    const options = sortedCurrencyOptions();
    const storeCode = getEffectiveStoreCode();
    const buildOpts = (selected, mode) => {
      const parts = [];
      if (mode === "store") {
        const auto = autoStoreCurrencyCode();
        const sym = detectedStoreSymbol || "?";
        parts.push(
          `<option value="">Auto · ${escapeHtml(sym)} → ${escapeHtml(auto)}</option>`
        );
      } else {
        parts.push(`<option value="">Store · ${escapeHtml(storeCode)}</option>`);
      }
      for (const { code, name } of options) {
        const sel = selected === code ? " selected" : "";
        parts.push(
          `<option value="${escapeHtml(code)}"${sel}>${escapeHtml(code)} · ${escapeHtml(name)}</option>`
        );
      }
      return parts.join("");
    };

    storeSel.innerHTML = buildOpts(currencySettings.storeCode, "store");
    targetSel.innerHTML = buildOpts(currencySettings.targetCode, "display");

    const sym = detectedStoreSymbol;
    const amb = sym && isAmbiguousStoreSymbol(sym);
    setInstantTooltip(
      storeSel,
      amb ? `“${sym}” may be several currencies — set Store if Auto is wrong.` : ""
    );
  }

  function parseAmount(text) {
    if (!text) return null;
    const m = String(text).replace(/\u00a0/g, " ").match(/(\d[\d\s,]*)/);
    if (!m) return null;
    return parseInt(m[1].replace(/[\s,]/g, ""), 10);
  }

  function parsePrice(button) {
    if (!button) return null;
    const text = (button.textContent || "").replace(/\u00a0/g, " ");
    const m = text.match(/(\d[\d,]*(?:\.\d+)?)/);
    if (!m) return null;
    const amount = parseFloat(m[1].replace(/,/g, ""));
    const prefix = text
      .slice(0, m.index)
      .trim()
      .replace(/\b(buy|purchase)\b/gi, "")
      .trim();
    const suffix = text.slice(m.index + m[0].length).trim();
    const currency = (prefix || suffix).replace(/\s+/g, "");
    return { amount, currency };
  }

  function containerBuyButton(container) {
    if (!container) return null;
    return (
      container.querySelector('button[data-type="buy"]') ||
      container.querySelector(
        'button[class*="ClaimButton"][class*="PurchasableItem"]'
      )
    );
  }

  /** Lock checkout amount on first read — never adopt DOM price while we show a converted label. */
  function resolveStoreCheckoutPrice(container, priceParsed) {
    const lockedAmt = container?.getAttribute?.(STORE_AMOUNT_ATTR);
    const lockedCur = container?.getAttribute?.(STORE_CURRENCY_ATTR) || "";
    if (lockedAmt != null) {
      const amount = parseFloat(lockedAmt);
      if (Number.isFinite(amount)) {
        const btn = containerBuyButton(container);
        const domIsConverted = btn?.hasAttribute(BUY_HTML_ATTR);
        if (
          !domIsConverted &&
          priceParsed?.amount != null &&
          Math.abs(priceParsed.amount - amount) > 0.009
        ) {
          container.setAttribute(STORE_AMOUNT_ATTR, String(priceParsed.amount));
          container.setAttribute(STORE_CURRENCY_ATTR, priceParsed.currency || lockedCur);
          return { amount: priceParsed.amount, currency: priceParsed.currency || lockedCur };
        }
        return { amount, currency: lockedCur || priceParsed?.currency || "" };
      }
    }
    if (priceParsed?.amount == null) return { amount: null, currency: priceParsed?.currency || "" };
    container.setAttribute(STORE_AMOUNT_ATTR, String(priceParsed.amount));
    container.setAttribute(STORE_CURRENCY_ATTR, priceParsed.currency || "");
    return { amount: priceParsed.amount, currency: priceParsed.currency || "" };
  }

  function buyButtonForOffer(offer) {
    if (!offer?.el) return null;
    return (
      offer.el.querySelector('button[data-type="buy"]') ||
      offer.el.querySelector(
        'button[class*="ClaimButton"][class*="PurchasableItem"]'
      )
    );
  }

  function restoreBuyButtonHtml(btn) {
    if (!btn) return;
    const saved = btn.getAttribute(BUY_HTML_ATTR);
    if (saved != null) {
      btn.innerHTML = saved;
      btn.removeAttribute(BUY_HTML_ATTR);
    }
  }

  function buyButtonDomFlattened(btn) {
    if (!btn?.getAttribute(BUY_HTML_ATTR)) return false;
    if (!btn.children.length) return true;
    return (
      !btn.querySelector("span") && !btn.querySelector('[class*="ContentWrapper"]')
    );
  }

  function ensureBuyButtonStructure(btn) {
    const saved = btn.getAttribute(BUY_HTML_ATTR);
    if (!saved || !buyButtonDomFlattened(btn)) return;
    btn.innerHTML = saved;
  }

  function buyButtonLabelSpan(btn) {
    if (!btn) return null;
    const wrap = btn.querySelector('[class*="ContentWrapper"]');
    if (wrap) {
      const spans = wrap.querySelectorAll("span");
      for (let i = spans.length - 1; i >= 0; i--) {
        if (/\d/.test(spans[i].textContent || "")) return spans[i];
      }
      return spans[spans.length - 1] || null;
    }
    const spans = btn.querySelectorAll("span");
    for (let i = spans.length - 1; i >= 0; i--) {
      const t = spans[i].textContent || "";
      if (/\d[\d,]*(?:\.\d+)?/.test(t)) return spans[i];
    }
    return null;
  }

  function convertedBuyButtonLabel(savedHtml, converted) {
    const plain = savedHtml.replace(/<[^>]+>/g, " ").replace(/\u00a0/g, " ");
    const m = plain.match(/\b(buy|purchase)\b/i);
    const prefix = m
      ? `${m[0][0].toUpperCase()}${m[0].slice(1).toLowerCase()} `
      : "";
    return `${prefix}${converted}`.trim();
  }

  function formattedConvertedAmount(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n) || !conversionConfigured()) return "";
    const storeCode = getEffectiveStoreCode();
    const targetCode = getEffectiveTargetCode();
    const converted = convertAmount(n, storeCode, targetCode);
    if (converted != null) return formatIntlMoney(converted, targetCode);
    if (ratesFetchPromise) return "…";
    return "";
  }

  function syncStorePriceLabels(offers, chainOffers) {
    const all = [...(offers || []), ...(chainOffers || [])];
    const seen = new Set();
    for (const offer of all) {
      const btn = buyButtonForOffer(offer);
      if (!btn) continue;
      seen.add(btn);
      if (offer.price == null || offer.isFree) {
        restoreBuyButtonHtml(btn);
        setInstantTooltip(btn, "");
        continue;
      }
      if (!conversionEnabled()) {
        restoreBuyButtonHtml(btn);
        const convertedHint = formattedConvertedAmount(offer.price);
        if (convertedHint && convertedHint !== "…") {
          setInstantTooltip(
            btn,
            `${getEffectiveStoreCode()} ${offer.price} → ${convertedHint}`
          );
        } else {
          setInstantTooltip(btn, "");
        }
        continue;
      }
      const converted = formatMoneyPrice(offer.price, offer.currency);
      if (!converted || converted === "…") continue;
      if (!btn.hasAttribute(BUY_HTML_ATTR)) {
        btn.setAttribute(BUY_HTML_ATTR, btn.innerHTML);
      }
      const savedHtml = btn.getAttribute(BUY_HTML_ATTR) || "";
      const nextText = convertedBuyButtonLabel(savedHtml, converted);
      ensureBuyButtonStructure(btn);
      const labelSpan = buyButtonLabelSpan(btn);
      if (labelSpan) {
        if ((labelSpan.textContent || "").trim() !== nextText) {
          labelSpan.textContent = nextText;
        }
      }
      setInstantTooltip(btn, `${getEffectiveStoreCode()} ${offer.price} → ${converted}`);
    }
    document
      .querySelectorAll(`button[${BUY_HTML_ATTR}]`)
      .forEach((btn) => {
        if (!seen.has(btn) && !conversionEnabled()) restoreBuyButtonHtml(btn);
      });
  }

  function normalizeItemName(name) {
    if (!name) return "";
    return name.trim();
  }

  function resolveItemKey(itemName) {
    const key = normalizeItemName(itemName);
    if (Object.prototype.hasOwnProperty.call(GEM_PRICES, key)) return key;
    const lower = key.toLowerCase();
    for (const k of Object.keys(GEM_PRICES)) {
      if (k.toLowerCase() === lower) return k;
    }
    return null;
  }

  function lookupGemPrice(itemName) {
    const k = resolveItemKey(itemName);
    return k ? GEM_PRICES[k] : null;
  }

  function isItemValueEnabled(itemName) {
    const k = resolveItemKey(itemName);
    if (!k) return true;
    return !disabledItems.has(k);
  }

  function saveDisabledItems() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...disabledItems]));
    } catch {
      /* ignore quota / private mode */
    }
  }

  function setItemValueEnabled(key, enabled) {
    if (!Object.prototype.hasOwnProperty.call(GEM_PRICES, key)) return;
    if (enabled) disabledItems.delete(key);
    else disabledItems.add(key);
    saveDisabledItems();
    updateSettingsButtonLabel();
    scheduleRun();
  }

  function gemValueForItem(name, qty) {
    const row = lookupGemPrice(name);
    if (!row || !qty || !row.quantity) return null;
    if (!isItemValueEnabled(name)) return 0;
    return (qty / row.quantity) * row.gem_price;
  }

  function isGemPackTitle(title) {
    return /\bof\s+gems\b/i.test(title || "");
  }

  function parseItemQty(btn, name) {
    const fromSpan = btn.querySelector('span[class*="Title_b12f4"]');
    let qty = parseAmount(fromSpan?.textContent);
    if (qty != null) return qty;
    const lines = (btn.innerText || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      if (lines[i].toLowerCase() === name.toLowerCase()) continue;
      qty = parseAmount(lines[i]);
      if (qty != null) return qty;
    }
    return null;
  }

  function parseOfferItems(container) {
    const items = [];
    const buy = container.querySelector('button[data-type="buy"]');
    container.querySelectorAll("button").forEach((btn) => {
      if (btn === buy || btn.getAttribute("data-type") === "buy") return;
      const name =
        btn.querySelector("h3")?.textContent?.trim() ||
        btn.querySelector("img[alt]")?.getAttribute("alt")?.trim();
      if (!name) return;
      items.push({ name, qty: parseItemQty(btn, name) });
    });
    return items;
  }

  function parseGemPackGems(container) {
    const qtyEl = container.querySelector(
      '[class*="SingleItemCard"] span[class*="Title_b12f4"]'
    );
    return parseAmount(qtyEl?.textContent);
  }

  function parseOffer(container) {
    const title =
      container.getAttribute("data-offer-title") ||
      container.querySelector("h3")?.textContent?.trim() ||
      "";
    const priceParsed = parsePrice(
      container.querySelector('button[data-type="buy"]')
    );
    const locked = resolveStoreCheckoutPrice(container, priceParsed);
    const price = locked.amount;
    const currency = locked.currency;
    const items = parseOfferItems(container);
    let gemGems = null;
    if (isGemPackTitle(title)) {
      gemGems = parseGemPackGems(container);
    }
    return { title, price, currency, items, gemGems, el: container };
  }

  function chainOfferSection(container) {
    return (
      container.closest('[class*="ChainOfferSection"]') ||
      container.closest('[data-testid="chain-offer-carousel"]')
    );
  }

  function parseChainPrice(container) {
    const buy = container.querySelector('button[data-type="buy"]');
    if (buy) return parsePrice(buy);
    const purchasable = container.querySelector(
      'button[class*="ClaimButton"][class*="PurchasableItem"]'
    );
    if (purchasable) return parsePrice(purchasable);
    if (
      container.querySelector(
        'button[class*="ClaimButton"][class*="FreeItem"]'
      )
    ) {
      const section = chainOfferSection(container) || document;
      const ref =
        section.querySelector('button[data-type="buy"]') ||
        section.querySelector(
          'button[class*="ClaimButton"][class*="PurchasableItem"]'
        );
      const refPrice = ref ? parsePrice(ref) : null;
      return { amount: 0, currency: refPrice?.currency ?? "" };
    }
    return null;
  }

  function findChainOfferCards() {
    const carousel = document.querySelector(
      '[data-testid="chain-offer-carousel"]'
    );
    if (!carousel) return [];
    return [
      ...carousel.querySelectorAll('[class*="CardContent"]'),
    ]
      .map((content) => content.parentElement)
      .filter((card) => card?.querySelector('[class*="CardContent"]'));
  }

  function parseChainOffer(cardEl) {
    const step = cardEl
      .querySelector('[class*="ChainNumber"] [class*="_Text_"]')
      ?.textContent?.trim();
    const title = step ? `Chain step ${step}` : "Chain offer";
    const priceParsed = parseChainPrice(cardEl);
    const locked = resolveStoreCheckoutPrice(cardEl, priceParsed);
    const price = locked.amount;
    const currency = locked.currency;
    const content =
      cardEl.querySelector('[class*="CardContent"]') || cardEl;
    const items = parseOfferItems(content);
    const isFree = price === 0;
    return { title, price, currency, items, gemGems: null, el: cardEl, isFree };
  }

  function hasKnownTraderItem(offer) {
    return offer.items.some((it) => lookupGemPrice(it.name) != null);
  }

  function totalGemValue(offer) {
    if (!offer.items.length) {
      return { gems: null, partial: false, unknown: [], lines: [] };
    }
    let total = 0;
    const unknown = [];
    const lines = [];
    for (const it of offer.items) {
      const row = lookupGemPrice(it.name);
      const excluded = row != null && !isItemValueEnabled(it.name);
      const v = gemValueForItem(it.name, it.qty);
      const line = { name: it.name, qty: it.qty, gems: v, trader: row, excluded };
      lines.push(line);
      if (v == null) unknown.push(it.name);
      else total += v;
    }
    if (unknown.length && total === 0) {
      return { gems: null, partial: false, unknown, lines };
    }
    return { gems: total, partial: unknown.length > 0, unknown, lines };
  }

  function formatOfferQty(qty) {
    if (qty == null) return "—";
    if (qty >= 1_000_000) {
      const m = qty / 1_000_000;
      return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, "")}M`;
    }
    return qty.toLocaleString();
  }

  function formatCompactCount(n) {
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

  function normalizeGemIconSrc(raw) {
    const src = String(raw || "").trim();
    if (!src || !/coc_icon_gem/i.test(src)) return "";
    try {
      const url = new URL(src, location.href);
      if (url.origin !== location.origin) return "";
      return `${url.pathname}${url.search}`;
    } catch {
      return src.startsWith("/") && /coc_icon_gem/i.test(src) ? src : "";
    }
  }

  function parseGemIconSrcFromPage() {
    for (const sel of GEM_ICON_IMG_SELECTORS) {
      const img = document.querySelector(sel);
      if (!img) continue;
      const resolved = normalizeGemIconSrc(
        img.currentSrc || img.getAttribute("src") || ""
      );
      if (resolved) return resolved;
    }
    return "";
  }

  function syncGemIconImages() {
    if (!gemIconSrc) return;
    document.querySelectorAll(`img.${GEM_ICON_CLASS}`).forEach((img) => {
      if (img.getAttribute("src") !== gemIconSrc) {
        img.setAttribute("src", gemIconSrc);
      }
      img.removeAttribute(GEM_ICON_PENDING_ATTR);
    });
  }

  function ensureGemIconSrc() {
    const next = parseGemIconSrcFromPage();
    if (!next) return false;
    if (next !== gemIconSrc) {
      gemIconSrc = next;
      syncGemIconImages();
    }
    return true;
  }

  function gemIconHtml(sizePx = 16, extraClass = "") {
    ensureGemIconSrc();
    const cls = extraClass ? `${GEM_ICON_CLASS} ${extraClass}` : GEM_ICON_CLASS;
    const sizeAttr =
      sizePx !== 16 ? ` style="--clashvalue-gem-icon-size:${sizePx}px"` : "";
    const pending = gemIconSrc ? "" : ` ${GEM_ICON_PENDING_ATTR}="1"`;
    const srcAttr = gemIconSrc
      ? ` src="${escapeHtml(gemIconSrc)}"`
      : ' src=""';
    return `<img class="${cls}"${sizeAttr}${pending}${srcAttr} alt="" width="${sizePx}" height="${sizePx}" decoding="async" aria-hidden="true">`;
  }

  function gemsWithIconHtml(amountText, sizePx = 14) {
    return `<span class="clashvalue-gems-with-icon">${escapeHtml(amountText)} ${gemIconHtml(sizePx)}</span>`;
  }

  function formatTraderRateHtml(row, itemKey) {
    if (!row) return "";
    const rate = `${escapeHtml(formatCompactCount(row.gem_price))} ${gemIconHtml(
      12
    )} / ${escapeHtml(formatCompactCount(row.quantity))}`;
    if (itemKey && NOT_IN_TRADER_KEYS.has(itemKey)) return rate;
    return `${rate} in Trader`;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function findBaseline(offers) {
    const packs = offers.filter((o) => isGemPackTitle(o.title) && o.gemGems && o.price);
    if (!packs.length) return null;
    packs.sort((a, b) => b.gemGems - a.gemGems);
    const top = packs[0];
    return {
      title: top.title,
      gems: top.gemGems,
      price: top.price,
      currency: top.currency,
      rate: top.gemGems / top.price
    };
  }

  function baselineRateForDisplay(baseline) {
    const storeCode = getEffectiveStoreCode();
    const targetCode = getEffectiveTargetCode();
    if (conversionEnabled()) {
      const convertedPrice = convertAmount(baseline.price, storeCode, targetCode);
      if (convertedPrice != null && convertedPrice > 0) {
        return { rate: baseline.gems / convertedPrice, unit: targetCode };
      }
      if (ratesFetchPromise) return { rate: null, unit: targetCode };
    }
    return {
      rate: baseline.rate,
      unit: baseline.currency || storeCode || "unit"
    };
  }

  function ensureMaterialSymbolsFont() {
    if (document.getElementById(MATERIAL_SYMBOLS_LINK_ID)) return;
    const link = document.createElement("link");
    link.id = MATERIAL_SYMBOLS_LINK_ID;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=settings,currency_exchange";
    document.head.appendChild(link);
  }

  function ensureStyles() {
    let style = document.getElementById(ROOT_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = ROOT_ID;
      document.head.appendChild(style);
    }
    style.textContent = `
      [data-offer-id] {
        position: relative;
      }
      [data-offer-id] > a > :first-child,
      [data-testid="chain-offer-carousel"] [class*="CardContent"] {
        position: relative;
      }
      .${BADGE_CLASS} {
        position: absolute;
        top: 10px;
        right: 10px;
        z-index: 50;
        pointer-events: auto;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 28px;
        max-width: calc(100% - 20px);
        padding: 1px 10px 2px;
        border: 1px solid #000;
        border-radius: 8px;
        box-shadow: rgba(0, 0, 0, 0.48) 0 2px 4px;
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-weight: 500;
        font-size: 12px;
        line-height: 1.35;
        letter-spacing: normal;
        color: #fff;
        white-space: nowrap;
        overflow: hidden;
        isolation: isolate;
        transform: translateZ(0);
      }
      .${BADGE_CLASS}::before {
        content: "";
        position: absolute;
        top: 3px;
        right: 3px;
        left: 3px;
        height: 11px;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.14);
        z-index: -1;
      }
      .${BADGE_CLASS}::after {
        content: "";
        position: absolute;
        border-radius: inherit;
        box-shadow: rgba(0, 0, 0, 0.3) 0 -3px inset,
          rgba(255, 255, 255, 0.24) 0 2px inset;
        inset: -1px;
        pointer-events: none;
      }
      .${BADGE_CLASS}[data-tier="great"] {
        background-image: linear-gradient(
            rgba(100, 220, 120, 0) 58%,
            rgba(100, 220, 120, 0.2) 94%
          ),
          linear-gradient(rgb(88, 184, 72), rgb(34, 108, 42));
      }
      .${BADGE_CLASS}[data-tier="good"] {
        background-image: linear-gradient(
            rgba(33, 218, 254, 0) 58%,
            rgba(33, 218, 254, 0.19) 94%
          ),
          linear-gradient(rgb(1, 176, 208), rgb(8, 90, 119));
      }
      .${BADGE_CLASS}[data-tier="fair"] {
        background-image: linear-gradient(
            rgba(239, 173, 21, 0) 58%,
            rgba(239, 173, 21, 0.19) 94%
          ),
          linear-gradient(rgb(239, 173, 21), rgb(190, 96, 9));
      }
      .${BADGE_CLASS}[data-tier="poor"] {
        background-image: linear-gradient(
            rgba(255, 90, 90, 0) 58%,
            rgba(255, 90, 90, 0.19) 94%
          ),
          linear-gradient(rgb(220, 60, 55), rgb(140, 28, 24));
      }
      .${BADGE_CLASS}:focus-visible {
        outline: 2px solid rgba(255, 255, 255, 0.85);
        outline-offset: 2px;
      }
      ${MODAL_ROOTS} {
        position: fixed;
        inset: 0;
        z-index: 2147483646;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: SupercellText-Regular, system-ui, sans-serif;
        color: rgb(25, 25, 25);
      }
      #${MODAL_ROOT_ID}[hidden],
      #${SETTINGS_MODAL_ROOT_ID}[hidden] {
        display: none !important;
      }
      ${MODAL_ROOTS} .clashvalue-modal__overlay {
        position: absolute;
        inset: 0;
        background: radial-gradient(
          50% 50% at 50% 50%,
          rgba(0, 0, 0, 0) 0%,
          rgba(0, 0, 0, 0.25) 51%,
          rgba(0, 0, 0, 0.45) 100%
        );
        background-color: rgba(0, 0, 0, 0.35);
      }
      ${MODAL_ROOTS} .clashvalue-modal__panel {
        position: relative;
        width: min(400px, calc(100vw - 32px));
        max-height: min(85vh, 640px);
        overflow: auto;
        background: rgb(255, 255, 255);
        border-radius: 0;
        box-shadow: rgba(0, 0, 0, 0.35) 0 12px 40px;
      }
      #${SETTINGS_MODAL_ROOT_ID} .clashvalue-modal__panel {
        width: min(460px, calc(100vw - 32px));
      }
      ${MODAL_ROOTS} .clashvalue-modal__header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 20px 20px 12px;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      }
      ${MODAL_ROOTS} .clashvalue-modal__title {
        margin: 0;
        font-family: SupercellHeadline-Bold, Clash, system-ui, sans-serif;
        font-size: 22px;
        line-height: 1.2;
        font-weight: 700;
        color: rgb(25, 25, 25);
      }
      ${MODAL_ROOTS} .clashvalue-modal__title--with-icon {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .${GEM_ICON_CLASS} {
        width: var(--clashvalue-gem-icon-size, 16px);
        height: var(--clashvalue-gem-icon-size, 16px);
        object-fit: contain;
        flex-shrink: 0;
        vertical-align: middle;
      }
      .${GEM_ICON_CLASS}[${GEM_ICON_PENDING_ATTR}="1"] {
        visibility: hidden;
      }
      .clashvalue-gems-with-icon {
        display: inline-flex;
        align-items: center;
        justify-content: flex-end;
        gap: 5px;
        white-space: nowrap;
      }
      ${MODAL_ROOTS} .clashvalue-modal__close {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        padding: 0;
        border: 0;
        background: transparent;
        color: rgb(25, 25, 25);
        cursor: pointer;
      }
      ${MODAL_ROOTS} .clashvalue-modal__close:hover {
        opacity: 0.7;
      }
      ${MODAL_ROOTS} .clashvalue-modal__baseline {
        margin: 0 16px 12px;
        padding: 12px 14px;
        border: 2px solid rgb(85, 75, 73);
        border-radius: 8px;
        background: rgb(58, 51, 50);
        color: rgb(255, 255, 255);
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-size: 13px;
        line-height: 1.45;
        box-shadow: rgba(0, 0, 0, 0.15) 0 8px 24px -12px;
      }
      ${MODAL_ROOTS} .clashvalue-modal__baseline strong {
        display: block;
        margin-bottom: 4px;
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        opacity: 0.85;
      }
      ${MODAL_ROOTS} .clashvalue-modal__list {
        list-style: none;
        margin: 0;
        padding: 0 16px;
      }
      ${MODAL_ROOTS} .clashvalue-modal__row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 4px 12px;
        padding: 12px 0;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08);
        font-size: 14px;
        line-height: 1.35;
      }
      ${MODAL_ROOTS} .clashvalue-modal__row-name {
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-weight: 500;
      }
      ${MODAL_ROOTS} .clashvalue-modal__row-meta {
        grid-column: 1 / -1;
        font-size: 12px;
        color: rgb(110, 110, 110);
      }
      ${MODAL_ROOTS} .clashvalue-modal__row-gems {
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-weight: 500;
        text-align: right;
        white-space: nowrap;
      }
      ${MODAL_ROOTS} .clashvalue-modal__row-gems .clashvalue-gems-with-icon {
        justify-content: flex-end;
      }
      ${MODAL_ROOTS} .clashvalue-modal__baseline .clashvalue-gems-with-icon,
      ${MODAL_ROOTS} .clashvalue-modal__summary .clashvalue-gems-with-icon {
        justify-content: flex-start;
        display: inline-flex;
      }
      ${MODAL_ROOTS} .clashvalue-modal__row-gems--unknown {
        color: rgb(160, 160, 160);
      }
      ${MODAL_ROOTS} .clashvalue-modal__unknown,
      ${MODAL_ROOTS} .clashvalue-modal__manual-note {
        margin: 8px 16px 0;
        font-size: 12px;
        color: rgb(120, 120, 120);
        line-height: 1.4;
      }
      ${MODAL_ROOTS} .clashvalue-modal__summary {
        margin: 16px;
        padding: 14px;
        border-radius: 12px;
        background: rgb(0, 0, 0);
        color: rgb(255, 255, 255);
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        box-shadow: rgb(77, 77, 77) 0 3px 0 0 inset;
      }
      ${MODAL_ROOTS} .clashvalue-modal__summary-row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
      }
      ${MODAL_ROOTS} .clashvalue-modal__summary-row + .clashvalue-modal__summary-row {
        margin-top: 6px;
      }
      ${MODAL_ROOTS} .clashvalue-modal__pct[data-tier="great"] {
        color: rgb(100, 220, 120);
      }
      ${MODAL_ROOTS} .clashvalue-modal__pct[data-tier="good"] {
        color: rgb(33, 218, 254);
      }
      ${MODAL_ROOTS} .clashvalue-modal__pct[data-tier="fair"] {
        color: rgb(239, 173, 21);
      }
      ${MODAL_ROOTS} .clashvalue-modal__pct[data-tier="poor"] {
        color: rgb(255, 130, 120);
      }
      #${TOOLTIP_EL_ID} {
        position: fixed;
        z-index: 2147483647;
        max-width: min(320px, calc(100vw - 24px));
        padding: 6px 10px;
        border: 1px solid rgba(0, 0, 0, 0.75);
        border-radius: 8px;
        box-shadow: rgba(0, 0, 0, 0.35) 0 4px 14px;
        background: rgb(40, 38, 36);
        color: rgb(255, 255, 255);
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-size: 12px;
        line-height: 1.4;
        font-weight: 500;
        pointer-events: none;
        white-space: normal;
        text-align: center;
      }
      #${TOOLTIP_EL_ID}[hidden] {
        display: none !important;
      }
      #${SETTINGS_BAR_ID} {
        position: fixed;
        top: 12px;
        left: 12px;
        z-index: 2147483645;
        display: flex;
        align-items: stretch;
        max-width: min(260px, calc(100vw - 24px));
        border: 1px solid #000;
        border-radius: 8px;
        box-shadow: rgba(0, 0, 0, 0.48) 0 2px 4px;
        isolation: isolate;
        transform: translateZ(0);
        background-image: linear-gradient(
            rgba(33, 218, 254, 0) 58%,
            rgba(33, 218, 254, 0.19) 94%
          ),
          linear-gradient(rgb(1, 176, 208), rgb(8, 90, 119));
      }
      #${SETTINGS_BAR_ID}::before {
        content: "";
        position: absolute;
        top: 3px;
        right: 3px;
        left: 3px;
        height: 11px;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.14);
        z-index: -1;
        pointer-events: none;
      }
      #${SETTINGS_BAR_ID}::after {
        content: "";
        position: absolute;
        border-radius: inherit;
        box-shadow: rgba(0, 0, 0, 0.3) 0 -3px inset,
          rgba(255, 255, 255, 0.24) 0 2px inset;
        inset: -1px;
        pointer-events: none;
      }
      #${SETTINGS_BTN_ID} {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 36px;
        padding: 2px 10px 4px 10px;
        border: none;
        border-radius: 8px 0 0 8px;
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-weight: 500;
        font-size: 13px;
        line-height: 1.35;
        color: #fff;
        cursor: pointer;
        background: transparent;
      }
      #${SETTINGS_BTN_ID}:focus-visible {
        outline: 2px solid rgba(255, 255, 255, 0.85);
        outline-offset: -2px;
        z-index: 1;
      }
      #${SETTINGS_BTN_ID}[data-muted="1"] {
        opacity: 0.92;
      }
      #${CONVERSION_TOGGLE_ID} {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 34px;
        min-height: 36px;
        padding: 0;
        border: none;
        border-left: 1px solid rgba(0, 0, 0, 0.32);
        border-radius: 0 8px 8px 0;
        color: #fff;
        cursor: pointer;
        background: transparent;
      }
      #${CONVERSION_TOGGLE_ID}:focus-visible {
        outline: 2px solid rgba(255, 255, 255, 0.85);
        outline-offset: -2px;
        z-index: 1;
      }
      #${CONVERSION_TOGGLE_ID}[aria-pressed="false"] {
        opacity: 0.55;
      }
      #${CONVERSION_TOGGLE_ID}[aria-disabled="true"] {
        opacity: 0.35;
        cursor: default;
      }
      #${CONVERSION_TOGGLE_ID} .material-symbols-outlined {
        font-family: "Material Symbols Outlined";
        font-weight: normal;
        font-style: normal;
        font-size: 18px;
        line-height: 1;
        font-variation-settings: "FILL" 0, "wght" 400, "GRAD" 0, "opsz" 24;
      }
      #${SETTINGS_BTN_ID} .clashvalue-settings-btn__icon.material-symbols-outlined {
        flex-shrink: 0;
        font-family: "Material Symbols Outlined";
        font-weight: normal;
        font-style: normal;
        font-size: 20px;
        line-height: 1;
        letter-spacing: normal;
        text-transform: none;
        display: inline-block;
        white-space: nowrap;
        word-wrap: normal;
        direction: ltr;
        -webkit-font-feature-settings: "liga";
        -webkit-font-smoothing: antialiased;
        font-variation-settings: "FILL" 0, "wght" 400, "GRAD" 0, "opsz" 24;
      }
      ${MODAL_ROOTS} .clashvalue-settings__intro {
        margin: 0 16px 12px;
        font-size: 13px;
        line-height: 1.45;
        color: rgb(90, 90, 90);
      }
      ${MODAL_ROOTS} .clashvalue-settings__section {
        margin: 0;
        padding: 8px 0 4px;
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: rgb(120, 120, 120);
      }
      ${MODAL_ROOTS} .clashvalue-settings__list {
        list-style: none;
        margin: 0;
        padding: 0 16px 8px;
      }
      ${MODAL_ROOTS} .clashvalue-settings__row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      }
      ${MODAL_ROOTS} .clashvalue-settings__row-body {
        min-width: 0;
        flex: 1;
      }
      ${MODAL_ROOTS} .clashvalue-settings__row--off .clashvalue-modal__row-name {
        color: rgb(150, 150, 150);
        text-decoration: line-through;
        text-decoration-color: rgba(0, 0, 0, 0.25);
      }
      ${MODAL_ROOTS} .clashvalue-settings__toggle {
        flex-shrink: 0;
        min-width: 52px;
        padding: 6px 10px;
        border: 1px solid #000;
        border-radius: 8px;
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-size: 12px;
        font-weight: 500;
        line-height: 1.2;
        color: #fff;
        cursor: pointer;
        box-shadow: rgba(0, 0, 0, 0.25) 0 2px 3px;
      }
      ${MODAL_ROOTS} .clashvalue-settings__toggle[aria-pressed="true"] {
        background: linear-gradient(rgb(88, 184, 72), rgb(34, 108, 42));
      }
      ${MODAL_ROOTS} .clashvalue-settings__toggle[aria-pressed="false"] {
        background: rgb(120, 120, 120);
        box-shadow: rgb(77, 77, 77) 0 2px 0 0 inset;
      }
      ${MODAL_ROOTS} .clashvalue-settings__row--currency {
        padding: 12px 0 8px;
        border-bottom: none;
      }
      ${MODAL_ROOTS} .clashvalue-settings__currency-note-row {
        display: block;
        padding: 0 0 12px;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      }
      ${MODAL_ROOTS} .clashvalue-settings__currency-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        width: 100%;
      }
      ${MODAL_ROOTS} .clashvalue-settings__currency-grid label {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        font-family: SupercellText-Medium, system-ui, sans-serif;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: rgb(100, 100, 100);
      }
      ${MODAL_ROOTS} .clashvalue-settings__currency-grid select {
        width: 100%;
        padding: 8px 8px;
        border-radius: 8px;
        border: 1px solid rgba(0, 0, 0, 0.22);
        background: rgb(255, 255, 255);
        color: rgb(25, 25, 25);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.25;
      }
      ${MODAL_ROOTS} .clashvalue-settings__currency-grid select:disabled {
        opacity: 0.55;
      }
      ${MODAL_ROOTS} .clashvalue-settings__currency-note {
        margin: 0;
        font-size: 11px;
        line-height: 1.35;
        color: rgb(110, 95, 75);
      }
      ${MODAL_ROOTS} .clashvalue-settings__details {
        margin: 0 16px 8px;
        font-size: 12px;
        line-height: 1.4;
        color: rgb(100, 100, 100);
      }
      ${MODAL_ROOTS} .clashvalue-settings__details summary {
        cursor: pointer;
        color: rgb(90, 90, 90);
        font-size: 12px;
      }
      ${MODAL_ROOTS} .clashvalue-settings__details p {
        margin: 6px 0 0;
      }
      ${MODAL_ROOTS} .clashvalue-modal__row-gems--excluded {
        color: rgb(160, 160, 160);
      }
      ${MODAL_ROOTS} .clashvalue-modal__row--excluded .clashvalue-modal__row-name {
        opacity: 0.65;
      }
    `;
  }

  function showModalRoot(root) {
    if (!root) return;
    root.hidden = false;
    root.removeAttribute("hidden");
  }

  function hideModalRoot(root) {
    if (!root) return;
    root.hidden = true;
  }

  function offerCacheKey(container) {
    return (
      container.getAttribute?.("data-offer-id") ||
      container.getAttribute?.("data-offer-title") ||
      container.id ||
      ""
    );
  }

  /** Buy button shows "In Bag" with no price after add-to-cart; keep last price from breakdown cache. */
  function applyCachedOfferPrice(offer) {
    if (offer.price != null) return;
    const key = offerCacheKey(offer.el);
    if (!key) return;
    const prev = offerDetails.get(key);
    if (prev?.price == null) return;
    offer.price = prev.price;
    offer.currency = prev.currency || offer.currency;
  }

  function resolveBadgeDetail(badge) {
    const fromWeak = badgeData.get(badge);
    if (fromWeak) return fromWeak;
    const id = badge.getAttribute("data-clashvalue-detail-id");
    return id ? offerDetails.get(id) : null;
  }

  function ensureModalRoot() {
    let root = document.getElementById(MODAL_ROOT_ID);
    if (root) return root;
    root = document.createElement("div");
    root.id = MODAL_ROOT_ID;
    hideModalRoot(root);
    root.innerHTML = `
      <div class="clashvalue-modal__overlay" data-clashvalue-close tabindex="-1"></div>
      <div class="clashvalue-modal__panel" role="dialog" aria-modal="true" aria-labelledby="clashvalue-modal-title" tabindex="-1">
        <div class="clashvalue-modal__header">
          <h2 class="clashvalue-modal__title clashvalue-modal__title--with-icon" id="clashvalue-modal-title">${gemIconHtml(26, "clashvalue-gem-icon--title")}<span></span></h2>
          <button type="button" class="clashvalue-modal__close" data-clashvalue-close aria-label="Close">
            <svg fill="currentColor" height="32" width="32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g clip-rule="evenodd" fill-rule="evenodd"><path d="M18.707 5.293a1 1 0 0 1 0 1.414l-12 12a1 1 0 0 1-1.414-1.414l12-12a1 1 0 0 1 1.414 0z"></path><path d="M5.293 5.293a1 1 0 0 1 1.414 0l12 12a1 1 0 0 1-1.414 1.414l-12-12a1 1 0 0 1 0-1.414z"></path></g></svg>
          </button>
        </div>
        <div class="clashvalue-modal__baseline"></div>
        <ul class="clashvalue-modal__list"></ul>
        <div class="clashvalue-modal__unknown"></div>
        <div class="clashvalue-modal__manual-note" hidden></div>
        <div class="clashvalue-modal__summary"></div>
      </div>
    `;
    document.body.appendChild(root);
    bindModalDismiss(root);
    return root;
  }

  function bindModalDismiss(root) {
    if (root.hasAttribute("data-clashvalue-dismiss-bound")) return;
    root.setAttribute("data-clashvalue-dismiss-bound", "1");
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-clashvalue-close]")) {
        e.preventDefault();
        closeAllModals();
      }
    });
  }

  function closeAllModals() {
    let anyOpen = false;
    for (const id of MODAL_IDS) {
      const root = document.getElementById(id);
      if (root && !root.hidden) {
        hideModalRoot(root);
        anyOpen = true;
      }
    }
    if (!anyOpen) return;
    document.body.style.overflow = "";
    if (modalKeyHandler) {
      document.removeEventListener("keydown", modalKeyHandler);
      modalKeyHandler = null;
    }
  }

  function armModalEscape() {
    if (modalKeyHandler) document.removeEventListener("keydown", modalKeyHandler);
    modalKeyHandler = (e) => {
      if (e.key === "Escape") closeAllModals();
    };
    document.addEventListener("keydown", modalKeyHandler);
  }

  let modalKeyHandler = null;

  function openModal(detail) {
    if (!detail) return;
    ensureModalRoot();
    const settings = document.getElementById(SETTINGS_MODAL_ROOT_ID);
    if (settings) hideModalRoot(settings);
    const root = document.getElementById(MODAL_ROOT_ID);
    const title = root.querySelector(".clashvalue-modal__title");
    const baselineEl = root.querySelector(".clashvalue-modal__baseline");
    const list = root.querySelector(".clashvalue-modal__list");
    const unknownEl = root.querySelector(".clashvalue-modal__unknown");
    const manualNoteEl = root.querySelector(".clashvalue-modal__manual-note");
    const summary = root.querySelector(".clashvalue-modal__summary");

    const titleText = title.querySelector("span") || title;
    titleText.textContent = detail.offerTitle || "Offer value";

    if (detail.baseline) {
      const b = detail.baseline;
      const money = formatMoneyPrice(b.price, b.currency);
      const { rate, unit } = baselineRateForDisplay(b);
      baselineEl.hidden = false;
      const rateHtml =
        rate != null
          ? ` (${gemsWithIconHtml(rate.toFixed(2), 12)} per ${escapeHtml(unit)}).`
          : "";
      baselineEl.innerHTML = `<strong>Gem pack baseline</strong><b>${escapeHtml(b.title)}</b> — ${gemsWithIconHtml(b.gems.toLocaleString(), 16)} for ${escapeHtml(money)}${rateHtml}`;
    } else {
      baselineEl.hidden = true;
      baselineEl.textContent = "";
    }

    list.innerHTML = "";
    let showManualNote = false;
    for (const line of detail.lines || []) {
      const itemKey = resolveItemKey(line.name);
      if (itemKey && NOT_IN_TRADER_KEYS.has(itemKey)) showManualNote = true;
      const li = document.createElement("li");
      li.className = line.excluded
        ? "clashvalue-modal__row clashvalue-modal__row--excluded"
        : "clashvalue-modal__row";
      let gemsCell;
      let gemsClass;
      if (line.excluded) {
        gemsCell = gemsWithIconHtml("0", 14);
        gemsClass = "clashvalue-modal__row-gems clashvalue-modal__row-gems--excluded";
      } else if (line.gems != null) {
        gemsCell = gemsWithIconHtml(Math.round(line.gems).toLocaleString(), 14);
        gemsClass = "clashvalue-modal__row-gems";
      } else {
        gemsCell = "Unknown";
        gemsClass = "clashvalue-modal__row-gems clashvalue-modal__row-gems--unknown";
      }
      let meta;
      if (line.excluded) {
        meta = `Qty ${escapeHtml(formatOfferQty(line.qty))} · Excluded in your settings (0 value)`;
      } else if (line.trader && line.gems != null) {
        meta = `Qty ${escapeHtml(formatOfferQty(line.qty))} · ${formatTraderRateHtml(line.trader, itemKey)}`;
      } else if (line.qty != null) {
        meta = `Qty ${escapeHtml(formatOfferQty(line.qty))}`;
      } else {
        meta = "";
      }
      li.innerHTML = `
        <span class="clashvalue-modal__row-name">${escapeHtml(line.name)}</span>
        <span class="${gemsClass}">${gemsCell}</span>
        ${meta ? `<span class="clashvalue-modal__row-meta">${meta}</span>` : ""}
      `;
      list.appendChild(li);
    }

    if (detail.partial && detail.unknown?.length) {
      unknownEl.hidden = false;
      unknownEl.textContent = `No trader price for: ${detail.unknown.join(", ")}. Total may be underestimated (~).`;
    } else {
      unknownEl.hidden = true;
      unknownEl.textContent = "";
    }

    if (manualNoteEl) {
      if (showManualNote) {
        manualNoteEl.hidden = false;
        manualNoteEl.textContent = MANUAL_TRADER_NOTE;
      } else {
        manualNoteEl.hidden = true;
        manualNoteEl.textContent = "";
      }
    }

    const suffix = detail.partial ? "~" : "";
    const totalGems = gemsWithIconHtml(
      `${Math.round(detail.totalGems).toLocaleString()}${suffix}`,
      16
    );
    const gemMoney = detail.baseline
      ? formatMoneyPrice(detail.totalGems / detail.baseline.rate, detail.baseline.currency)
      : "";
    const impliedMoney = gemMoney ? `${gemMoney}${suffix} trader value` : "";

    let pctRow = "";
    if (detail.isFree) {
      pctRow = `<div class="clashvalue-modal__summary-row"><span>Offer price</span><span>Free</span></div>`;
    } else if (detail.pct != null) {
      pctRow = `
        <div class="clashvalue-modal__summary-row"><span>Offer price</span><span>${escapeHtml(formatMoneyPrice(detail.price, detail.currency))}</span></div>
        <div class="clashvalue-modal__summary-row"><span>Value vs baseline</span><span class="clashvalue-modal__pct" data-tier="${escapeHtml(detail.tier)}">${formatPct(detail.pct)}${suffix}</span></div>
      `;
    }

    summary.innerHTML = `
      <div class="clashvalue-modal__summary-row"><span>Total gem value</span><span>${totalGems}</span></div>
      ${impliedMoney ? `<div class="clashvalue-modal__summary-row"><span>At baseline rate</span><span>${escapeHtml(impliedMoney)}</span></div>` : ""}
      ${pctRow}
    `;

    showModalRoot(root);
    document.body.style.overflow = "hidden";
    armModalEscape();
  }

  const SETTINGS_ITEM_SECTIONS = [
    { label: "Books", id: "books" },
    { label: "Potions", id: "potions" },
    { label: "Ores", id: "ores" },
    { label: "Resources", id: "resources" },
    { label: "Runes", id: "runes" },
    { label: "Misc", id: "misc" }
  ];

  const MISC_ITEM_KEY_ORDER = ["Wall Ring", "Shovel of Obstacles"];

  function settingsItemCategory(key) {
    if (key.startsWith("Book of ")) return "books";
    if (key.endsWith(" Potion")) return "potions";
    if (key.endsWith(" Ore")) return "ores";
    if (
      key === "Gold" ||
      key === "Elixir" ||
      key === "Dark Elixir" ||
      key === "Builder Gold" ||
      key === "Builder Elixir"
    )
      return "resources";
    if (key.startsWith("Rune of ")) return "runes";
    return "misc";
  }

  function settingsItemGroups() {
    const buckets = Object.fromEntries(SETTINGS_ITEM_SECTIONS.map((s) => [s.id, []]));
    for (const key of Object.keys(GEM_PRICES)) {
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
      keys: buckets[s.id]
    })).filter((g) => g.keys.length);
  }

  function renderSettingsCurrencySection(listEl) {
    const row = document.createElement("li");
    row.className = "clashvalue-settings__row clashvalue-settings__row--currency";
    row.innerHTML = `
      <div class="clashvalue-settings__currency-grid">
        <label>Store
          <select id="clashvalue-currency-store" data-clashvalue-currency-store></select>
        </label>
        <label>Show as
          <select id="clashvalue-currency-target" data-clashvalue-currency-target></select>
        </label>
      </div>
    `;
    listEl.appendChild(row);

    const noteRow = document.createElement("li");
    noteRow.className = "clashvalue-settings__currency-note-row";
    noteRow.innerHTML = `<p class="clashvalue-settings__currency-note">${escapeHtml(CURRENCY_CONVERSION_BUY_NOTE)}</p>`;
    listEl.appendChild(noteRow);
  }

  function renderSettingsItemList(listEl) {
    listEl.innerHTML = "";
    renderSettingsCurrencySection(listEl);
    for (const group of settingsItemGroups()) {
      const heading = document.createElement("li");
      heading.className = "clashvalue-settings__section";
      heading.textContent = group.label;
      listEl.appendChild(heading);

      for (const key of group.keys) {
        const row = GEM_PRICES[key];
        const enabled = !disabledItems.has(key);
        const li = document.createElement("li");
        li.className = enabled
          ? "clashvalue-settings__row"
          : "clashvalue-settings__row clashvalue-settings__row--off";
        li.innerHTML = `
          <div class="clashvalue-settings__row-body">
            <span class="clashvalue-modal__row-name">${escapeHtml(key)}</span>
            <span class="clashvalue-modal__row-meta">${formatTraderRateHtml(row, key)}</span>
          </div>
          <button type="button" class="clashvalue-settings__toggle" data-item-key="${escapeHtml(key)}" aria-pressed="${enabled ? "true" : "false"}">${enabled ? "On" : "Off"}</button>
        `;
        listEl.appendChild(li);
      }
    }
  }

  function ensureSettingsModalRoot() {
    let root = document.getElementById(SETTINGS_MODAL_ROOT_ID);
    if (root) return root;
    root = document.createElement("div");
    root.id = SETTINGS_MODAL_ROOT_ID;
    hideModalRoot(root);
    root.innerHTML = `
      <div class="clashvalue-modal__overlay" data-clashvalue-close tabindex="-1"></div>
      <div class="clashvalue-modal__panel" role="dialog" aria-modal="true" aria-labelledby="clashvalue-settings-modal-title" tabindex="-1">
        <div class="clashvalue-modal__header">
          <h2 class="clashvalue-modal__title clashvalue-modal__title--with-icon" id="clashvalue-settings-modal-title">${gemIconHtml(26, "clashvalue-gem-icon--title")}<span>Item values</span></h2>
          <button type="button" class="clashvalue-modal__close" data-clashvalue-close aria-label="Close">
            <svg fill="currentColor" height="32" width="32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g clip-rule="evenodd" fill-rule="evenodd"><path d="M18.707 5.293a1 1 0 0 1 0 1.414l-12 12a1 1 0 0 1-1.414-1.414l12-12a1 1 0 0 1 1.414 0z"></path><path d="M5.293 5.293a1 1 0 0 1 1.414 0l12 12a1 1 0 0 1-1.414 1.414l-12-12a1 1 0 0 1 0-1.414z"></path></g></svg>
          </button>
        </div>
        <ul class="clashvalue-settings__list"></ul>
        <details class="clashvalue-settings__details">
          <summary>Trader notes</summary>
          <p>${escapeHtml(MANUAL_TRADER_NOTE)} Off items = ${gemsWithIconHtml("0", 12)} on badges.</p>
        </details>
        <div class="clashvalue-modal__summary">
          <div class="clashvalue-modal__summary-row"><span>Items valued</span><span data-clashvalue-enabled-count></span></div>
          <div class="clashvalue-modal__summary-row"><span>Excluded (0 value)</span><span data-clashvalue-disabled-count></span></div>
        </div>
      </div>
    `;
    document.body.appendChild(root);
    bindModalDismiss(root);
    root.addEventListener("change", (e) => {
      const storeSel = e.target.closest("[data-clashvalue-currency-store]");
      if (storeSel) {
        setCurrencyPreference("store", storeSel.value || null);
        return;
      }
      const targetSel = e.target.closest("[data-clashvalue-currency-target]");
      if (targetSel) {
        setCurrencyPreference("target", targetSel.value || null);
      }
    });
    root.addEventListener("click", (e) => {
      const btn = e.target.closest(".clashvalue-settings__toggle");
      if (!btn) return;
      const key = btn.getAttribute("data-item-key");
      if (!key) return;
      const next = btn.getAttribute("aria-pressed") !== "true";
      setItemValueEnabled(key, next);
      btn.setAttribute("aria-pressed", next ? "true" : "false");
      btn.textContent = next ? "On" : "Off";
      const row = btn.closest(".clashvalue-settings__row");
      row?.classList.toggle("clashvalue-settings__row--off", !next);
      updateSettingsModalCounts(root);
    });
    return root;
  }

  function updateSettingsModalCounts(root) {
    const total = Object.keys(GEM_PRICES).length;
    const off = disabledItems.size;
    root.querySelector("[data-clashvalue-enabled-count]").textContent =
      String(total - off);
    root.querySelector("[data-clashvalue-disabled-count]").textContent =
      String(off);
  }

  const SETTINGS_BTN_ICON_HTML = `<span class="clashvalue-settings-btn__icon material-symbols-outlined" aria-hidden="true">settings</span>`;

  function updateSettingsButtonLabel() {
    const btn = document.getElementById(SETTINGS_BTN_ID);
    if (!btn) return;
    const off = disabledItems.size;
    const label = btn.querySelector(".clashvalue-settings-btn__label");
    if (label) label.textContent = "ClashValue";
    btn.setAttribute("data-muted", off ? "1" : "0");
    setInstantTooltip(
      btn,
      off
        ? `${off} item type(s) excluded from gem value — click to edit`
        : "ClashValue item settings"
    );
    updateConversionToggle();
  }

  function updateConversionToggle() {
    const toggle = document.getElementById(CONVERSION_TOGGLE_ID);
    if (!toggle) return;
    const configured = conversionConfigured();
    const on = conversionEnabled();
    toggle.setAttribute("aria-pressed", on ? "true" : "false");
    toggle.setAttribute("aria-disabled", configured ? "false" : "true");
    toggle.disabled = !configured;
    const target = getEffectiveTargetCode();
    const store = getEffectiveStoreCode();
    if (!configured) {
      setInstantTooltip(
        toggle,
        "Set Show as to another currency in Item values to enable conversion"
      );
    } else if (on) {
      setInstantTooltip(
        toggle,
        `Conversion on (${store} → ${target}). Click to use store prices for buying.`
      );
    } else {
      setInstantTooltip(
        toggle,
        `Conversion off. Click to show prices in ${target}.`
      );
    }
  }

  function openSettingsModal() {
    ensureSettingsModalRoot();
    const breakdown = document.getElementById(MODAL_ROOT_ID);
    if (breakdown) hideModalRoot(breakdown);
    const root = document.getElementById(SETTINGS_MODAL_ROOT_ID);
    const list = root.querySelector(".clashvalue-settings__list");
    renderSettingsItemList(list);
    updateSettingsCurrencyRows(root);
    ensureCurrencyBootstrap().then(() => {
      updateSettingsCurrencyRows(root);
      return ensureExchangeRates(getEffectiveStoreCode());
    });
    updateSettingsModalCounts(root);
    showModalRoot(root);
    document.body.style.overflow = "hidden";
    armModalEscape();
  }

  function ensureSettingsBar() {
    let bar = document.getElementById(SETTINGS_BAR_ID);
    if (!bar) {
      bar = document.createElement("div");
      bar.id = SETTINGS_BAR_ID;
      document.body.appendChild(bar);
    }
    return bar;
  }

  function ensureSettingsButton() {
    ensureMaterialSymbolsFont();
    ensureStyles();
    const bar = ensureSettingsBar();
    let btn = document.getElementById(SETTINGS_BTN_ID);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = SETTINGS_BTN_ID;
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSettingsModal();
      });
      bar.appendChild(btn);
    } else if (btn.parentElement !== bar) {
      bar.appendChild(btn);
    }
    if (!btn.querySelector(".material-symbols-outlined")) {
      btn.innerHTML = `${SETTINGS_BTN_ICON_HTML}<span class="clashvalue-settings-btn__label">ClashValue</span>`;
    }
    let toggle = document.getElementById(CONVERSION_TOGGLE_ID);
    if (!toggle) {
      toggle = document.createElement("button");
      toggle.type = "button";
      toggle.id = CONVERSION_TOGGLE_ID;
      toggle.setAttribute("aria-label", "Toggle currency conversion");
      toggle.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">currency_exchange</span>`;
      toggle.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!conversionConfigured()) return;
        setConversionSuppressed(conversionEnabled());
      });
      bar.appendChild(toggle);
    } else if (toggle.parentElement !== bar) {
      bar.appendChild(toggle);
    }
    updateSettingsButtonLabel();
  }

  function handleBadgeActivate(badge, e) {
    if (!badge) return;
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const detail = resolveBadgeDetail(badge);
    if (detail) openModal(detail);
  }

  function initBadgeInteraction() {
    ensureModalRoot();
    if (badgeClickHandler) {
      document.removeEventListener("click", badgeClickHandler, true);
    }
    if (badgeKeydownHandler) {
      document.removeEventListener("keydown", badgeKeydownHandler, true);
    }
    badgeClickHandler = (e) => {
      const badge = e.target.closest?.(`.${BADGE_CLASS}`);
      if (!badge) return;
      handleBadgeActivate(badge, e);
    };
    badgeKeydownHandler = (e) => {
      const badge = e.target.closest?.(`.${BADGE_CLASS}`);
      if (!badge) return;
      if (e.key === "Enter" || e.key === " ") {
        handleBadgeActivate(badge, e);
      }
    };
    document.addEventListener("click", badgeClickHandler, true);
    document.addEventListener("keydown", badgeKeydownHandler, true);
  }

  function tierForPct(pct) {
    if (pct >= 130) return "great";
    if (pct >= 101) return "fair";
    if (pct < 100) return "poor";
    return "fair";
  }

  function formatPct(pct) {
    return `${pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%`;
  }

  function formatGemsShort(n) {
    const v = Math.round(n);
    if (v >= 10000) return `${Math.round(v / 1000)}k`;
    if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, "")}k`;
    return v.toLocaleString();
  }

  function formatMoneyPrice(amount, currencySymbol) {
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

  function badgeHost(container) {
    if (container.hasAttribute("data-offer-id")) return container;
    const content = container.querySelector('[class*="CardContent"]');
    if (content) return content;
    const link = container.querySelector(":scope > a");
    if (link) return link.firstElementChild || link;
    return container;
  }

  function setBadge(container, text, tier, title, detail) {
    const host = badgeHost(container);
    const badges = [...container.querySelectorAll(`.${BADGE_CLASS}`)];
    let badge = badges[0];
    badges.slice(1).forEach((b) => b.remove());
    if (!badge) {
      badge = document.createElement("div");
      badge.className = BADGE_CLASS;
      badge.setAttribute("role", "button");
      badge.setAttribute("tabindex", "0");
      badge.setAttribute("aria-haspopup", "dialog");
      host.appendChild(badge);
    } else if (badge.parentElement !== host) {
      host.appendChild(badge);
    }
    badge.textContent = text;
    badge.setAttribute("data-tier", tier);
    badge.setAttribute("aria-label", title ? `${text}. ${title}. Click for breakdown.` : `${text}. Click for breakdown.`);
    setInstantTooltip(
      badge,
      title ? `${title} (click for breakdown)` : ""
    );
    if (detail) {
      const cacheKey = offerCacheKey(container);
      if (cacheKey) {
        offerDetails.set(cacheKey, detail);
        badge.setAttribute("data-clashvalue-detail-id", cacheKey);
      }
      badgeData.set(badge, detail);
    } else {
      badge.removeAttribute("data-clashvalue-detail-id");
      badgeData.delete(badge);
    }
  }

  function removeBadge(container) {
    container.querySelectorAll(`.${BADGE_CLASS}`).forEach((b) => b.remove());
    container.removeAttribute(BASELINE_ATTR);
  }

  function buildBadgeDetail(offer, baseline, val, pct, tier) {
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
            rate: baseline.rate
          }
        : null,
      lines: val.lines,
      unknown: val.unknown,
      partial: val.partial,
      totalGems: val.gems,
      pct,
      tier
    };
  }

  function annotateOffer(offer, baseline) {
    applyCachedOfferPrice(offer);

    if (!hasKnownTraderItem(offer)) {
      removeBadge(offer.el);
      return;
    }

    const val = totalGemValue(offer);
    if (!baseline || val.gems == null) {
      removeBadge(offer.el);
      return;
    }
    if (Math.round(val.gems) === 0) {
      removeBadge(offer.el);
      return;
    }

    if (offer.isFree || offer.price === 0) {
      const suffix = val.partial ? "~" : "";
      const gemsFull = `${Math.round(val.gems).toLocaleString()}${suffix}`;
      const gemLabel = `${formatGemsShort(val.gems)}${suffix} gem`;
      const gemMoney = val.gems / baseline.rate;
      const moneyLabel = `${formatMoneyPrice(gemMoney, baseline.currency)}${suffix}`;
      const tooltip = val.partial
        ? `Free step · partial value (unknown: ${val.unknown.join(", ")}) · ${gemsFull} gems (~${moneyLabel})`
        : `Free step · ${gemsFull} trader gems (~${moneyLabel} at ${baseline.title} rate)`;
      setBadge(
        offer.el,
        `Free · ${gemLabel} · ${moneyLabel}`,
        "great",
        tooltip,
        buildBadgeDetail(offer, baseline, val, null, "great")
      );
      return;
    }

    if (offer.price == null) {
      if (offer.el.querySelector(`.${BADGE_CLASS}`)) return;
      removeBadge(offer.el);
      return;
    }

    const pct = (val.gems / offer.price / baseline.rate) * 100;
    const suffix = val.partial ? "~" : "";
    const gemsFull = `${Math.round(val.gems).toLocaleString()}${suffix}`;
    const gemLabel = `${formatGemsShort(val.gems)}${suffix} gem`;
    const gemMoney = val.gems / baseline.rate;
    const moneyLabel = `${formatMoneyPrice(gemMoney, baseline.currency)}${suffix}`;
    const tier = tierForPct(pct);
    const tooltip = val.partial
      ? `Partial value (unknown: ${val.unknown.join(", ")}) · ${gemsFull} gems (~${moneyLabel} at ${baseline.title} rate) · vs ${baseline.title}`
      : `${gemsFull} trader gems (~${moneyLabel} at ${baseline.title} rate) · vs ${baseline.title} (${baseline.gems.toLocaleString()} gems)`;
    setBadge(
      offer.el,
      `${formatPct(pct)} · ${gemLabel} · ${moneyLabel}`,
      tier,
      tooltip,
      buildBadgeDetail(offer, baseline, val, pct, tier)
    );
  }

  let runInFlight = null;
  let runQueued = false;
  let suppressMutationRun = false;

  async function run() {
    if (runInFlight) {
      runQueued = true;
      return runInFlight;
    }
    runInFlight = (async () => {
      suppressMutationRun = true;
      ensureStyles();
      ensureGemIconSrc();
      const containers = [...document.querySelectorAll("[data-offer-id]")];
      const chainCards = findChainOfferCards();
      if (!containers.length && !chainCards.length) return;

      const offers = containers.map(parseOffer);
      const chainOffers = chainCards.map(parseChainOffer);
      refreshDetectedStoreSymbol(offers, chainOffers);
      await ensureExchangeRates(getEffectiveStoreCode());

      const baseline = findBaseline(offers);

      for (const offer of offers) {
        annotateOffer(offer, baseline);
      }
      for (const offer of chainOffers) {
        annotateOffer(offer, baseline);
      }
      syncStorePriceLabels(offers, chainOffers);

      document.documentElement.setAttribute(
        "data-clashvalue-ref",
        baseline ? `${baseline.title}:${baseline.gems}` : "none"
      );
    })().finally(() => {
      suppressMutationRun = false;
      runInFlight = null;
      if (runQueued) {
        runQueued = false;
        run();
      }
    });
    return runInFlight;
  }

  let scheduled = null;
  function scheduleRun() {
    if (scheduled) clearTimeout(scheduled);
    scheduled = setTimeout(() => {
      scheduled = null;
      run();
    }, 120);
  }

  function resetPoisonedPriceLocks() {
    try {
      if (localStorage.getItem(PRICE_LOCK_RESET_KEY) === "1") return;
      document.querySelectorAll(`[${STORE_AMOUNT_ATTR}]`).forEach((el) => {
        el.removeAttribute(STORE_AMOUNT_ATTR);
        el.removeAttribute(STORE_CURRENCY_ATTR);
      });
      localStorage.setItem(PRICE_LOCK_RESET_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  function boot() {
    resetPoisonedPriceLocks();
    ensureGemIconSrc();
    initBadgeInteraction();
    initInstantTooltips();
    ensureSettingsButton();
    ensureCurrencyBootstrap().then(() => run());
    [500, 1500, 4000].forEach((ms) => setTimeout(() => run(), ms));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  const obs = new MutationObserver(() => {
    if (suppressMutationRun) return;
    scheduleRun();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener("popstate", scheduleRun);
}