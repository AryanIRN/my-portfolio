/* 3D tag-sphere: CSS-transforms, sleepbaar met traagheid. */
import { $, escapeHtml as esc } from "./ui.js";
import { sfx } from "./audio.js";

export function createTagSphere(tags) {
  const host = $("#tagSphere");
  if (!host) return;
  host.innerHTML = tags.map((t) => `<span class="sphere__tag">${esc(t)}</span>`).join("");
  const els = Array.from(host.children);
  const n = els.length;
  const base = els.map((_, i) => {
    const k = i + 0.5;
    const phi = Math.acos(1 - (2 * k) / n);
    const th = Math.PI * (1 + Math.sqrt(5)) * k;
    return [Math.cos(th) * Math.sin(phi), Math.cos(phi), Math.sin(th) * Math.sin(phi)];
  });

  let R = 200;
  let rx = 0.3, ry = 0, vx = 0.0015, vy = 0.004;
  let drag = false, lx = 0, ly = 0, visible = false;

  const resize = () => { R = Math.min(host.clientWidth, host.clientHeight) * (host.clientWidth < 500 ? 0.36 : 0.42); };
  new ResizeObserver(resize).observe(host);

  host.addEventListener("pointerdown", (e) => { drag = true; lx = e.clientX; ly = e.clientY; host.setPointerCapture(e.pointerId); });
  host.addEventListener("pointermove", (e) => {
    if (!drag) return;
    vy = (e.clientX - lx) * 0.0009; vx = -(e.clientY - ly) * 0.0009;
    lx = e.clientX; ly = e.clientY;
  });
  const up = () => (drag = false);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", up);
  els.forEach((el) => el.addEventListener("pointerenter", () => sfx.tick()));

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

  (function loop() {
    if (visible) {
      rx += vx; ry += vy;
      if (!drag) { vx += (0.0012 - vx) * 0.02; vy += (0.0035 - vy) * 0.02; }
      const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
      for (let i = 0; i < n; i++) {
        const [x0, y0, z0] = base[i];
        const x1 = x0 * cy + z0 * sy;
        const z1 = -x0 * sy + z0 * cy;
        const y2 = y0 * cx - z1 * sx;
        const z2 = y0 * sx + z1 * cx;
        const s = (z2 + 2) / 3;
        const el = els[i];
        el.style.transform = `translate(-50%,-50%) translate3d(${x1 * R}px, ${y2 * R}px, 0) scale(${0.55 + s * 0.6})`;
        el.style.opacity = String(0.15 + s * 0.85);
        el.style.zIndex = String(Math.round(s * 100));
      }
    }
    requestAnimationFrame(loop);
  })();
}
