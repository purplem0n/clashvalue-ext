import { TOOLTIP_ATTR, TOOLTIP_EL_ID } from "./constants";
import { closestElement } from "./dom";

let tooltipAnchor: Element | null = null;
let tooltipsBound = false;

function ensureTooltipElement(): HTMLDivElement {
  let tip = document.getElementById(TOOLTIP_EL_ID) as HTMLDivElement | null;
  if (!tip) {
    tip = document.createElement("div");
    tip.id = TOOLTIP_EL_ID;
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    document.body.appendChild(tip);
  }
  return tip;
}

function positionInstantTooltip(tip: HTMLDivElement, anchor: Element): void {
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
  left = Math.min(
    Math.max(left, margin + tipRect.width / 2),
    vw - margin - tipRect.width / 2
  );
  if (top + tipRect.height > vh - margin) {
    top = rect.top - gap - tipRect.height;
  }
  if (top < margin) top = margin;
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
  tip.style.visibility = "";
}

export function hideInstantTooltip(): void {
  tooltipAnchor = null;
  const tip = document.getElementById(TOOLTIP_EL_ID);
  if (tip) tip.hidden = true;
}

export function showInstantTooltip(anchor: Element | null): void {
  const text = anchor?.getAttribute?.(TOOLTIP_ATTR);
  if (!anchor || !text) {
    hideInstantTooltip();
    return;
  }
  const tip = ensureTooltipElement();
  tooltipAnchor = anchor;
  tip.textContent = text;
  tip.hidden = false;
  positionInstantTooltip(tip, anchor);
}

export function setInstantTooltip(
  el: Element | null | undefined,
  text: string | null | undefined
): void {
  if (!el) return;
  const t = text ? String(text).trim() : "";
  if (t) {
    if (el.getAttribute(TOOLTIP_ATTR) !== t) {
      el.setAttribute(TOOLTIP_ATTR, t);
    }
    if (el.hasAttribute("title")) el.removeAttribute("title");
  } else {
    if (el.hasAttribute(TOOLTIP_ATTR)) el.removeAttribute(TOOLTIP_ATTR);
    if (el.hasAttribute("title")) el.removeAttribute("title");
  }
  if (tooltipAnchor === el && !t) hideInstantTooltip();
}

export function initInstantTooltips(): void {
  if (tooltipsBound) return;
  tooltipsBound = true;
  ensureTooltipElement();

  document.addEventListener(
    "mouseover",
    (e: MouseEvent) => {
      const el = closestElement(e.target, `[${TOOLTIP_ATTR}]`);
      if (el) {
        showInstantTooltip(el);
        return;
      }
      if (tooltipAnchor) {
        hideInstantTooltip();
      }
    },
    true
  );

  document.addEventListener(
    "mouseout",
    (e: MouseEvent) => {
      if (!tooltipAnchor) return;
      const left = closestElement(e.target, `[${TOOLTIP_ATTR}]`);
      if (left !== tooltipAnchor) return;
      const related = e.relatedTarget;
      if (related instanceof Node && tooltipAnchor.contains(related)) return;
      hideInstantTooltip();
    },
    true
  );

  document.addEventListener("focusin", (e: FocusEvent) => {
    const el = closestElement(e.target, `[${TOOLTIP_ATTR}]`);
    if (el) showInstantTooltip(el);
  });

  document.addEventListener("focusout", (e: FocusEvent) => {
    if (!tooltipAnchor) return;
    if (closestElement(e.target, `[${TOOLTIP_ATTR}]`) === tooltipAnchor) {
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
