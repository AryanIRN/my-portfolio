/* ============================================================
   imanipour.nl · v3 · "go crazy edition"
   Vite · Three.js · GSAP (ScrollTrigger, SplitText, ScrambleText) · Lenis
   ============================================================ */
import "./styles/main.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import Lenis from "lenis";

import { SKILLS, ICONS, TAGS, ROLES, EMAIL, LINKEDIN } from "./data.js";
import { $, $$, on, toast, flash, setTheme, cycleTheme, currentTheme, THEMES, copyText } from "./modules/ui.js";
import { audio, sfx } from "./modules/audio.js";
import { createScene } from "./modules/scene.js";
import { runBoot } from "./modules/boot.js";
import { Terminal, setTerminalApi } from "./modules/terminal.js";
import { createPalette } from "./modules/palette.js";
import { createGame } from "./modules/game.js";
import { createLogSim } from "./modules/logsim.js";
import { initFingerprint } from "./modules/fingerprint.js";
import { createTagSphere } from "./modules/sphere.js";
import { initCursor } from "./modules/cursor.js";
import { initCrypt } from "./modules/crypt.js";
import { createMatrix } from "./modules/matrix.js";
import { ctf, initCtfForm, reveal } from "./modules/ctf.js";
import { downloadCV } from "./modules/cv.js";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesktop = () => matchMedia("(min-width: 900px)").matches;

/* ---------------- Thema herstellen ---------------- */
const savedTheme = localStorage.getItem("ai.theme");
if (savedTheme && THEMES[savedTheme]) setTheme(savedTheme, { silent: true });

/* ---------------- WebGL ---------------- */
let frames = 0, fpsT = 0;
const fpsEl = $("#hudFps");
const scene = createScene($("#webgl"), {
  reduced,
  onFrame(dt) {
    frames++; fpsT += dt;
    if (fpsT > 0.5) { fpsEl.textContent = `${Math.round(frames / fpsT)} FPS`; frames = 0; fpsT = 0; }
  },
});
const applyThemeToScene = () => { const t = currentTheme(); scene && scene.setColors(t.a, t.b); };
applyThemeToScene();

/* ---------------- Smooth scroll ---------------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
function goto(target) {
  const el = typeof target === "string" ? (target === "top" ? document.body : document.getElementById(target.replace("#", ""))) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el === document.body ? 0 : el, { offset: 0, duration: 1.6 });
  else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  sfx.whoosh();
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href").slice(1);
  e.preventDefault();
  closeMenu();
  goto(id || "top");
});

/* ---------------- Content renderen ---------------- */
$("#skillsList").innerHTML = SKILLS.map((s, i) => `
  <div class="skill" tabindex="0" style="--lvl:${s.lvl}">
    <span class="skill__n mono">${String(i + 1).padStart(2, "0")}</span>
    <span class="skill__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[s.icon]}</svg></span>
    <span class="skill__txt"><b>${s.name}</b><small>${s.sub}</small></span>
    <span class="skill__bar"><i></i></span>
  </div>`).join("");
createTagSphere(TAGS);
$("#skillsList").addEventListener("pointermove", (e) => {
  const c = e.target.closest(".skill");
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty("--mx", `${e.clientX - r.left}px`);
  c.style.setProperty("--my", `${e.clientY - r.top}px`);
});

/* ---------------- Modules ---------------- */
const cursor = initCursor();
const matrix = createMatrix();
const game = createGame();
const logsim = createLogSim();
initFingerprint();
initCrypt();
initCtfForm();

on("theme", (t) => {
  scene && scene.setColors(t.a, t.b);
  game && game.setAccent(t.a);
  logsim && logsim.setAccent(t.a);
});
logsim && logsim.setAccent(currentTheme().a);
game && game.setAccent(currentTheme().a);

async function cv() {
  const btn = $("#downloadCv");
  const lbl = btn.querySelector(".btn__label");
  const o = lbl.textContent;
  lbl.textContent = "Compileren…";
  btn.disabled = true;
  try { await downloadCV(); toast("CV gedownload", { icon: "⇩" }); sfx.success(); }
  catch (err) { console.error(err); toast("CV genereren mislukt, probeer opnieuw", { icon: "✕", kind: "err" }); }
  finally { lbl.textContent = o; btn.disabled = false; }
}
$("#downloadCv").addEventListener("click", cv);

function hackerMode(v) {
  const onNow = matrix.set(v);
  sfx.glitch();
  if (onNow) { setTheme("green", { silent: true }); toast("HACKER MODE: aan", { icon: "⌁" }); }
  return onNow;
}
function glitch() {
  document.documentElement.classList.add("glitching");
  sfx.glitch();
  scene && scene.pulse();
  setTimeout(() => document.documentElement.classList.remove("glitching"), 900);
}
function playGame() {
  goto("play");
  setTimeout(() => game && game.play(), 1500);
}

/* ---------------- Terminals ---------------- */
setTerminalApi({ cv, goto, matrix: (v) => hackerMode(v), game: playGame, glitch });
const inlineTerm = new Terminal($("#inlineTerminal"), { autoType: true });
const termx = $("#termx");
let bigTerm = null;
function openTerminal() {
  if (!termx.hidden) return;
  palette.close && !$("#palette").hidden && palette.close();
  termx.hidden = false;
  requestAnimationFrame(() => termx.classList.add("is-open"));
  if (!bigTerm) bigTerm = new Terminal($("#bigTerminal"), { onExit: closeTerminal, big: true });
  lenis && lenis.stop();
  setTimeout(() => bigTerm.input.focus(), 60);
  sfx.whoosh();
}
function closeTerminal() {
  if (termx.contains(document.activeElement)) document.activeElement.blur();
  termx.classList.remove("is-open");
  setTimeout(() => (termx.hidden = true), 300);
  lenis && lenis.start();
}
$("#termxClose").addEventListener("click", closeTerminal);
termx.addEventListener("click", (e) => { if (e.target === termx) closeTerminal(); });
$$("[data-open-terminal]").forEach((b) => b.addEventListener("click", () => { closeMenu(); openTerminal(); }));

/* ---------------- Command palette ---------------- */
const palette = createPalette(() => [
  { group: "Navigatie", label: "Naar boven", icon: "↑", run: () => goto("top") },
  { group: "Navigatie", label: "Over mij", icon: "01", run: () => goto("about") },
  { group: "Navigatie", label: "Projecten", icon: "02", run: () => goto("work") },
  { group: "Navigatie", label: "Arsenaal / skills", icon: "03", run: () => goto("skills") },
  { group: "Navigatie", label: "Journey", icon: "04", run: () => goto("journey") },
  { group: "Navigatie", label: "Speel FIREWALL", icon: "05", run: playGame },
  { group: "Navigatie", label: "Privacy recon", icon: "06", run: () => goto("privacy") },
  { group: "Navigatie", label: "Capture the Flag", icon: "⚑", run: () => goto("ctf") },
  { group: "Navigatie", label: "Contact", icon: "08", run: () => goto("contact") },
  { group: "Acties", label: "Open terminal", icon: ">_", hint: "`", run: openTerminal },
  { group: "Acties", label: "Download CV (PDF)", icon: "⇩", run: cv },
  { group: "Acties", label: "Kopieer e-mailadres", icon: "@", run: async () => { await copyText(EMAIL); toast(`${EMAIL} gekopieerd`, { icon: "✓" }); } },
  { group: "Acties", label: "Open LinkedIn", icon: "in", run: () => window.open(LINKEDIN, "_blank", "noopener") },
  { group: "Vibe", label: audio.enabled ? "Geluid uit" : "Geluid aan", icon: "♪", run: () => audio.toggle() },
  ...Object.entries(THEMES).map(([k, t]) => ({ group: "Vibe", label: `Thema: ${t.label}`, icon: "◐", run: () => setTheme(k) })),
  { group: "Vibe", label: matrix.on ? "Hacker mode uit" : "Hacker mode aan", icon: "⌁", run: () => hackerMode() },
  { group: "Vibe", label: "Ontplof de deeltjes", icon: "✺", run: () => { scene && scene.explode(); sfx.blast(); } },
  { group: "CTF", label: "Flag indienen", icon: "⚑", run: () => { openTerminal(); setTimeout(() => (bigTerm.input.value = "submit FLAG{"), 80); } },
  { group: "CTF", label: "Geef me een hint", icon: "?", run: () => { openTerminal(); setTimeout(() => bigTerm.exec("hint"), 120); } },
  { group: "CTF", label: "Reset CTF voortgang", icon: "↺", run: () => { ctf.reset(); toast("CTF gereset", { icon: "↺" }); } },
]);
$("#paletteBtn").addEventListener("click", () => palette.open());

/* ---------------- Nav tools ---------------- */
const soundBtn = $("#soundBtn");
const syncSound = (v) => { soundBtn.classList.toggle("is-on", v); soundBtn.setAttribute("aria-pressed", String(v)); };
audio.onChange(syncSound);
soundBtn.addEventListener("click", () => { audio.toggle(); toast(audio.enabled ? "Geluid aan 🔊" : "Geluid uit 🔇", { icon: "♪" }); });
$("#themeBtn").addEventListener("click", cycleTheme);
$("#flagHud").addEventListener("click", () => goto("ctf"));
// eerder geluid aangezet? dan bij eerste interactie weer aan (autoplay-regels).
addEventListener("pointerdown", function once() {
  if (audio.storedPref() && !audio.enabled) audio.set(true);
  removeEventListener("pointerdown", once);
});

const burger = $("#burger");
const menu = $("#mobileMenu");
function closeMenu() {
  if (!menu.classList.contains("is-open")) return;
  menu.classList.remove("is-open"); burger.classList.remove("is-open");
  burger.setAttribute("aria-expanded", "false"); menu.setAttribute("aria-hidden", "true");
  lenis && lenis.start();
}
burger.addEventListener("click", () => {
  const open = !menu.classList.contains("is-open");
  if (!open) return closeMenu();
  menu.classList.add("is-open"); burger.classList.add("is-open");
  burger.setAttribute("aria-expanded", "true"); menu.setAttribute("aria-hidden", "false");
  lenis && lenis.stop();
  sfx.whoosh();
  gsap.fromTo(menu.querySelectorAll("a, button"), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.05, duration: 0.6, ease: "expo.out" });
});

/* ---------------- Keyboard ---------------- */
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let kIdx = 0;
document.addEventListener("keydown", (e) => {
  if (document.body.classList.contains("is-booting")) return;
  const typing = e.target.matches("input, textarea");
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.toggle(); return; }
  if (e.key === "Escape") { if (!termx.hidden) closeTerminal(); closeMenu(); return; }
  if (typing) return;
  if (e.key === "`" || e.key === "~") { e.preventDefault(); termx.hidden ? openTerminal() : closeTerminal(); return; }
  if (e.key === "/") { e.preventDefault(); palette.open(); return; }

  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  kIdx = k === KONAMI[kIdx] ? kIdx + 1 : k === KONAMI[0] ? 1 : 0;
  if (kIdx === KONAMI.length) {
    kIdx = 0;
    hackerMode(true);
    scene && scene.explode();
    toast(reveal("konami"), { icon: "⚑", kind: "flag", ms: 6000 });
    ctf.award("konami");
  }
});

/* Logo 5× klikken = deeltjes-explosie */
let brandClicks = 0, brandT;
$("#brand").addEventListener("click", () => {
  brandClicks++;
  clearTimeout(brandT);
  brandT = setTimeout(() => (brandClicks = 0), 1200);
  if (brandClicks >= 5) { brandClicks = 0; scene && scene.explode(); sfx.blast(); toast("💥 Kaboom. Je hebt een easter egg gevonden (geen flag though).", { icon: "✺" }); }
});

on("ctf:complete", () => { scene && scene.explode(); hackerMode(true); setTimeout(() => hackerMode(false), 5000); });

/* ---------------- Console-banner ---------------- */
console.log(`%c
   ▄▄▄       ██▓
  ▒████▄    ▓██▒  imanipour.nl · v3
  ▒██  ▀█▄  ▒██▒  infrastructure & security
  ░██▄▄▄▄██ ░██░
   ▓█   ▓██▒░██░  `, `color:${currentTheme().a};font-family:monospace;font-weight:bold`);
console.log("%cHé, nieuwsgierig. Dat mag ik wel. 🕵️\n%cFLAG{c0ns0l3_c0wb0y}%c\nDien 'm in via de terminal: submit FLAG{...}", "font-size:13px", "color:#22c55e;font-family:monospace;font-size:15px;font-weight:bold;background:#000;padding:4px 8px", "color:inherit");

/* ---------------- Tab-titel ---------------- */
const baseTitle = document.title;
document.addEventListener("visibilitychange", () => {
  document.title = document.hidden ? "⚠ Verbinding verbroken…" : "🔐 Verbinding hersteld";
  if (!document.hidden) setTimeout(() => (document.title = baseTitle), 1600);
});

/* ---------------- Klok, uptime ---------------- */
const t0 = Date.now();
const clockEl = $("#clock"), upEl = $("#uptime");
setInterval(() => {
  clockEl.textContent = new Date().toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const s = Math.floor((Date.now() - t0) / 1000);
  upEl.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}, 1000);
$("#year").textContent = String(new Date().getFullYear());

/* ---------------- HUD ---------------- */
const hudXY = $("#hudXY"), hudPct = $("#hudPct"), hudSection = $("#hudSection");
const progressBar = $(".progress span");
addEventListener("pointermove", (e) => {
  hudXY.textContent = `X ${String(Math.round(e.clientX)).padStart(4, "0")} · Y ${String(Math.round(e.clientY)).padStart(4, "0")}`;
}, { passive: true });

const nav = $("#nav");
let lastY = 0;
function onScroll(y) {
  const h = document.documentElement.scrollHeight - innerHeight;
  const p = h > 0 ? y / h : 0;
  progressBar.style.transform = `scaleX(${p})`;
  hudPct.textContent = String(Math.round(p * 100)).padStart(3, "0") + "%";
  nav.classList.toggle("is-scrolled", y > 40);
  nav.classList.toggle("is-hidden", y > lastY && y > 400 && !menu.classList.contains("is-open"));
  lastY = y;
}
if (lenis) lenis.on("scroll", (l) => { onScroll(l.scroll); scene && scene.setVelocity(l.velocity); });
else addEventListener("scroll", () => onScroll(scrollY), { passive: true });

/* ---------------- Sectie → WebGL-vorm ---------------- */
const navLinks = $$("[data-nav]");
function sceneTriggers() {
$$("[data-scene]").forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec,
    start: "top 60%",
    end: "bottom 60%",
    onToggle(self) {
      if (!self.isActive) return;
      scene && scene.morphTo(sec.dataset.scene);
      hudSection.textContent = sec.dataset.label || "";
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${sec.id}`));
      if (scene && sec.id && sec !== document.querySelector(".hero")) sfx.whoosh();
    },
  });
});
}

/* ============================================================
   ANIMATIES
   ============================================================ */
function heroIntro() {
  const words = $$(".hero__word");
  const splits = words.map((w) => new SplitText(w, { type: "chars", charsClass: "char" }));
  const chars = splits.flatMap((s) => s.chars);
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.from(chars, { yPercent: 120, rotateX: -90, opacity: 0, duration: 1.4, stagger: 0.035 })
    .from(".hero__meta > *", { y: 20, opacity: 0, stagger: 0.1, duration: 1 }, 0.3)
    .from(".hero__bottom > *", { y: 30, opacity: 0, stagger: 0.12, duration: 1.1 }, 0.5)
    .from(".nav > *", { y: -30, opacity: 0, stagger: 0.08, duration: 1 }, 0.4)
    .from(".hud__c", { opacity: 0, duration: 1 }, 0.8)
    .from(".hero__scroll", { opacity: 0, y: 20, duration: 1 }, 1);
  // glitch-scramble op hover
  chars.forEach((c) => {
    const orig = c.textContent;
    c.addEventListener("pointerenter", () => {
      gsap.to(c, { duration: 0.5, scrambleText: { text: orig, chars: "!<>-_\\/[]{}—=+*^?#01", speed: 1 } });
      sfx.tick();
    });
  });
  // hero parallax bij scrollen
  gsap.to(".hero__name", { yPercent: -35, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero__bottom, .hero__meta", { opacity: 0, y: -60, ease: "none", scrollTrigger: { trigger: ".hero", start: "20% top", end: "70% top", scrub: true } });
}

function roleRotator() {
  const el = $("#roleRotator");
  let i = 0;
  setInterval(() => {
    i = (i + 1) % ROLES.length;
    if (reduced) { el.textContent = ROLES[i]; return; }
    gsap.to(el, { duration: 0.9, scrambleText: { text: ROLES[i], chars: "01<>/#$%&ABCDEFX", speed: 0.6 } });
  }, 2600);
}

function scrollAnims() {
  // Horizontale projecten (desktop)
  const mm = gsap.matchMedia();
  mm.add("(min-width: 900px)", () => {
    const tr = $("#workTrack");
    const dist = () => tr.scrollWidth - innerWidth + parseFloat(getComputedStyle(tr).paddingLeft || 0);
    const tween = gsap.to(tr, {
      x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: "#workPin", start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    $$(".case", tr).forEach((c, i) => {
      const kids = c.querySelectorAll(".case__title, .case__desc, .case__ps, .sim, .case__points, .case__vault, .case--outro > *");
      if (!kids.length) return;
      gsap.from(kids, {
        opacity: 0, y: 40, stagger: 0.08, duration: 1, ease: "expo.out",
        scrollTrigger: i === 0 ? { trigger: c, start: "top 75%" } : { trigger: c, containerAnimation: tween, start: "left 80%" },
      });
    });
  });
  mm.add("(max-width: 899px)", () => {
    gsap.utils.toArray(".case").forEach((c) => gsap.from(c, { opacity: 0, y: 60, duration: 1, ease: "expo.out", scrollTrigger: { trigger: c, start: "top 88%" } }));
  });

  // Sectie-titels: letters vliegen in
  $$("[data-split-title]").forEach((h) => {
    const s = new SplitText(h, { type: "chars,words", charsClass: "char" });
    gsap.from(s.chars, {
      yPercent: 110, opacity: 0, rotate: 8, stagger: 0.02, duration: 1, ease: "expo.out",
      scrollTrigger: { trigger: h, start: "top 85%" },
    });
  });
  $$(".shead").forEach((h) => {
    gsap.from(h.querySelectorAll(".shead__idx, .shead__meta"), { opacity: 0, x: -20, duration: 1, stagger: 0.1, scrollTrigger: { trigger: h, start: "top 85%" } });
  });

  // Statement: woord voor woord oplichten
  const st = $("[data-words]");
  if (st) {
    const s = new SplitText(st, { type: "words", wordsClass: "w" });
    gsap.fromTo(s.words, { opacity: 0.12 }, {
      opacity: 1, stagger: 0.05, ease: "none",
      scrollTrigger: { trigger: st, start: "top 80%", end: "bottom 45%", scrub: true },
    });
  }

  // Tellers
  $$("[data-count]").forEach((el) => {
    const end = Number(el.dataset.count), suf = el.dataset.suffix || "";
    const o = { v: 0 };
    gsap.to(o, {
      v: end, duration: 2, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 90%" },
      onUpdate: () => (el.textContent = Math.round(o.v) + suf),
    });
  });

  // Algemene reveal-batch
  const revealSel = ".stats li, .term-card, .about__body, .skill, .tl, .fp__hash, .privacy__lead, .ctf__lead, .flagc, .ctf__form, .crypt, .contact__links a, .game, .case__metrics li";
  gsap.set(revealSel, { opacity: 0, y: 50 });
  ScrollTrigger.batch(revealSel, {
    start: "top 92%",
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out", overwrite: true }),
  });

  // Inline terminal demo zodra in beeld
  ScrollTrigger.create({ trigger: "#inlineTerminal", start: "top 80%", once: true, onEnter: () => inlineTerm.demo() });

  // Marquee met scroll-velocity
  const track = $("#marquee");
  track.innerHTML += track.innerHTML;
  const mq = gsap.to(track, { xPercent: -50, ease: "none", duration: 26, repeat: -1 });
  if (lenis) {
    lenis.on("scroll", (l) => {
      const v = l.velocity;
      gsap.to(mq, { timeScale: Math.max(1, Math.abs(v) * 0.4) * (v < 0 ? -1 : 1), duration: 0.3, overwrite: true });
      gsap.to(track, { skewX: gsap.utils.clamp(-12, 12, -v * 0.4), duration: 0.4, overwrite: "auto" });
    });
  }

  // Timeline vullen
  gsap.fromTo("#timelineFill", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".timeline", start: "top 70%", end: "bottom 60%", scrub: true } });
  $$(".tl").forEach((t) => ScrollTrigger.create({ trigger: t, start: "top 65%", onEnter: () => t.classList.add("is-lit"), onLeaveBack: () => t.classList.remove("is-lit") }));

  // Skill-balken
  ScrollTrigger.batch(".skill", { start: "top 90%", onEnter: (els) => els.forEach((e) => e.classList.add("is-in")) });

  // Contact titel
  $$(".contact__title [data-split]").forEach((w, i) => {
    const s = new SplitText(w, { type: "chars", charsClass: "char" });
    gsap.from(s.chars, { yPercent: 120, opacity: 0, stagger: 0.04, duration: 1.2, ease: "expo.out", delay: i * 0.15, scrollTrigger: { trigger: ".contact__title", start: "top 85%" } });
  });

  // P-01 vault log
  const vlog = $("#vaultLog");
  const vlines = ["> scenario A: immutable back-ups", "> scenario B: air-gapped kopie", "> scenario C: MFA + least privilege", "> impact-analyse: ✓", "> advies → management ✓"];
  let vi = 0, vt = null;
  ScrollTrigger.create({
    trigger: ".case__vault", start: "top 95%", end: "bottom top",
    onToggle(self) {
      clearInterval(vt);
      if (!self.isActive) return;
      vt = setInterval(() => {
        const p = document.createElement("p");
        p.textContent = vlines[vi % vlines.length];
        vlog.appendChild(p);
        if (vlog.children.length > 4) vlog.firstElementChild.remove();
        vi++;
      }, 900);
    },
  });
}

/* ---------------- Start ---------------- */
// alles vóór de boot klaarzetten (zodat er niks "flitst")
roleRotator();
scrollAnims();
sceneTriggers();

runBoot({ reduced }).then(() => {
  lenis && lenis.start();
  if (!reduced) heroIntro();
  ScrollTrigger.refresh();
  if (!ctf.count) setTimeout(() => toast("Tip: druk op ` voor de terminal of ⌘K voor alles. Er zijn 7 flags verstopt.", { icon: "⚑", ms: 6000 }), 2600);
});

// lettertypes geladen → afmetingen kloppen pas echt
document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
