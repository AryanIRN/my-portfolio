/* Custom cursor + magnetische knoppen + 3D tilt. Alleen voor muis. */
import { $, $$ } from "./ui.js";
import { sfx } from "./audio.js";

export function initCursor() {
  const fine = matchMedia("(pointer: fine)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduced) return { pos: { x: 0, y: 0 } };

  const dot = $(".cursor__dot");
  const ring = $(".cursor__ring");
  const label = $(".cursor__label");
  document.documentElement.classList.add("has-cursor");
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  let rx = pos.x, ry = pos.y;

  addEventListener("pointermove", (e) => {
    pos.x = e.clientX; pos.y = e.clientY;
    dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
  }, { passive: true });
  (function loop() {
    rx += (pos.x - rx) * 0.16; ry += (pos.y - ry) * 0.16;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(loop);
  })();

  const hoverSel = "a, button, input, textarea, [data-cursor], .skill, .case, .flagc";
  let lastEl = null;
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest(hoverSel);
    if (el === lastEl) return;
    lastEl = el;
    if (!el) { ring.classList.remove("is-hover", "has-label"); label.textContent = ""; return; }
    ring.classList.add("is-hover");
    const txt = el.dataset.cursor;
    if (txt) { label.textContent = txt; ring.classList.add("has-label"); }
    else { label.textContent = ""; ring.classList.remove("has-label"); }
    if (el.matches("a, button")) sfx.hover();
  });
  addEventListener("pointerdown", () => ring.classList.add("is-down"));
  addEventListener("pointerup", () => ring.classList.remove("is-down"));
  document.addEventListener("pointerleave", () => document.documentElement.classList.add("cursor-out"));
  document.addEventListener("pointerenter", () => document.documentElement.classList.remove("cursor-out"));

  // magnetische knoppen
  $$("[data-magnetic]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.25}px, ${y * 0.3}px)`;
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
    el.addEventListener("pointerleave", () => (el.style.transform = ""));
  });

  // 3D tilt + spotlight
  $$("[data-tilt], .case").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
      if (card.hasAttribute("data-tilt")) card.style.transform = `perspective(1200px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg)`;
    });
    card.addEventListener("pointerleave", () => (card.style.transform = ""));
  });

  return { pos };
}
