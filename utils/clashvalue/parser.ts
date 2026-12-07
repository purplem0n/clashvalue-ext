import {
  PRICE_LOCK_RESET_KEY,
  STORE_AMOUNT_ATTR,
  STORE_CURRENCY_ATTR,
} from "./constants";
import type {
  Offer,
  OfferItem,
  ParsedPrice,
  ResolvedCheckoutPrice,
} from "./types";

export function parseAmount(text: string | null | undefined): number | null {
  if (!text) return null;
  const m = String(text)
    .replace(/\u00a0/g, " ")
    .match(/(\d[\d\s,]*)/);
  const numStr = m?.[1];
  if (!numStr) return null;
  return parseInt(numStr.replace(/[\s,]/g, ""), 10);
}

export function parsePrice(button: Element | null | undefined): ParsedPrice | null {
  if (!button) return null;
  const text = (button.textContent || "").replace(/\u00a0/g, " ");
  const m = text.match(/(\d[\d,]*(?:\.\d+)?)/);
  const numStr = m?.[1];
  if (!m || m.index == null || !numStr) return null;
  const amount = parseFloat(numStr.replace(/,/g, ""));
  const prefix = text
    .slice(0, m.index)
    .trim()
    .replace(/\b(buy|purchase)\b/gi, "")
    .trim();
  const suffix = text.slice(m.index + m[0].length).trim();
  const currency = (prefix || suffix).replace(/\s+/g, "");
  return { amount, currency };
}

/** Lock checkout amount on first read — never adopt DOM price while we show a converted label. */
export function resolveStoreCheckoutPrice(
  container: HTMLElement | null | undefined,
  priceParsed: ParsedPrice | null
): ResolvedCheckoutPrice {
  const lockedAmt = container?.getAttribute?.(STORE_AMOUNT_ATTR);
  const lockedCur = container?.getAttribute?.(STORE_CURRENCY_ATTR) || "";
  if (lockedAmt != null) {
    const amount = parseFloat(lockedAmt);
    if (Number.isFinite(amount)) {
      if (
        priceParsed?.amount != null &&
        Math.abs(priceParsed.amount - amount) > 0.009
      ) {
        if (container) {
          container.setAttribute(STORE_AMOUNT_ATTR, String(priceParsed.amount));
          container.setAttribute(
            STORE_CURRENCY_ATTR,
            priceParsed.currency || lockedCur
          );
        }
        return {
          amount: priceParsed.amount,
          currency: priceParsed.currency || lockedCur,
        };
      }
      return { amount, currency: lockedCur || priceParsed?.currency || "" };
    }
  }
  if (priceParsed?.amount == null) {
    return { amount: null, currency: priceParsed?.currency || "" };
  }
  if (container) {
    container.setAttribute(STORE_AMOUNT_ATTR, String(priceParsed.amount));
    container.setAttribute(STORE_CURRENCY_ATTR, priceParsed.currency || "");
  }
  return { amount: priceParsed.amount, currency: priceParsed.currency || "" };
}

export function buyButtonForOffer(offer: Offer | null | undefined): HTMLButtonElement | null {
  if (!offer?.el) return null;
  return (
    offer.el.querySelector<HTMLButtonElement>('button[data-type="buy"]') ||
    offer.el.querySelector<HTMLButtonElement>(
      'button[class*="ClaimButton"][class*="PurchasableItem"]'
    )
  );
}

export function isGemPackTitle(title: string | null | undefined): boolean {
  return /\bof\s+gems\b/i.test(title || "");
}

function parseItemQty(btn: HTMLElement, name: string): number | null {
  const fromSpan =
    btn.querySelector('[class*="Footer"] span[class*="_Title_"]') ||
    btn.querySelector('span[class*="_Title_"]');
  let qty = parseAmount(fromSpan?.textContent);
  if (qty != null) return qty;
  const lines = (btn.innerText || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (!line || line.toLowerCase() === name.toLowerCase()) continue;
    qty = parseAmount(line);
    if (qty != null) return qty;
  }
  return null;
}

export function parseOfferItems(container: Element): OfferItem[] {
  const items: OfferItem[] = [];
  const buy = container.querySelector('button[data-type="buy"]');
  container.querySelectorAll<HTMLButtonElement>("button").forEach((btn) => {
    if (btn === buy || btn.getAttribute("data-type") === "buy") return;
    const name =
      btn.querySelector("h3")?.textContent?.trim() ||
      btn.querySelector("img[alt]")?.getAttribute("alt")?.trim();
    if (!name) return;
    items.push({ name, qty: parseItemQty(btn, name) });
  });
  if (items.length === 0) {
    container
      .querySelectorAll<HTMLElement>('[class*="SubItemCard"]')
      .forEach((card) => {
        const name =
          card.querySelector("h3")?.textContent?.trim() ||
          card
            .querySelector('[class*="ProductImage"] img[alt]')
            ?.getAttribute("alt")
            ?.trim() ||
          card.querySelector("img[alt]")?.getAttribute("alt")?.trim();
        if (!name) return;
        items.push({ name, qty: parseItemQty(card, name) });
      });
  }
  if (items.length === 0) {
    container
      .querySelectorAll<HTMLElement>('[class*="SingleItemCard"]')
      .forEach((card) => {
        const name =
          card.querySelector("h3")?.textContent?.trim() ||
          card
            .querySelector('[class*="ProductImage"] img[alt]')
            ?.getAttribute("alt")
            ?.trim() ||
          [...card.querySelectorAll("img[alt]")]
            .find((img) => {
              if (img.closest('[class*="Flare"]')) return false;
              const alt = img.getAttribute("alt")?.trim() || "";
              return Boolean(alt) && !/^product flare$/i.test(alt);
            })
            ?.getAttribute("alt")
            ?.trim();
        if (!name) return;
        items.push({ name, qty: parseItemQty(card, name) });
      });
  }
  return items;
}

function parseGemPackGems(container: Element): number | null {
  const card = container.querySelector<HTMLElement>('[class*="SingleItemCard"]');
  if (!card) return null;
  const qtyEl =
    card.querySelector('[class*="Footer"] span[class*="_Title_"]') ||
    card.querySelector('span[class*="_Title_"]') ||
    card.querySelector('[class*="Footer"]');
  return parseAmount(qtyEl?.textContent) ?? parseItemQty(card, "");
}

export function parseOffer(container: HTMLElement): Offer {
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
  const isGemPack = isGemPackTitle(title);
  const items = isGemPack ? [] : parseOfferItems(container);
  const gemGems = isGemPack ? parseGemPackGems(container) : null;
  return { title, price, currency, items, gemGems, el: container };
}

function chainOfferSection(container: Element): Element | null {
  return (
    container.closest('[class*="ChainOfferSection"]') ||
    container.closest('[data-testid="chain-offer-carousel"]')
  );
}

function parseChainPrice(container: Element): ParsedPrice | null {
  const buy = container.querySelector('button[data-type="buy"]');
  if (buy) return parsePrice(buy);
  const purchasable = container.querySelector(
    'button[class*="ClaimButton"][class*="PurchasableItem"]'
  );
  if (purchasable) return parsePrice(purchasable);
  if (
    container.querySelector('button[class*="ClaimButton"][class*="FreeItem"]')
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

export function findChainOfferCards(): HTMLElement[] {
  const carousel = document.querySelector(
    '[data-testid="chain-offer-carousel"]'
  );
  if (!carousel) return [];
  const cards: HTMLElement[] = [];
  carousel.querySelectorAll('[class*="CardContent"]').forEach((content) => {
    const card = content.parentElement;
    if (card?.querySelector('[class*="CardContent"]')) {
      cards.push(card);
    }
  });
  return cards;
}

export function parseChainOffer(cardEl: HTMLElement): Offer {
  const step = cardEl
    .querySelector('[class*="ChainNumber"] [class*="_Text_"]')
    ?.textContent?.trim();
  const title = step ? `Chain step ${step}` : "Chain offer";
  const priceParsed = parseChainPrice(cardEl);
  const locked = resolveStoreCheckoutPrice(cardEl, priceParsed);
  const price = locked.amount;
  const currency = locked.currency;
  const content = cardEl.querySelector('[class*="CardContent"]') || cardEl;
  const items = parseOfferItems(content);
  const isFree = price === 0;
  return { title, price, currency, items, gemGems: null, el: cardEl, isFree };
}

export function offerCacheKey(container: Element | null | undefined): string {
  return (
    container?.getAttribute?.("data-offer-id") ||
    container?.getAttribute?.("data-offer-title") ||
    container?.id ||
    ""
  );
}

export function resetPoisonedPriceLocks(): void {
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
