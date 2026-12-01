import {
  GEM_ICON_CLASS,
  GEM_ICON_IMG_SELECTORS,
  GEM_ICON_PENDING_ATTR,
  MATERIAL_SYMBOLS_LINK_ID,
  ROOT_ID,
} from "./constants";
import { CLASHVALUE_CSS } from "./styles";

let gemIconSrc = "";

export function escapeHtml(s: string | number): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function closestElement<T extends Element = Element>(
  target: EventTarget | null,
  selector: string
): T | null {
  if (!(target instanceof Element)) return null;
  return target.closest<T>(selector);
}

export function ensureMaterialSymbolsFont(): void {
  if (document.getElementById(MATERIAL_SYMBOLS_LINK_ID)) return;
  const link = document.createElement("link");
  link.id = MATERIAL_SYMBOLS_LINK_ID;
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=settings,currency_exchange";
  document.head.appendChild(link);
}

export function ensureStyles(): void {
  if (document.getElementById(ROOT_ID)) return;
  const style = document.createElement("style");
  style.id = ROOT_ID;
  style.textContent = CLASHVALUE_CSS;
  document.head.appendChild(style);
}

function normalizeGemIconSrc(raw: string | null | undefined): string {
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

function parseGemIconSrcFromPage(): string {
  for (const sel of GEM_ICON_IMG_SELECTORS) {
    const img = document.querySelector<HTMLImageElement>(sel);
    if (!img) continue;
    const resolved = normalizeGemIconSrc(
      img.currentSrc || img.getAttribute("src") || ""
    );
    if (resolved) return resolved;
  }
  return "";
}

export function syncGemIconImages(): void {
  if (!gemIconSrc) return;
  document.querySelectorAll<HTMLImageElement>(`img.${GEM_ICON_CLASS}`).forEach((img) => {
    if (img.getAttribute("src") !== gemIconSrc) {
      img.setAttribute("src", gemIconSrc);
    }
    img.removeAttribute(GEM_ICON_PENDING_ATTR);
  });
}

export function ensureGemIconSrc(): boolean {
  const next = parseGemIconSrcFromPage();
  if (!next) return false;
  if (next !== gemIconSrc) {
    gemIconSrc = next;
    syncGemIconImages();
  }
  return true;
}

export function gemIconHtml(sizePx = 16, extraClass = ""): string {
  if (!gemIconSrc) ensureGemIconSrc();
  const cls = extraClass ? `${GEM_ICON_CLASS} ${extraClass}` : GEM_ICON_CLASS;
  const sizeAttr =
    sizePx !== 16 ? ` style="--clashvalue-gem-icon-size:${sizePx}px"` : "";
  const pending = gemIconSrc ? "" : ` ${GEM_ICON_PENDING_ATTR}="1"`;
  const srcAttr = gemIconSrc ? ` src="${escapeHtml(gemIconSrc)}"` : ' src=""';
  return `<img class="${cls}"${sizeAttr}${pending}${srcAttr} alt="" width="${sizePx}" height="${sizePx}" decoding="async" aria-hidden="true">`;
}

export function gemsWithIconHtml(amountText: string, sizePx = 14): string {
  return `<span class="clashvalue-gems-with-icon">${escapeHtml(amountText)} ${gemIconHtml(sizePx)}</span>`;
}
