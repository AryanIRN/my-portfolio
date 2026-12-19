/* ============================================================
   Recon-demo: wat een site lokaal over je browser kan weten.
   Alles blijft in je browser. Er wordt niets verstuurd.
   ============================================================ */
import { $, escapeHtml as esc } from "./ui.js";

function browserName(ua) {
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Onbekend";
}
function osName(ua) {
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/Mac OS X/.test(ua)) return "macOS";
  if (/Windows/.test(ua)) return "Windows";
  if (/Linux/.test(ua)) return "Linux";
  return "Onbekend";
}
function gpu() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
    if (!gl) return "geen WebGL";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return String(r).replace(/ANGLE \((.*)\)/, "$1").split(",").slice(0, 2).join(",").slice(0, 60);
  } catch { return "geblokkeerd 👍"; }
}
function canvasPrint() {
  try {
    const c = document.createElement("canvas");
    c.width = 240; c.height = 60;
    const x = c.getContext("2d");
    x.textBaseline = "top"; x.font = "16px Arial"; x.fillStyle = "#f60"; x.fillRect(100, 1, 62, 20);
    x.fillStyle = "#069"; x.fillText("imanipour.nl 🔐 <canvas>", 2, 15);
    x.fillStyle = "rgba(102,204,0,0.7)"; x.fillText("imanipour.nl 🔐 <canvas>", 4, 17);
    return c.toDataURL();
  } catch { return ""; }
}
async function hash(str) {
  if (!(window.crypto && crypto.subtle)) {
    let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(16).padStart(8, "0");
  }
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(b)).map((v) => v.toString(16).padStart(2, "0")).join("");
}

export async function collect() {
  const ua = navigator.userAgent;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const conn = navigator.connection;
  const items = [
    ["Browser", browserName(ua)],
    ["Besturingssysteem", osName(ua)],
    ["Tijdzone", tz],
    ["Taal", (navigator.languages || [navigator.language]).slice(0, 3).join(", ")],
    ["Scherm", `${screen.width}×${screen.height} @${window.devicePixelRatio}x`],
    ["Venster", `${window.innerWidth}×${window.innerHeight}`],
    ["CPU-cores", navigator.hardwareConcurrency || "verborgen"],
    ["Geheugen", navigator.deviceMemory ? `≈ ${navigator.deviceMemory} GB` : "verborgen"],
    ["GPU", gpu()],
    ["Touchscreen", navigator.maxTouchPoints > 0 ? `ja (${navigator.maxTouchPoints} punten)` : "nee"],
    ["Dark mode", matchMedia("(prefers-color-scheme: dark)").matches ? "aan" : "uit"],
    ["Verbinding", conn && conn.effectiveType ? conn.effectiveType.toUpperCase() : "verborgen"],
    ["Do Not Track", navigator.doNotTrack === "1" ? "aan" : "uit"],
    ["Cookies", navigator.cookieEnabled ? "toegestaan" : "geblokkeerd"],
  ];
  const fp = await hash(items.map((i) => i[1]).join("|") + canvasPrint());
  return { items, fp };
}

export function initFingerprint() {
  const host = $("#fingerprint");
  const hashEl = $("#fpHash");
  if (!host) return;
  let done = false;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || done) return;
    done = true;
    io.disconnect();
    const { items, fp } = await collect();
    host.innerHTML = items.map(([k, v], i) => `
      <div class="fp__item" style="--i:${i}">
        <span class="fp__k mono">${esc(k)}</span>
        <span class="fp__v" data-final="${esc(v)}">${"░".repeat(Math.min(String(v).length, 14))}</span>
      </div>`).join("");
    host.querySelectorAll(".fp__v").forEach((v, i) => {
      setTimeout(() => decode(v, v.dataset.final), 200 + i * 110);
    });
    setTimeout(() => decode(hashEl, fp.slice(0, 32)), 200 + items.length * 110);
  }, { threshold: 0.25 });
  io.observe(host);
}

const GLYPHS = "!<>-_\\/[]{}—=+*^?#01ABCDEF";
export function decode(el, final, dur = 700) {
  if (!el) return;
  const start = performance.now();
  const len = final.length;
  (function step(now) {
    const p = Math.min((now - start) / dur, 1);
    const n = Math.floor(p * len);
    let s = final.slice(0, n);
    for (let i = n; i < len; i++) s += final[i] === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    el.textContent = s;
    if (p < 1) requestAnimationFrame(step);
    else el.classList.add("is-done");
  })(start);
}
