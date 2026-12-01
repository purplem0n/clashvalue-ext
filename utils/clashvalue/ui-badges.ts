import {
  BADGE_CLASS,
  BASELINE_ATTR,
  CONVERTED_LABEL_ATTR,
} from "./constants";
import {
  conversionEnabled,
  formatMoneyPrice,
  formattedConvertedAmount,
  getEffectiveStoreCode,
} from "./currency";
import { closestElement } from "./dom";
import { buyButtonForOffer, offerCacheKey } from "./parser";
import { setInstantTooltip } from "./tooltip";
import type { BadgeDetail, BadgeTier, Baseline, Offer } from "./types";
import { ensureModalRoot, openModal } from "./ui-modals";
import {
  buildBadgeDetail,
  formatGemsShort,
  formatPct,
  hasKnownTraderItem,
  tierForPct,
  totalGemValue,
} from "./valuation";

const badgeData = new WeakMap<Element, BadgeDetail>();
const offerDetails = new Map<string, BadgeDetail>();
let badgeClickHandler: ((e: MouseEvent) => void) | null = null;
let badgeKeydownHandler: ((e: KeyboardEvent) => void) | null = null;

/** Buy button shows "In Bag" with no price after add-to-cart; keep last price from breakdown cache. */
function applyCachedOfferPrice(offer: Offer): void {
  if (offer.price != null) return;
  const key = offerCacheKey(offer.el);
  if (!key) return;
  const prev = offerDetails.get(key);
  if (prev?.price == null) return;
  offer.price = prev.price;
  offer.currency = prev.currency || offer.currency;
}

function resolveBadgeDetail(badge: Element): BadgeDetail | null {
  const fromWeak = badgeData.get(badge);
  if (fromWeak) return fromWeak;
  const id = badge.getAttribute("data-clashvalue-detail-id");
  return id ? offerDetails.get(id) ?? null : null;
}

function handleBadgeActivate(badge: Element | null, e?: Event): void {
  if (!badge) return;
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const detail = resolveBadgeDetail(badge);
  if (detail) openModal(detail);
}

export function initBadgeInteraction(): void {
  ensureModalRoot();
  if (badgeClickHandler) {
    document.removeEventListener("click", badgeClickHandler, true);
  }
  if (badgeKeydownHandler) {
    document.removeEventListener("keydown", badgeKeydownHandler, true);
  }
  badgeClickHandler = (e: MouseEvent) => {
    const badge = closestElement(e.target, `.${BADGE_CLASS}`);
    if (!badge) return;
    handleBadgeActivate(badge, e);
  };
  badgeKeydownHandler = (e: KeyboardEvent) => {
    const badge = closestElement(e.target, `.${BADGE_CLASS}`);
    if (!badge) return;
    if (e.key === "Enter" || e.key === " ") {
      handleBadgeActivate(badge, e);
    }
  };
  document.addEventListener("click", badgeClickHandler, true);
  document.addEventListener("keydown", badgeKeydownHandler, true);
}

function badgeHost(container: HTMLElement): Element {
  if (container.hasAttribute("data-offer-id")) return container;
  const content = container.querySelector('[class*="CardContent"]');
  if (content) return content;
  const link = container.querySelector(":scope > a");
  if (link) return link.firstElementChild || link;
  return container;
}

function setBadge(
  container: HTMLElement,
  text: string,
  tier: BadgeTier,
  title: string,
  detail: BadgeDetail | null
): void {
  const host = badgeHost(container);
  const badges = [...container.querySelectorAll<HTMLDivElement>(`.${BADGE_CLASS}`)];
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
  if (badge.textContent !== text) badge.textContent = text;
  if (badge.getAttribute("data-tier") !== tier) {
    badge.setAttribute("data-tier", tier);
  }
  const ariaLabel = title
    ? `${text}. ${title}. Click for breakdown.`
    : `${text}. Click for breakdown.`;
  if (badge.getAttribute("aria-label") !== ariaLabel) {
    badge.setAttribute("aria-label", ariaLabel);
  }
  setInstantTooltip(badge, title ? `${title} (click for breakdown)` : "");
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

function removeBadge(container: HTMLElement): void {
  container.querySelectorAll(`.${BADGE_CLASS}`).forEach((b) => b.remove());
  container.removeAttribute(BASELINE_ATTR);
}

export function annotateOffer(offer: Offer, baseline: Baseline | null): void {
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

  const resolvedVal = { ...val, gems: val.gems };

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
      buildBadgeDetail(offer, baseline, resolvedVal, null, "great")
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
    buildBadgeDetail(offer, baseline, resolvedVal, pct, tier)
  );
}

function clearConvertedLabelOnEl(el: HTMLElement | null): void {
  if (!el) return;
  el.removeAttribute(CONVERTED_LABEL_ATTR);
  el.style.removeProperty("--clashvalue-btn-font-size");
  el.style.removeProperty("--clashvalue-btn-line-height");
}

function clearConvertedBuyButtonLabel(btn: HTMLButtonElement | null): void {
  if (!btn) return;
  if (btn.hasAttribute(CONVERTED_LABEL_ATTR)) clearConvertedLabelOnEl(btn);
  btn
    .querySelectorAll<HTMLElement>(`[${CONVERTED_LABEL_ATTR}]`)
    .forEach(clearConvertedLabelOnEl);
}

function buyButtonLabelSpan(btn: HTMLButtonElement | null): HTMLSpanElement | null {
  if (!btn) return null;
  const wrap = btn.querySelector('[class*="ContentWrapper"]');
  if (wrap) {
    const spans = wrap.querySelectorAll<HTMLSpanElement>("span");
    for (let i = spans.length - 1; i >= 0; i--) {
      const span = spans[i];
      if (span && /\d/.test(span.textContent || "")) return span;
    }
    return spans[spans.length - 1] ?? null;
  }
  const spans = btn.querySelectorAll<HTMLSpanElement>("span");
  for (let i = spans.length - 1; i >= 0; i--) {
    const span = spans[i];
    if (!span) continue;
    const t = span.textContent || "";
    if (/\d[\d,]*(?:\.\d+)?/.test(t)) return span;
  }
  return null;
}

function applyConvertedBuyButtonLabel(
  btn: HTMLButtonElement,
  nextText: string
): void {
  const labelSpan = buyButtonLabelSpan(btn);
  if (!labelSpan) return;
  if (!labelSpan.hasAttribute(CONVERTED_LABEL_ATTR)) {
    const cs = getComputedStyle(labelSpan);
    if (cs.fontSize && cs.fontSize !== "0px") {
      labelSpan.style.setProperty("--clashvalue-btn-font-size", cs.fontSize);
    }
    if (cs.lineHeight && cs.lineHeight !== "0px") {
      labelSpan.style.setProperty(
        "--clashvalue-btn-line-height",
        cs.lineHeight
      );
    }
  }
  if (labelSpan.getAttribute(CONVERTED_LABEL_ATTR) !== nextText) {
    labelSpan.setAttribute(CONVERTED_LABEL_ATTR, nextText);
  }
}

function convertedBuyButtonLabel(sourceText: string, converted: string): string {
  const plain = String(sourceText || "").replace(/\u00a0/g, " ");
  const m = plain.match(/\b(buy|purchase)\b/i);
  const word = m?.[0];
  const prefix = word
    ? `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()} `
    : "";
  return `${prefix}${converted}`.trim();
}

export function syncStorePriceLabels(
  offers: readonly Offer[],
  chainOffers: readonly Offer[]
): void {
  const all = [...offers, ...chainOffers];
  for (const offer of all) {
    const btn = buyButtonForOffer(offer);
    if (!btn) continue;
    if (offer.price == null || offer.isFree) {
      clearConvertedBuyButtonLabel(btn);
      setInstantTooltip(btn, "");
      continue;
    }
    if (!conversionEnabled()) {
      clearConvertedBuyButtonLabel(btn);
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
    const nextText = convertedBuyButtonLabel(btn.textContent || "", converted);
    applyConvertedBuyButtonLabel(btn, nextText);
    setInstantTooltip(
      btn,
      `${getEffectiveStoreCode()} ${offer.price} → ${converted}`
    );
  }
  if (!conversionEnabled()) {
    document
      .querySelectorAll<HTMLElement>(`[${CONVERTED_LABEL_ATTR}]`)
      .forEach(clearConvertedLabelOnEl);
  }
}
