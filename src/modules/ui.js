/* Kleine gedeelde UI-helpers: toasts, flash, event-bus, thema. */
import { sfx } from "./audio.js";

export const $ = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

export const bus = new EventTarget();
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export const on = (type, fn) => bus.addEventListener(type, (e) => fn(e.detail));

export function toast(msg, { icon = "›", kind = "", ms = 3200 } = {}) {
  const host = $("#toasts");
  if (!host) return;
  const el = document.createElement("div");
  el.className = `toast ${kind ? "toast--" + kind : ""}`;
  el.innerHTML = `<span class="toast__icon">${icon}</span><span class="toast__msg"></span>`;
  el.querySelector(".toast__msg").textContent = msg;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add("is-in"));
  setTimeout(() => {
    el.classList.remove("is-in");
    setTimeout(() => el.remove(), 500);
  }, ms);
}

export function flash(color) {
  const el = $("#flash");
  if (!el) return;
  el.style.setProperty("--flash", color || "var(--accent)");
  el.classList.remove("is-on");
  void el.offsetWidth;
  el.classList.add("is-on");
}

/* ---------- Thema's: Blue Team / Red Team / Matrix ---------- */
export const THEMES = {
  blue:  { label: "Blue Team", a: "#3b82f6", b: "#a5f3fc" },
  red:   { label: "Red Team",  a: "#ef4444", b: "#fb923c" },
  green: { label: "Matrix",    a: "#22c55e", b: "#bef264" },
  violet:{ label: "Purple Team", a: "#a855f7", b: "#f0abfc" },
};
const order = Object.keys(THEMES);
export function setTheme(name, { silent = false } = {}) {
  if (!THEMES[name]) return false;
  document.documentElement.dataset.theme = name;
  localStorage.setItem("ai.theme", name);
  emit("theme", { name, ...THEMES[name] });
  if (!silent) { toast(`Thema: ${THEMES[name].label}`, { icon: "◐" }); sfx.glitch(); flash(); }
  return true;
}
export function cycleTheme() {
  const cur = document.documentElement.dataset.theme || "blue";
  setTheme(order[(order.indexOf(cur) + 1) % order.length]);
}
export function currentTheme() {
  const n = document.documentElement.dataset.theme || "blue";
  return { name: n, ...THEMES[n] };
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    ta.remove();
    return ok;
  }
}
