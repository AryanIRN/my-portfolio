/* ============================================================
   Capture The Flag: 7 verstopte flags, gevalideerd met SHA-256.
   ============================================================ */
import { FLAGS } from "../data.js";
import { $, emit, toast, flash, escapeHtml } from "./ui.js";
import { sfx } from "./audio.js";

const KEY = "ai.flags";
const found = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));

async function sha256(str) {
  if (!(window.crypto && crypto.subtle)) return null;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* Flags die de site zelf uitdeelt staan licht verhuld (base64, omgedraaid). */
const VEIL = {
  konami: "fW53MGRfbncwZF9wdV9wdXtHQUxG",
  game: "fTByM2hfbGw0dzNyMWZ7R0FMRg==",
  root: "fWQzdG40cmdfc3MzY2M0X3QwMHJ7R0FMRg==",
};
export function reveal(id) {
  const b = VEIL[id];
  return b ? atob(b).split("").reverse().join("") : null;
}

export const ctf = {
  total: FLAGS.length,
  get count() { return found.size; },
  has: (id) => found.has(id),
  score() { return FLAGS.filter((f) => found.has(f.id)).reduce((s, f) => s + f.pts, 0); },

  async submit(raw) {
    const flag = String(raw || "").trim();
    if (!/^FLAG\{.+\}$/.test(flag)) return { ok: false, msg: "Ongeldig formaat. Verwacht: FLAG{...}" };
    const h = await sha256(flag);
    if (!h) return { ok: false, msg: "crypto.subtle niet beschikbaar (alleen via https)." };
    const f = FLAGS.find((x) => x.hash === h);
    if (!f) { sfx.error(); return { ok: false, msg: "Incorrect. Access denied." }; }
    if (found.has(f.id)) return { ok: true, dupe: true, msg: `Al gevonden: ${f.title}` };
    this.award(f.id);
    return { ok: true, msg: `+${f.pts} pts · ${f.title}` };
  },

  award(id) {
    const f = FLAGS.find((x) => x.id === id);
    if (!f || found.has(id)) return false;
    found.add(id);
    localStorage.setItem(KEY, JSON.stringify([...found]));
    sfx.flag();
    flash();
    toast(`FLAG CAPTURED · ${f.title} (+${f.pts})`, { icon: "⚑", kind: "flag", ms: 4200 });
    emit("flag", { id, count: found.size });
    if (found.size === FLAGS.length) {
      setTimeout(() => {
        toast("ROOT ACCESS: alle 7 flags gevonden. Respect. Mail me even 😉", { icon: "★", kind: "flag", ms: 7000 });
        emit("ctf:complete");
      }, 1200);
    }
    renderBoard();
    return true;
  },

  reset() {
    found.clear();
    localStorage.removeItem(KEY);
    emit("flag", { count: 0 });
    renderBoard();
  },
};

export function renderBoard() {
  const board = $("#ctfBoard");
  if (board) {
    board.innerHTML = FLAGS.map((f, i) => {
      const got = found.has(f.id);
      return `<div class="flagc ${got ? "is-got" : ""}">
        <span class="flagc__n mono">#${String(i + 1).padStart(2, "0")}</span>
        <span class="flagc__t">${got ? escapeHtml(f.title) : "▒▒▒▒▒▒▒▒"}</span>
        <span class="flagc__h">${escapeHtml(f.hint)}</span>
        <span class="flagc__p mono">${got ? "✓ " : ""}${f.pts} pts</span>
      </div>`;
    }).join("");
  }
  const sc = $("#ctfScore");
  if (sc) sc.textContent = String(ctf.score());
  const hud = $("#flagCount");
  if (hud) hud.textContent = `${found.size}/${FLAGS.length}`;
}

export function initCtfForm() {
  renderBoard();
  const form = $("#ctfForm");
  const input = $("#ctfInput");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await ctf.submit(input.value);
    if (!res.ok) { toast(res.msg, { icon: "✕", kind: "err" }); form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake"); }
    else if (res.dupe) toast(res.msg, { icon: "⚑" });
    input.value = "";
  });
}
