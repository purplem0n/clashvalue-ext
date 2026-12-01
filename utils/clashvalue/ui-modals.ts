import {
  CONVERSION_TOGGLE_ID,
  GEM_PRICES,
  MANUAL_TRADER_NOTE,
  MODAL_IDS,
  MODAL_ROOT_ID,
  NOT_IN_TRADER_KEYS,
  SETTINGS_BAR_ID,
  SETTINGS_BTN_ICON_HTML,
  SETTINGS_BTN_ID,
  SETTINGS_MODAL_ROOT_ID,
  type ItemKey,
} from "./constants";
import {
  autoStoreCurrencyCode,
  conversionConfigured,
  conversionEnabled,
  ensureCurrencyBootstrap,
  ensureExchangeRates,
  formatMoneyPrice,
  getCurrencySettings,
  getDetectedStoreSymbol,
  getEffectiveStoreCode,
  getEffectiveTargetCode,
  isAmbiguousStoreSymbol,
  setConversionSuppressedState,
  sortedCurrencyOptions,
  updateCurrencyPreferenceState,
} from "./currency";
import {
  closestElement,
  ensureMaterialSymbolsFont,
  ensureStyles,
  escapeHtml,
  gemIconHtml,
  gemsWithIconHtml,
} from "./dom";
import {
  getDisabledItemsCount,
  isItemKeyDisabled,
  resolveItemKey,
  setItemValueEnabledState,
} from "./settings-store";
import { setInstantTooltip } from "./tooltip";
import type { BadgeDetail } from "./types";
import {
  SETTINGS_ITEM_GROUPS,
  baselineRateForDisplay,
  formatOfferQty,
  formatPct,
  formatTraderRateHtml,
} from "./valuation";

export interface ModalActions {
  run: () => Promise<void>;
  scheduleRun: () => void;
}

let modalKeyHandler: ((e: KeyboardEvent) => void) | null = null;
let actions: ModalActions = {
  run: async () => {},
  scheduleRun: () => {},
};

export function configureModalActions(next: ModalActions): void {
  actions = next;
}

function showModalRoot(root: HTMLElement | null): void {
  if (!root) return;
  root.hidden = false;
  root.removeAttribute("hidden");
}

function hideModalRoot(root: HTMLElement | null): void {
  if (!root) return;
  root.hidden = true;
}

function bindModalDismiss(root: HTMLElement): void {
  if (root.hasAttribute("data-clashvalue-dismiss-bound")) return;
  root.setAttribute("data-clashvalue-dismiss-bound", "1");
  root.addEventListener("click", (e: MouseEvent) => {
    if (closestElement(e.target, "[data-clashvalue-close]")) {
      e.preventDefault();
      closeAllModals();
    }
  });
}

export function closeAllModals(): void {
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

function armModalEscape(): void {
  if (modalKeyHandler) document.removeEventListener("keydown", modalKeyHandler);
  modalKeyHandler = (e: KeyboardEvent) => {
    if (e.key === "Escape") closeAllModals();
  };
  document.addEventListener("keydown", modalKeyHandler);
}

export function ensureModalRoot(): HTMLDivElement {
  let root = document.getElementById(MODAL_ROOT_ID) as HTMLDivElement | null;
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

export function openModal(detail: BadgeDetail | null | undefined): void {
  if (!detail) return;
  const root = ensureModalRoot();
  const settings = document.getElementById(SETTINGS_MODAL_ROOT_ID);
  if (settings) hideModalRoot(settings);

  const title = root.querySelector<HTMLElement>(".clashvalue-modal__title");
  const baselineEl = root.querySelector<HTMLElement>(
    ".clashvalue-modal__baseline"
  );
  const list = root.querySelector<HTMLUListElement>(".clashvalue-modal__list");
  const unknownEl = root.querySelector<HTMLElement>(
    ".clashvalue-modal__unknown"
  );
  const manualNoteEl = root.querySelector<HTMLElement>(
    ".clashvalue-modal__manual-note"
  );
  const summary = root.querySelector<HTMLElement>(".clashvalue-modal__summary");
  if (!title || !baselineEl || !list || !unknownEl || !summary) return;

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

    let gemsCell: string;
    let gemsClass: string;
    if (line.excluded) {
      gemsCell = gemsWithIconHtml("0", 14);
      gemsClass =
        "clashvalue-modal__row-gems clashvalue-modal__row-gems--excluded";
    } else if (line.gems != null) {
      gemsCell = gemsWithIconHtml(Math.round(line.gems).toLocaleString(), 14);
      gemsClass = "clashvalue-modal__row-gems";
    } else {
      gemsCell = "Unknown";
      gemsClass =
        "clashvalue-modal__row-gems clashvalue-modal__row-gems--unknown";
    }

    let meta: string;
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
    ? formatMoneyPrice(
        detail.totalGems / detail.baseline.rate,
        detail.baseline.currency
      )
    : "";
  const impliedMoney = gemMoney ? `${gemMoney}${suffix} trader value` : "";

  let pctRow = "";
  if (detail.isFree) {
    pctRow = `<div class="clashvalue-modal__summary-row"><span>Offer price</span><span>Free</span></div>`;
  } else if (detail.pct != null && detail.price != null) {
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

export function updateSettingsCurrencyRows(root: HTMLElement | null): void {
  if (!root) return;
  const storeSel = root.querySelector<HTMLSelectElement>(
    "[data-clashvalue-currency-store]"
  );
  const targetSel = root.querySelector<HTMLSelectElement>(
    "[data-clashvalue-currency-target]"
  );
  if (!storeSel || !targetSel) return;

  const options = sortedCurrencyOptions();
  const storeCode = getEffectiveStoreCode();
  const settings = getCurrencySettings();
  const sym = getDetectedStoreSymbol();

  const buildOpts = (
    selected: string | null,
    mode: "store" | "display"
  ): string => {
    const parts: string[] = [];
    if (mode === "store") {
      const auto = autoStoreCurrencyCode();
      parts.push(
        `<option value="">Auto · ${escapeHtml(sym || "?")} → ${escapeHtml(auto)}</option>`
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

  storeSel.innerHTML = buildOpts(settings.storeCode, "store");
  targetSel.innerHTML = buildOpts(settings.targetCode, "display");

  const amb = sym && isAmbiguousStoreSymbol(sym);
  setInstantTooltip(
    storeSel,
    amb ? `“${sym}” may be several currencies — set Store if Auto is wrong.` : ""
  );
}

function setCurrencyPreference(
  field: "store" | "target",
  code: string | null
): void {
  updateCurrencyPreferenceState(field, code);
  updateConversionToggle();
  ensureExchangeRates(getEffectiveStoreCode()).then(() => {
    updateSettingsCurrencyRows(document.getElementById(SETTINGS_MODAL_ROOT_ID));
    actions.run();
  });
  if (!conversionEnabled()) actions.run();
}

function setConversionSuppressed(suppressed: boolean): void {
  setConversionSuppressedState(suppressed);
  if (suppressed) {
    location.reload();
    return;
  }
  updateConversionToggle();
  const settingsRoot = document.getElementById(SETTINGS_MODAL_ROOT_ID);
  if (settingsRoot) updateSettingsCurrencyRows(settingsRoot);
  ensureExchangeRates(getEffectiveStoreCode()).then(() => actions.run());
}

function renderSettingsCurrencySection(listEl: HTMLUListElement): void {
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
}

function renderSettingsItemList(listEl: HTMLUListElement): void {
  listEl.innerHTML = "";
  renderSettingsCurrencySection(listEl);
  for (const group of SETTINGS_ITEM_GROUPS) {
    const heading = document.createElement("li");
    heading.className = "clashvalue-settings__section";
    heading.textContent = group.label;
    listEl.appendChild(heading);

    for (const key of group.keys) {
      const itemKey = key as ItemKey;
      const row = GEM_PRICES[itemKey];
      const enabled = !isItemKeyDisabled(itemKey);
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

function updateSettingsModalCounts(root: HTMLElement): void {
  const total = Object.keys(GEM_PRICES).length;
  const off = getDisabledItemsCount();
  const enabledEl = root.querySelector("[data-clashvalue-enabled-count]");
  const disabledEl = root.querySelector("[data-clashvalue-disabled-count]");
  if (enabledEl) enabledEl.textContent = String(total - off);
  if (disabledEl) disabledEl.textContent = String(off);
}

function ensureSettingsModalRoot(): HTMLDivElement {
  let root = document.getElementById(
    SETTINGS_MODAL_ROOT_ID
  ) as HTMLDivElement | null;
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

  root.addEventListener("change", (e: Event) => {
    const storeSel = closestElement<HTMLSelectElement>(
      e.target,
      "[data-clashvalue-currency-store]"
    );
    if (storeSel) {
      setCurrencyPreference("store", storeSel.value || null);
      return;
    }
    const targetSel = closestElement<HTMLSelectElement>(
      e.target,
      "[data-clashvalue-currency-target]"
    );
    if (targetSel) {
      setCurrencyPreference("target", targetSel.value || null);
    }
  });

  root.addEventListener("click", (e: MouseEvent) => {
    const btn = closestElement<HTMLButtonElement>(
      e.target,
      ".clashvalue-settings__toggle"
    );
    if (!btn) return;
    const key = btn.getAttribute("data-item-key");
    if (!key) return;
    const next = btn.getAttribute("aria-pressed") !== "true";
    if (!setItemValueEnabledState(key, next)) return;
    updateSettingsButtonLabel();
    actions.scheduleRun();
    btn.setAttribute("aria-pressed", next ? "true" : "false");
    btn.textContent = next ? "On" : "Off";
    const row = btn.closest(".clashvalue-settings__row");
    row?.classList.toggle("clashvalue-settings__row--off", !next);
    updateSettingsModalCounts(root);
  });

  return root;
}

export function updateConversionToggle(): void {
  const toggle = document.getElementById(
    CONVERSION_TOGGLE_ID
  ) as HTMLButtonElement | null;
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
    setInstantTooltip(toggle, `Conversion on (${store} → ${target}).`);
  } else {
    setInstantTooltip(
      toggle,
      `Conversion off. Click to show prices in ${target}.`
    );
  }
}

export function updateSettingsButtonLabel(): void {
  const btn = document.getElementById(SETTINGS_BTN_ID);
  if (!btn) return;
  const off = getDisabledItemsCount();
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

export function openSettingsModal(): void {
  const root = ensureSettingsModalRoot();
  const breakdown = document.getElementById(MODAL_ROOT_ID);
  if (breakdown) hideModalRoot(breakdown);
  const list = root.querySelector<HTMLUListElement>(
    ".clashvalue-settings__list"
  );
  if (list) renderSettingsItemList(list);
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

function ensureSettingsBar(): HTMLDivElement {
  let bar = document.getElementById(SETTINGS_BAR_ID) as HTMLDivElement | null;
  if (!bar) {
    bar = document.createElement("div");
    bar.id = SETTINGS_BAR_ID;
    document.body.appendChild(bar);
  }
  return bar;
}

export function ensureSettingsButton(): void {
  ensureMaterialSymbolsFont();
  ensureStyles();
  const bar = ensureSettingsBar();
  let btn = document.getElementById(SETTINGS_BTN_ID) as HTMLButtonElement | null;
  if (!btn) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.id = SETTINGS_BTN_ID;
    btn.addEventListener("click", (e: MouseEvent) => {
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

  let toggle = document.getElementById(
    CONVERSION_TOGGLE_ID
  ) as HTMLButtonElement | null;
  if (!toggle) {
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.id = CONVERSION_TOGGLE_ID;
    toggle.setAttribute("aria-label", "Toggle currency conversion");
    toggle.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">currency_exchange</span>`;
    toggle.addEventListener("click", (e: MouseEvent) => {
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
