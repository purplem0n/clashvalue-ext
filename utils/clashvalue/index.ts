import { OWN_UI_ROOT_IDS } from "./constants";
import {
  ensureCurrencyBootstrap,
  ensureExchangeRates,
  getEffectiveStoreCode,
  refreshDetectedStoreSymbol,
} from "./currency";
import { ensureGemIconSrc, ensureStyles } from "./dom";
import {
  findChainOfferCards,
  parseChainOffer,
  parseOffer,
  resetPoisonedPriceLocks,
} from "./parser";
import { initInstantTooltips } from "./tooltip";
import {
  annotateOffer,
  initBadgeInteraction,
  syncStorePriceLabels,
} from "./ui-badges";
import {
  configureModalActions,
  ensureSettingsButton,
  updateConversionToggle,
} from "./ui-modals";
import { findBaseline } from "./valuation";

let initialized = false;
let runInFlight: Promise<void> | null = null;
let runQueued = false;
let suppressMutationRun = false;
let scheduled: ReturnType<typeof setTimeout> | null = null;

function isInsideOwnUi(node: Node | null): boolean {
  let cur: Node | null = node;
  while (cur) {
    if (cur instanceof Element && cur.id && OWN_UI_ROOT_IDS.has(cur.id)) {
      return true;
    }
    cur = cur.parentNode;
  }
  return false;
}

async function run(): Promise<void> {
  if (runInFlight) {
    runQueued = true;
    return runInFlight;
  }
  runInFlight = (async () => {
    suppressMutationRun = true;
    ensureStyles();
    ensureGemIconSrc();
    const containers = [
      ...document.querySelectorAll<HTMLElement>("[data-offer-id]"),
    ];
    const chainCards = findChainOfferCards();
    if (!containers.length && !chainCards.length) return;

    const offers = containers.map(parseOffer);
    const chainOffers = chainCards.map(parseChainOffer);
    refreshDetectedStoreSymbol(offers, chainOffers);
    updateConversionToggle();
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

function scheduleRun(): void {
  if (scheduled) clearTimeout(scheduled);
  scheduled = setTimeout(() => {
    scheduled = null;
    run();
  }, 120);
}

function boot(): void {
  resetPoisonedPriceLocks();
  ensureGemIconSrc();
  initBadgeInteraction();
  initInstantTooltips();
  ensureSettingsButton();
  ensureCurrencyBootstrap().then(() => run());
  [500, 1500, 4000].forEach((ms) => setTimeout(() => run(), ms));
}

export function initClashValue(): void {
  if (initialized) return;
  initialized = true;

  configureModalActions({ run, scheduleRun });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  const obs = new MutationObserver((records) => {
    if (suppressMutationRun) return;
    const hasExternalMutation = records.some(
      (r) => !isInsideOwnUi(r.target)
    );
    if (!hasExternalMutation) return;
    scheduleRun();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener("popstate", scheduleRun);
}
