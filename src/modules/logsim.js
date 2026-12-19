/* ============================================================
   Live simulatie van project P-02: log routing.
   Oud model: alles naar het dure SIEM (en dus niet alles loggen).
   Nieuw model: router splitst → alles archief, incidenten → SOC.
   ============================================================ */
import { $ } from "./ui.js";
import { sfx } from "./audio.js";

export function createLogSim() {
  const canvas = $("#simCanvas");
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  const el = {
    events: $("#simEvents"), cost: $("#simCost"), dropped: $("#simDropped"), inc: $("#simIncidents"),
  };
  let W = 0, H = 0, dpr = 1;
  let mode = "new";
  let parts = [];
  let events = 0, dropped = 0, incidents = 0;
  let cost = 0, costTarget = 100;
  let spawnAcc = 0, visible = false, t = 0;
  let accent = "#3b82f6";

  const nodeW = () => Math.max(84, Math.min(130, W * 0.18));
  const N = () => {
    const m = nodeW() / 2 + 6;
    return {
      src: { x: Math.max(W * 0.09, m), y: H * 0.5, label: "BRON", sub: "alle logs" },
      rtr: { x: W * 0.46, y: H * 0.5, label: "LOG ROUTER", sub: "splitst" },
      siem: { x: Math.min(W * 0.86, W - m), y: H * 0.22, label: "SIEM → SOC", sub: "€€€ / GB" },
      obj: { x: Math.min(W * 0.86, W - m), y: H * 0.78, label: "OBJECT STORAGE", sub: "€ / GB" },
    };
  };

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  new ResizeObserver(resize).observe(canvas);

  function quad(a, b, k, bend = 0) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + bend;
    const u = 1 - k;
    return { x: u * u * a.x + 2 * u * k * mx + k * k * b.x, y: u * u * a.y + 2 * u * k * my + k * k * b.y };
  }

  function spawn() {
    const bad = Math.random() < 0.12;
    events++;
    const n = N();
    if (mode === "old") {
      const drop = Math.random() < 0.42;
      parts.push({ seg: [n.src, n.siem], k: 0, sp: 0.42 + Math.random() * 0.2, bad, drop, dropAt: 0.35 + Math.random() * 0.3, final: "siem", off: (Math.random() - 0.5) * 18 });
    } else {
      parts.push({ seg: [n.src, n.rtr], k: 0, sp: 0.6 + Math.random() * 0.25, bad, stage: 1, off: (Math.random() - 0.5) * 18 });
    }
  }

  function setMode(m) {
    mode = m;
    costTarget = m === "old" ? 1700 : 100;
    parts = [];
    events = 0; dropped = 0; incidents = 0;
    document.querySelectorAll("#sim [data-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.mode === m));
    canvas.closest(".sim").dataset.mode = m;
    sfx.click();
  }
  document.querySelectorAll("#sim [data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));

  function node(n, active, color) {
    ctx.save();
    const w = nodeW(), h = 40;
    ctx.globalAlpha = active ? 1 : 0.25;
    ctx.shadowBlur = active ? 20 : 0; ctx.shadowColor = color;
    ctx.fillStyle = "rgba(10,14,22,0.92)";
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    roundRect(n.x - w / 2, n.y - h / 2, w, h, 9);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `700 ${W < 500 ? 8 : 10}px JetBrains Mono, monospace`;
    ctx.fillText(n.label, n.x, n.y - 6);
    ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.font = `500 ${W < 500 ? 7 : 9}px JetBrains Mono, monospace`;
    ctx.fillText(n.sub, n.x, n.y + 8);
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wire(a, b, active, color) {
    ctx.save();
    ctx.globalAlpha = active ? 0.5 : 0.1;
    ctx.strokeStyle = color; ctx.setLineDash([3, 5]); ctx.lineDashOffset = -t * 30; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k <= 1.001; k += 0.05) { const p = quad(a, b, k); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    ctx.stroke();
    ctx.restore();
  }

  function frame(dt) {
    t += dt;
    const n = N();
    spawnAcc += dt * (mode === "old" ? 26 : 34);
    while (spawnAcc > 1) { spawn(); spawnAcc--; }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.k += p.sp * dt;
      if (p.drop && p.k > p.dropAt) { dropped++; p.drop = false; p.dead = 1; }
      if (p.dead !== undefined) { p.dead -= dt * 2.5; p.k -= p.sp * dt; if (p.dead <= 0) parts.splice(i, 1); continue; }
      if (p.k >= 1) {
        if (p.stage === 1) {
          // router: alles naar archief, incidenten óók naar SIEM
          p.seg = [n.rtr, n.obj]; p.k = 0; p.stage = 2; p.final = "obj";
          if (p.bad) parts.push({ seg: [n.rtr, n.siem], k: 0, sp: p.sp, bad: true, stage: 2, final: "siem", off: p.off });
        } else {
          if (p.final === "siem" && p.bad) incidents++;
          parts.splice(i, 1);
        }
      }
    }
    cost += (costTarget - cost) * Math.min(1, dt * 2.5);

    // draw
    ctx.clearRect(0, 0, W, H);
    const red = "#ef4444";
    if (mode === "old") {
      wire(n.src, n.siem, true, red);
    } else {
      wire(n.src, n.rtr, true, accent); wire(n.rtr, n.obj, true, accent); wire(n.rtr, n.siem, true, red);
    }
    for (const p of parts) {
      const [a, b] = p.seg;
      const q = quad(a, b, p.k);
      const y = q.y + p.off * Math.sin(p.k * Math.PI);
      if (p.dead !== undefined) {
        ctx.globalAlpha = Math.max(p.dead, 0);
        ctx.strokeStyle = red; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(q.x - 4, y - 4); ctx.lineTo(q.x + 4, y + 4); ctx.moveTo(q.x + 4, y - 4); ctx.lineTo(q.x - 4, y + 4); ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.fillStyle = p.bad ? red : accent;
      ctx.shadowBlur = p.bad ? 12 : 6; ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath(); ctx.arc(q.x, y, p.bad ? 3 : 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    node(n.src, true, accent);
    node(n.rtr, mode === "new", accent);
    node(n.siem, true, red);
    node(n.obj, mode === "new", accent);

    if (mode === "old") {
      ctx.fillStyle = red; ctx.font = "700 10px JetBrains Mono, monospace"; ctx.textAlign = "center";
      ctx.globalAlpha = 0.6 + Math.sin(t * 6) * 0.4;
      ctx.fillText("⚠ BUDGET OP · LOGS GEDROPT", W * 0.48, H * 0.9);
      ctx.globalAlpha = 1;
    }

    el.events.textContent = events.toLocaleString("nl-NL");
    el.cost.textContent = "€ " + Math.round(cost).toLocaleString("nl-NL");
    el.dropped.textContent = dropped.toLocaleString("nl-NL");
    el.inc.textContent = incidents.toLocaleString("nl-NL");
  }

  let last = performance.now();
  (function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (visible && !document.hidden && W > 0) frame(dt);
    requestAnimationFrame(loop);
  })(last);

  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.05 }).observe(canvas);
  resize();
  canvas.closest(".sim").dataset.mode = mode;

  return { setAccent(a) { accent = a; } };
}
