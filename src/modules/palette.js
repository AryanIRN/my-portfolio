/* Command palette (⌘K / Ctrl+K). */
import { $, escapeHtml as esc } from "./ui.js";
import { sfx } from "./audio.js";

export function createPalette(getActions) {
  const root = $("#palette");
  const input = $("#paletteInput");
  const list = $("#paletteList");
  let items = [], sel = 0, lastFocus = null;

  function score(q, s) {
    if (!q) return 1;
    s = s.toLowerCase(); q = q.toLowerCase();
    if (s.includes(q)) return 2 + (s.startsWith(q) ? 1 : 0);
    let i = 0;
    for (const ch of s) if (ch === q[i]) i++;
    return i === q.length ? 1 : 0;
  }
  function render() {
    const q = input.value.trim();
    items = getActions().map((a) => ({ ...a, s: score(q, a.label + " " + (a.group || "") + " " + (a.keys || "")) })).filter((a) => a.s > 0).sort((a, b) => b.s - a.s);
    sel = Math.min(sel, Math.max(items.length - 1, 0));
    let group = null;
    list.innerHTML = items.map((a, i) => {
      const head = !q && a.group !== group ? `<li class="palette__group mono">${esc((group = a.group))}</li>` : "";
      return `${head}<li class="palette__item ${i === sel ? "is-sel" : ""}" role="option" data-i="${i}" aria-selected="${i === sel}">
        <span class="palette__icon">${a.icon || "›"}</span><span>${esc(a.label)}</span>${a.hint ? `<kbd>${esc(a.hint)}</kbd>` : ""}</li>`;
    }).join("") || `<li class="palette__empty mono">Geen resultaten. Probeer 'terminal'.</li>`;
    const el = list.querySelector(".is-sel");
    if (el) el.scrollIntoView({ block: "nearest" });
  }
  function open() {
    lastFocus = document.activeElement;
    root.hidden = false;
    requestAnimationFrame(() => root.classList.add("is-open"));
    input.value = ""; sel = 0; render();
    input.focus();
    sfx.whoosh();
  }
  function close() {
    root.classList.remove("is-open");
    setTimeout(() => (root.hidden = true), 250);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function run(i) {
    const a = items[i];
    if (!a) return;
    close();
    sfx.click();
    setTimeout(() => a.run(), 120);
  }

  input.addEventListener("input", () => { sel = 0; render(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % items.length; render(); sfx.tick(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; render(); sfx.tick(); }
    else if (e.key === "Enter") { e.preventDefault(); run(sel); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  list.addEventListener("click", (e) => {
    const li = e.target.closest("[data-i]");
    if (li) run(Number(li.dataset.i));
  });
  list.addEventListener("pointermove", (e) => {
    const li = e.target.closest("[data-i]");
    if (li && Number(li.dataset.i) !== sel) { sel = Number(li.dataset.i); list.querySelectorAll(".palette__item").forEach((x) => x.classList.toggle("is-sel", x === li)); }
  });
  root.addEventListener("click", (e) => { if (e.target === root) close(); });

  return { open, close, get isOpen() { return !root.hidden; }, toggle() { root.hidden ? open() : close(); } };
}
