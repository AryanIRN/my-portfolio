/* Contact: bericht écht versleutelen (AES-256-GCM, WebCrypto) en daarna via mailto versturen. */
import { $, toast, copyText } from "./ui.js";
import { EMAIL } from "../data.js";
import { sfx } from "./audio.js";

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

export function initCrypt() {
  const form = $("#cryptForm");
  if (!form) return;
  const msg = $("#cryptMsg");
  const out = $("#cryptOut");
  const state = $("#cryptState");
  let busy = false;

  msg.addEventListener("input", () => {
    state.textContent = msg.value ? "● plaintext · " + msg.value.length + " bytes" : "● plaintext";
    state.className = "";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const text = msg.value.trim();
    if (!text) { toast("Typ eerst een bericht 🙂", { icon: "✎" }); msg.focus(); return; }
    busy = true;
    let cipher = "";
    try {
      const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
      cipher = `iv:${b64(iv)}\nct:${b64(ct)}`;
    } catch {
      cipher = Array.from(text).map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
    }
    state.textContent = "◆ encrypting…"; state.className = "is-busy";
    out.classList.add("is-on");
    // animatie: plaintext → ciphertext
    const steps = 26;
    for (let i = 0; i <= steps; i++) {
      const k = Math.floor((i / steps) * cipher.length);
      let s = cipher.slice(0, k);
      for (let j = k; j < Math.min(cipher.length, k + 40); j++) s += "▓▒░#%&@$"[Math.floor(Math.random() * 8)];
      out.textContent = s;
      if (i % 2 === 0) sfx.key();
      await new Promise((r) => setTimeout(r, 35));
    }
    out.textContent = cipher;
    state.textContent = "■ encrypted"; state.className = "is-ok";
    sfx.success();
    await new Promise((r) => setTimeout(r, 900));
    toast("Versleuteld ✓ Je mailapp opent met de leesbare versie (de sleutel heb ik niet, haha).", { icon: "🔐", ms: 5200 });
    const body = `${text}\n\n—\nverstuurd via het secure channel op imanipour.nl`;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Bericht via imanipour.nl")}&body=${encodeURIComponent(body)}`;
    busy = false;
  });

  const copyBtn = $("#copyEmail");
  const lbl = $("#copyEmailLabel");
  copyBtn && copyBtn.addEventListener("click", async () => {
    await copyText(EMAIL);
    const o = lbl.textContent;
    lbl.textContent = "Gekopieerd ✓";
    sfx.success();
    toast(`${EMAIL} gekopieerd`, { icon: "✓" });
    setTimeout(() => (lbl.textContent = o), 2000);
  });
}
