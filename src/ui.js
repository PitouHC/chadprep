// Tiny DOM helpers. No framework on purpose: the app must stay readable for anyone who wants to contribute.
import { t } from "./i18n.js";

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "html") el.innerHTML = v; // only for trusted, static markup (icons)
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false || kid === "") continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function mount(...nodes) {
  const app = document.getElementById("app");
  app.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false));
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

/** Replaces only a part of the page (keeps scroll position). */
export function swap(target, ...nodes) {
  target.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false));
}

/** Like swap, but keeps keyboard focus on the button at the same position (answer lists re-render on every click). */
export function swapKeepFocus(target, node) {
  const idx = [...target.querySelectorAll("button")].indexOf(document.activeElement);
  swap(target, node);
  if (idx >= 0) target.querySelectorAll("button")[idx]?.focus();
}

/** A button that asks for a second click before it acts (no browser dialogs). */
export function confirmButton(label, confirmLabel, action, attrs = {}) {
  let armed = false;
  const btn = h("button", {
    type: "button", ...attrs,
    onclick: () => {
      if (!armed) {
        armed = true;
        btn.textContent = typeof confirmLabel === "function" ? confirmLabel() : confirmLabel;
        btn.classList.add("armed");
        setTimeout(() => {
          if (armed) {
            armed = false;
            btn.textContent = label;
            btn.classList.remove("armed");
          }
        }, 4000);
        return;
      }
      armed = false;
      action();
    },
  }, label);
  return btn;
}

export function bar(value, total, label) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return h("div", { class: "bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(value), "aria-label": label || `${pct} %` },
    h("span", { style: `width:${pct}%` }));
}

export const pct = (ok, n) => (n ? Math.round((ok / n) * 100) : 0);

/** Navigates to a hash route; re-renders even if the hash is already current (e.g. leaving a quiz). */
export function go(hash) {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = hash;
}

/** Short notification at the bottom of the screen (level-ups, achievements). */
export function toast(title, kind = "info", detail = "") {
  let box = document.getElementById("toasts");
  if (!box) {
    box = h("div", { id: "toasts", class: "toasts", role: "status", "aria-live": "polite" });
    document.body.append(box);
  }
  const el = h("div", { class: `toast toast-${kind}` }, h("strong", {}, title), detail ? h("span", {}, detail) : null);
  box.append(el);
  setTimeout(() => el.classList.add("out"), 4200);
  setTimeout(() => el.remove(), 4700);
}

// Browser tab title: "<part> · chadprep", or the localized default on the home page.
// Kept as a function so a language switch can recompute it.
let titleOf = null;
export function setTitle(fn = null) { titleOf = fn; refreshTitle(); }
export function refreshTitle() {
  const part = titleOf?.();
  document.title = part ? `${part} · chadprep` : t("pageTitle");
}
