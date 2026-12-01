import {
  BADGE_CLASS,
  CONVERSION_TOGGLE_ID,
  CONVERTED_LABEL_ATTR,
  GEM_ICON_CLASS,
  GEM_ICON_PENDING_ATTR,
  MODAL_ROOT_ID,
  MODAL_ROOTS,
  SETTINGS_BAR_ID,
  SETTINGS_BTN_ID,
  SETTINGS_MODAL_ROOT_ID,
  TOOLTIP_EL_ID,
} from "./constants";

export const CLASHVALUE_CSS = `
      [data-offer-id] {
        position: relative;
      }
      [${CONVERTED_LABEL_ATTR}] {
        font-size: 0 !important;
        line-height: 0 !important;
      }
      [${CONVERTED_LABEL_ATTR}] > * {
        display: none !important;
      }
      [${CONVERTED_LABEL_ATTR}]::after {
        content: attr(${CONVERTED_LABEL_ATTR});
        font-size: var(--clashvalue-btn-font-size, 14px);
        line-height: var(--clashvalue-btn-line-height, normal);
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
        padding: 12px 0;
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
