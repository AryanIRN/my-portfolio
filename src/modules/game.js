/* ============================================================
   FIREWALL: een klein arcade-spel op canvas.
   Blokkeer malware, laat legit verkeer door, red de server.
   ============================================================ */
import { $ } from "./ui.js";
import { sfx } from "./audio.js";
import { ctf, reveal } from "./ctf.js";
import { toast } from "./ui.js";

const TYPES = {
  mal:    { color: "#ef4444", hp: 1, pts: 100, r: 13, speed: 1 },
  ransom: { color: "#a855f7", hp: 3, pts: 300, r: 17, speed: 0.7 },
  legit:  { color: "#22c55e", hp: 1, pts: -150, r: 12, speed: 0.9 },
  patch:  { color: "#facc15", hp: 1, pts: 50, r: 12, speed: 0.8 },
};

export function createGame() {
  const wrap = $("#game");
  const canvas = $("#gameCanvas");
  if (!wrap || !canvas) return null;
  const ctx = canvas.getContext("2d");
  const ui = {
    score: $("#gScore"), combo: $("#gCombo"), level: $("#gLevel"), lives: $("#gLives"), best: $("#gBest"),
    overlay: $("#gameOverlay"), title: $("#gTitle"), msg: $("#gMsg"), start: $("#gStart"),
  };
  let W = 0, H = 0, dpr = 1;
  let state = "idle";
  let packets = [], parts = [], rings = [], floaters = [];
  let score = 0, combo = 1, lives = 3, level = 1, spawnT = 0, time = 0, shake = 0, lastHit = 0;
  let best = Number(localStorage.getItem("ai.best") || 0);
  let accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3b82f6";
  let raf = null, last = 0, visible = false, awarded = false;
  ui.best.textContent = best;

  function resize() {
    const r = wrap.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state !== "play") draw();
  }
  new ResizeObserver(resize).observe(wrap);

  const core = () => ({ x: W / 2, y: H / 2, r: Math.min(W, H) * 0.075 + 10 });

  function spawn() {
    const roll = Math.random();
    let type = "mal";
    if (roll < 0.22) type = "legit";
    else if (roll < 0.22 + Math.min(0.08 + level * 0.025, 0.25)) type = "ransom";
    else if (roll > 0.975) type = "patch";
    const T = TYPES[type];
    const a = Math.random() * Math.PI * 2;
    const R = Math.hypot(W, H) / 2 + 30;
    const c = core();
    const speed = (55 + level * 11 + Math.random() * 25) * T.speed;
    packets.push({
      type, x: c.x + Math.cos(a) * R, y: c.y + Math.sin(a) * R, a, hp: T.hp, r: T.r,
      speed, wob: Math.random() * 10, label: type === "legit" ? ["GET", "DNS", "TLS", "ACK"][Math.floor(Math.random() * 4)] : type === "mal" ? ["0xDEAD", "SQLi", "XSS", "RCE", "C2"][Math.floor(Math.random() * 5)] : type === "ransom" ? "LOCKR" : "PATCH",
    });
  }

  function burst(x, y, color, n = 18, sp = 220) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * sp;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color, size: 1 + Math.random() * 2.5 });
    }
    rings.push({ x, y, r: 4, life: 1, color });
  }
  function floater(x, y, txt, color) { floaters.push({ x, y, txt, color, life: 1 }); }

  function updateUI() {
    ui.score.textContent = score;
    ui.combo.textContent = "x" + combo;
    ui.level.textContent = level;
    ui.lives.textContent = "♥".repeat(Math.max(lives, 0)) + "♡".repeat(Math.max(0, 3 - lives));
  }

  function start() {
    packets = []; parts = []; rings = []; floaters = [];
    score = 0; combo = 1; lives = 3; level = 1; spawnT = 0; time = 0; shake = 0;
    state = "play";
    ui.overlay.classList.add("is-hidden");
    accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || accent;
    updateUI();
    sfx.boot();
    last = performance.now();
    loop(last);
  }

  let idle = () => {};
  function over() {
    state = "over";
    if (score > best) { best = score; localStorage.setItem("ai.best", best); ui.best.textContent = best; }
    ui.title.textContent = lives <= 0 ? "SYSTEM BREACHED" : "GAME OVER";
    ui.msg.textContent = `Score: ${score}. ${score >= 1000 ? "Server gered. Respect." : "Haal 1000 punten voor de flag."} Best: ${best}`;
    ui.start.querySelector(".btn__label").textContent = "Opnieuw";
    ui.overlay.classList.remove("is-hidden");
    sfx.error();
    idle();
  }

  function hitTest(px, py) {
    if (state !== "play") return;
    let best = null, bd = Infinity;
    for (const p of packets) {
      const d = Math.hypot(p.x - px, p.y - py);
      if (d < p.r + 16 && d < bd) { best = p; bd = d; }
    }
    if (!best) { combo = 1; updateUI(); return; }
    const p = best;
    p.hp--;
    if (p.type === "legit") {
      score = Math.max(0, score + TYPES.legit.pts); combo = 1; shake = 10;
      burst(p.x, p.y, "#22c55e", 10, 120);
      floater(p.x, p.y, "FALSE POSITIVE -150", "#22c55e");
      packets.splice(packets.indexOf(p), 1);
      sfx.error();
    } else if (p.hp <= 0) {
      if (p.type === "patch") { lives = Math.min(3, lives + 1); floater(p.x, p.y, "+1 INTEGRITY", "#facc15"); sfx.success(); }
      const gain = TYPES[p.type].pts * combo;
      score += gain;
      if (p.type !== "patch") floater(p.x, p.y, `+${gain}`, TYPES[p.type].color);
      combo = Math.min(combo + 1, 8);
      burst(p.x, p.y, TYPES[p.type].color, p.type === "ransom" ? 34 : 18);
      packets.splice(packets.indexOf(p), 1);
      sfx.blast();
    } else {
      burst(p.x, p.y, TYPES[p.type].color, 6, 90);
      p.r *= 0.86;
      sfx.click();
    }
    lastHit = time;
    updateUI();
    if (score >= 1000 && !awarded && !ctf.has("game")) {
      awarded = true;
      toast(reveal("game"), { icon: "⚑", kind: "flag", ms: 6000 });
      ctf.award("game");
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect();
    hitTest(e.clientX - r.left, e.clientY - r.top);
  });

  function step(dt) {
    time += dt;
    level = 1 + Math.floor(time / 18);
    spawnT -= dt;
    const interval = Math.max(0.28, 1.15 - level * 0.1);
    if (spawnT <= 0) { spawn(); if (level > 3 && Math.random() < 0.3) spawn(); spawnT = interval; }

    const c = core();
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy);
      p.wob += dt * 3;
      const nx = dx / d, ny = dy / d;
      p.x += (nx * p.speed + -ny * Math.sin(p.wob) * 18) * dt;
      p.y += (ny * p.speed + nx * Math.sin(p.wob) * 18) * dt;
      if (d < c.r + p.r * 0.5) {
        packets.splice(i, 1);
        if (p.type === "legit") { score += 25 * combo; floater(c.x, c.y - c.r - 10, "+25 OK", "#22c55e"); sfx.tick(); }
        else if (p.type === "patch") { /* gemiste patch: jammer */ }
        else {
          lives -= p.type === "ransom" ? 2 : 1; combo = 1; shake = 18;
          burst(c.x, c.y, "#ef4444", 40, 320);
          floater(c.x, c.y - c.r - 10, "BREACH!", "#ef4444");
          sfx.hit();
          if (lives <= 0) { updateUI(); over(); return; }
        }
        updateUI();
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy *= 0.94; q.life -= dt * 1.6;
      if (q.life <= 0) parts.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) { const g = rings[i]; g.r += dt * 160; g.life -= dt * 2.2; if (g.life <= 0) rings.splice(i, 1); }
    for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i]; f.y -= dt * 40; f.life -= dt * 1.1; if (f.life <= 0) floaters.splice(i, 1); }
    shake *= 0.86;
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const c = core();

    // radar grid
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let r = c.r * 2; r < Math.max(W, H); r += c.r * 1.6) { ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, c.y); ctx.lineTo(W, c.y); ctx.moveTo(c.x, 0); ctx.lineTo(c.x, H); ctx.stroke();

    // radar sweep
    const sweep = (time * 1.4) % (Math.PI * 2);
    const grd = ctx.createConicGradient ? ctx.createConicGradient(sweep, c.x, c.y) : null;
    if (grd) {
      grd.addColorStop(0, hexA(accent, 0.18)); grd.addColorStop(0.08, hexA(accent, 0)); grd.addColorStop(1, hexA(accent, 0));
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(W, H), 0, Math.PI * 2); ctx.fill();
    }

    // core
    const pulse = 1 + Math.sin(time * 4) * 0.04;
    ctx.shadowBlur = 30; ctx.shadowColor = accent;
    ctx.strokeStyle = accent; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.3;
      const x = c.x + Math.cos(a) * c.r * pulse, y = c.y + Math.sin(a) * c.r * pulse;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = hexA(accent, 0.12); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.max(10, c.r * 0.28)}px JetBrains Mono, monospace`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("SERVER", c.x, c.y);

    // packets
    for (const p of packets) {
      const T = TYPES[p.type];
      ctx.shadowBlur = 18; ctx.shadowColor = T.color;
      ctx.fillStyle = hexA(T.color, 0.18); ctx.strokeStyle = T.color; ctx.lineWidth = 2;
      ctx.beginPath();
      if (p.type === "ransom") {
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + time * 2; const x = p.x + Math.cos(a) * p.r, y = p.y + Math.sin(a) * p.r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.closePath();
      } else ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = T.color; ctx.font = "600 9px JetBrains Mono, monospace";
      ctx.fillText(p.label, p.x, p.y - p.r - 8);
      if (p.type === "ransom") { ctx.fillStyle = "#fff"; ctx.fillText(String(p.hp), p.x, p.y + 1); }
      // trail
      ctx.strokeStyle = hexA(T.color, 0.25); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - Math.cos(Math.atan2(c.y - p.y, c.x - p.x)) * 30, p.y - Math.sin(Math.atan2(c.y - p.y, c.x - p.x)) * 30); ctx.stroke();
    }
    for (const q of parts) { ctx.globalAlpha = Math.max(q.life, 0); ctx.fillStyle = q.color; ctx.fillRect(q.x, q.y, q.size, q.size); }
    for (const g of rings) { ctx.globalAlpha = Math.max(g.life, 0); ctx.strokeStyle = g.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.font = "700 12px JetBrains Mono, monospace";
    for (const f of floaters) { ctx.globalAlpha = Math.max(f.life, 0); ctx.fillStyle = f.color; ctx.fillText(f.txt, f.x, f.y); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function loop(now) {
    if (state !== "play") { draw(); return; }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (visible && !document.hidden) { step(dt); draw(); }
    raf = requestAnimationFrame(loop);
  }

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) last = performance.now();
  }, { threshold: 0.3 }).observe(wrap);

  ui.start.addEventListener("click", start);
  resize();
  // idle preview (radar draait door als er niet gespeeld wordt)
  idle = function () {
    if (state === "play") return;
    if (visible && !document.hidden) { time += 1 / 60; draw(); }
    requestAnimationFrame(idle);
  };
  idle();

  return {
    play: start,
    setAccent(a) { accent = a; },
  };
}

function hexA(hex, a) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
