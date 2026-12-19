/* ============================================================
   Boot sequence: BIOS-achtige log → ACCESS GRANTED → kies geluid.
   ============================================================ */
import { $ } from "./ui.js";
import { audio, sfx } from "./audio.js";

const LINES = [
  ["ImanipourOS BIOS v3.0.0 · (c) 2026", "dim"],
  ["CPU: Curiosity Core™ @ ∞ GHz ......... ", "ok"],
  ["Memory test: 17x efficiency ........... ", "ok"],
  ["Mounting /dev/portfolio ............... ", "ok"],
  ["Loading kernel modules: three, gsap, lenis ", "ok"],
  ["Starting firewall (default deny) ...... ", "ok"],
  ["Verifying TLS 1.3 certificate chain ... ", "ok"],
  ["Initialising particle engine (WebGL) .. ", "ok"],
  ["Hiding 7 flags in plain sight ......... ", "ok"],
  ["Checking for intruders ................ ", "warn"],
  ["  → 1 visitor detected. Status: welcome ", ""],
  ["Decrypting identity: ARYAN IMANIPOUR .. ", "ok"],
];

export function runBoot({ reduced }) {
  return new Promise((resolve) => {
    const boot = $("#boot");
    const log = $("#bootLog");
    const bar = $("#bootBar");
    const pct = $("#bootPct");
    const gate = $("#bootGate");
    const quick = sessionStorage.getItem("ai.booted") === "1";
    let skip = false;

    const finish = (withSound) => {
      if (finish.done) return;
      finish.done = true;
      document.removeEventListener("keydown", onKey);
      if (withSound !== null) audio.set(withSound);
      if (audio.enabled) sfx.granted();
      sessionStorage.setItem("ai.booted", "1");
      boot.classList.add("is-out");
      document.body.classList.remove("is-booting");
      setTimeout(() => { boot.remove(); }, 1300);
      resolve();
    };
    const onKey = (e) => {
      if (!gate.classList.contains("is-in")) {
        if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { skip = true; }
        return;
      }
      if (e.key === "Enter") finish(true);
      if (e.key === "Escape") finish(false);
    };
    document.addEventListener("keydown", onKey);
    $("#enterSound").addEventListener("click", () => finish(true));
    $("#enterSilent").addEventListener("click", () => finish(false));
    boot.addEventListener("click", (e) => { if (!e.target.closest("button")) skip = true; });

    if (reduced || quick) {
      // Herhaalbezoek of reduced motion: kort en zonder poort.
      log.innerHTML = `<p><span class="b-dim">session restored</span> <span class="b-ok">[ OK ]</span></p>`;
      bar.style.width = "100%"; pct.textContent = "100%";
      setTimeout(() => finish(null), reduced ? 50 : 450);
      return;
    }

    let i = 0;
    const total = LINES.length;
    const step = () => {
      if (skip) { while (i < total) addLine(i++); return openGate(); }
      if (i >= total) return openGate();
      addLine(i++);
      setTimeout(step, 90 + Math.random() * 130);
    };
    function addLine(k) {
      const [txt, st] = LINES[k];
      const p = document.createElement("p");
      const tag = st === "ok" ? '<span class="b-ok">[ OK ]</span>' : st === "warn" ? '<span class="b-warn">[WARN]</span>' : "";
      p.innerHTML = `<span class="${st === "dim" ? "b-dim" : ""}">${txt}</span>${tag}`;
      log.appendChild(p);
      const v = Math.round(((k + 1) / total) * 100);
      bar.style.width = v + "%";
      pct.textContent = String(v).padStart(3, "0") + "%";
    }
    function openGate() {
      gate.classList.add("is-in");
      boot.classList.add("is-gate");
      setTimeout(() => $("#enterSound").focus({ preventScroll: true }), 50);
    }
    setTimeout(step, 300);
  });
}
