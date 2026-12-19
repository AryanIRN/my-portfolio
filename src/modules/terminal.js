/* ============================================================
   Een échte (nou ja…) terminal. Met history, tab-completion,
   een nep-filesystem, sudo, een paar flags en veel onzin.
   ============================================================ */
import { SKILLS, EMAIL, LINKEDIN, FLAGS } from "../data.js";
import { escapeHtml as esc, setTheme, THEMES, copyText, toast } from "./ui.js";
import { audio, sfx } from "./audio.js";
import { ctf, reveal } from "./ctf.js";

let API = {};
export const setTerminalApi = (api) => (API = { ...API, ...api });

const SECRET_B64 = "RkxBR3toMWRkM25fZjFsM3NfNHIzX24wdF9zM2N1cjN9";
const START = Date.now();

const FS = {
  "~": {
    "about.txt": () => [
      "Aryan Imanipour",
      "──────────────",
      "Infrastructure & Security. Trainee Cyber Security.",
      "Combineert technische diepgang met een zakelijke blik op veiligheid.",
      "Geen security om de security, maar oplossingen die aantoonbaar",
      "risico verlagen én kosten besparen.",
    ],
    "focus.txt": () => ["infrastructuur · security · kostenoptimalisatie · zero trust"],
    "contact.txt": () => [`email     ${EMAIL}`, `linkedin  /in/aryan-imanipour`, "", "tip: typ 'email' om te kopiëren"],
    "skills.txt": () => SKILLS.map((s) => `- ${s.name}`),
    "motto.txt": () => ["“Security is één grote puzzel. En die los ik graag op.”"],
    projects: {
      "backup-security.md": () => [
        "# Adviesrapport Back-up Security",
        "klant:    Belastingdienst",
        "doel:     ongeautoriseerde toegang tot back-updata voorkomen",
        "aanpak:   analyse → scenario's → impact per scenario → advies",
        "output:   besluitvormingsklaar rapport voor management",
      ],
      "log-routing.md": () => [
        "# Enterprise Log Routing & Kostenoptimalisatie",
        "probleem:  één duur platform voor opslag én analyse → niet alles gelogd",
        "oplossing: router splitst de stroom",
        "           ├── alles      → object storage (archief, goedkoop)",
        "           └── incidenten → SIEM → SOC",
        "resultaat: 17× goedkoper · 100% compliant · scherpere alerting",
      ],
    },
    ".secret": () => ["# niet voor jouw ogen bedoeld", SECRET_B64, "", "(hint: dit ziet eruit als base64…)"],
    ".bash_history": () => ["sudo apt update && sudo apt upgrade -y", "nmap -sV localhost", "vim ~/.secret", "base64 -d ~/.secret", "cat /etc/robots.txt  # wachtwoord-hint?", "exit"],
  },
};

const COMMANDS = {
  help: "toon dit overzicht",
  whoami: "wie ben ik?",
  ls: "lijst bestanden (probeer ook -a)",
  cd: "wissel map",
  cat: "lees een bestand",
  pwd: "huidige map",
  neofetch: "systeeminfo, maar dan stijlvol",
  projects: "overzicht van projecten",
  skills: "het arsenaal, als grafiek",
  contact: "hoe je me bereikt",
  email: "kopieer mijn e-mailadres",
  linkedin: "open LinkedIn",
  cv: "download mijn CV (PDF)",
  goto: "spring naar een sectie (about, work, skills, journey, play, privacy, ctf, contact)",
  theme: "blue | red | green | violet",
  sound: "on | off",
  matrix: "hacker mode aan/uit",
  game: "speel FIREWALL",
  nmap: "scan een host",
  ping: "ping een host",
  base64: "encode / decode (-d)",
  flags: "CTF voortgang",
  submit: "dien een flag in: submit FLAG{...}",
  hint: "een duwtje in de goede richting",
  sudo: "doe iets als root",
  hack: "😏",
  date: "datum en tijd",
  echo: "echo echo echo",
  history: "eerdere commando's",
  uname: "kernel info",
  clear: "scherm leegmaken",
  exit: "sluit de terminal",
};
const HIDDEN = ["rm", "ssh", "coffee", "reboot", "vim", "nano", "emacs", "su", "apt", "git", "sl", "42", "hello", "hi", "hallo", "ctf", "play", "top", "about"];

const prettyBar = (v, w = 22) => "█".repeat(Math.round((v / 100) * w)).padEnd(w, "░");

export class Terminal {
  constructor(el, { intro = true, onExit, autoType = false, big = false } = {}) {
    this.el = el;
    this.onExit = onExit;
    this.big = big;
    this.cwd = "~";
    this.root = false;
    this.history = JSON.parse(sessionStorage.getItem("ai.hist") || "[]");
    this.hIdx = this.history.length;
    this.pending = null; // wachtwoord-prompt
    this.sudoTries = 0;
    this.busy = false;

    el.setAttribute("data-lenis-prevent", "");
    el.innerHTML = `<div class="term__out"></div>
      <label class="term__line"><span class="term__prompt"></span><input class="term__input" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Terminal invoer" /></label>`;
    this.out = el.querySelector(".term__out");
    this.input = el.querySelector(".term__input");
    this.promptEl = el.querySelector(".term__prompt");
    this.updatePrompt();

    el.addEventListener("click", (e) => {
      if (window.getSelection().toString()) return;
      if (e.target.closest("a,button")) return;
      this.input.focus({ preventScroll: true });
    });
    this.input.addEventListener("keydown", (e) => this.onKey(e));

    if (intro) {
      this.print([
        `<span class="t-dim">ImanipourOS 3.0.0 (tty1) · ${new Date().toLocaleDateString("nl-NL")}</span>`,
        `Typ <span class="t-acc">help</span> voor commando's. Er zijn <span class="t-acc">${FLAGS.length} flags</span> verstopt. Succes.`,
        "",
      ], { raw: true });
    }
    if (autoType) this.autoTyped = false;
  }

  updatePrompt() {
    const user = this.root ? "root" : "guest";
    const sym = this.root ? "#" : "$";
    const dir = this.cwd;
    this.promptEl.innerHTML = this.pending
      ? `<span class="t-dim">[sudo] wachtwoord voor guest:</span>`
      : `<span class="${this.root ? "t-bad" : "t-ok"}">${user}@imanipour</span>:<span class="t-acc">${dir}</span>${sym}`;
    this.input.type = this.pending ? "password" : "text";
  }

  print(lines, { raw = false, cls = "" } = {}) {
    const arr = Array.isArray(lines) ? lines : [lines];
    const frag = document.createDocumentFragment();
    arr.forEach((l) => {
      const p = document.createElement("div");
      p.className = `term__row ${cls}`;
      if (raw) p.innerHTML = l === "" ? "&nbsp;" : l;
      else p.textContent = l === "" ? "\u00a0" : l;
      frag.appendChild(p);
    });
    this.out.appendChild(frag);
    this.scroll();
  }
  scroll() { this.el.scrollTop = this.el.scrollHeight; }

  async slow(lines, { raw = false, delay = 45, cls = "" } = {}) {
    this.busy = true;
    for (const l of lines) {
      this.print(l, { raw, cls });
      sfx.key();
      await new Promise((r) => setTimeout(r, delay));
    }
    this.busy = false;
  }

  echoCmd(cmd) {
    const p = this.pending ? "[sudo] wachtwoord voor guest:" : this.promptEl.innerHTML;
    this.print(`${this.pending ? `<span class="t-dim">${p}</span>` : p} ${this.pending ? "" : esc(cmd)}`, { raw: true });
  }

  onKey(e) {
    if (e.key.length === 1) sfx.key();
    if (e.key === "Enter") {
      e.preventDefault();
      if (this.busy) return;
      const v = this.input.value;
      this.input.value = "";
      this.run(v);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (this.hIdx > 0) { this.hIdx--; this.input.value = this.history[this.hIdx] || ""; }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (this.hIdx < this.history.length) { this.hIdx++; this.input.value = this.history[this.hIdx] || ""; }
    } else if (e.key === "Tab") {
      e.preventDefault();
      this.complete();
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault(); this.out.innerHTML = "";
    } else if (e.key === "c" && e.ctrlKey && !window.getSelection().toString()) {
      this.print(`${this.promptEl.innerHTML} ${esc(this.input.value)}^C`, { raw: true });
      this.input.value = ""; this.pending = null; this.updatePrompt();
    } else if (e.key === "Escape" && this.onExit) {
      this.onExit();
    }
  }

  dir() { return this.cwd === "~" ? FS["~"] : FS["~"].projects; }

  complete() {
    const v = this.input.value;
    const parts = v.split(/\s+/);
    if (parts.length <= 1) {
      const m = Object.keys(COMMANDS).filter((c) => c.startsWith(parts[0]));
      if (m.length === 1) this.input.value = m[0] + " ";
      else if (m.length > 1) this.print(m.join("   "), { cls: "t-dim" });
    } else {
      const last = parts[parts.length - 1];
      const names = Object.keys(this.dir()).map((n) => (typeof this.dir()[n] === "object" ? n + "/" : n));
      const m = names.filter((n) => n.startsWith(last));
      if (m.length === 1) { parts[parts.length - 1] = m[0]; this.input.value = parts.join(" "); }
      else if (m.length > 1) this.print(m.join("   "), { cls: "t-dim" });
    }
  }

  async run(raw) {
    // wachtwoord-prompt van sudo
    if (this.pending) {
      const pend = this.pending;
      this.echoCmd("");
      this.pending = null;
      if (raw.trim().toLowerCase() === "puzzel") {
        this.root = true; this.sudoTries = 0; this.updatePrompt();
        sfx.granted();
        await this.slow([
          `<span class="t-ok">[+] authenticatie geslaagd</span>`,
          `<span class="t-ok">[+] privileges geëscaleerd naar uid=0(root)</span>`,
          `<span class="t-acc">${reveal("root")}</span>`,
        ], { raw: true, delay: 220 });
        ctf.award("root");
        if (pend !== "su") this.exec(pend);
      } else {
        this.sudoTries++;
        sfx.error();
        if (this.sudoTries >= 3) {
          this.print([`sudo: 3 onjuiste wachtwoordpogingen`, `Dit incident wordt gerapporteerd. 😏 (hint: robots.txt)`], { cls: "t-bad" });
          this.sudoTries = 0;
        } else {
          this.print("Sorry, probeer het opnieuw.", { cls: "t-bad" });
          this.pending = pend;
        }
        this.updatePrompt();
      }
      return;
    }

    const cmdline = raw.trim();
    this.echoCmd(cmdline);
    if (!cmdline) return;
    this.history.push(cmdline);
    this.history = this.history.slice(-60);
    this.hIdx = this.history.length;
    sessionStorage.setItem("ai.hist", JSON.stringify(this.history));
    await this.exec(cmdline);
  }

  async exec(cmdline) {
    const [cmd, ...args] = cmdline.split(/\s+/);
    const arg = args.join(" ");
    const c = cmd.toLowerCase();
    const p = (l, o) => this.print(l, o);

    switch (c) {
      case "help": {
        const w = Math.max(...Object.keys(COMMANDS).map((k) => k.length));
        p(Object.entries(COMMANDS).map(([k, v]) => `  <span class="t-acc">${k.padEnd(w + 2)}</span><span class="t-dim">${v}</span>`), { raw: true });
        p(`<span class="t-dim">  …en een paar verborgen commando's. Tab = autocomplete, ↑↓ = history.</span>`, { raw: true });
        break;
      }
      case "whoami": p(this.root ? "root  (doe voorzichtig)" : "guest. Maar de eigenaar is aryan_imanipour: infrastructure & security."); break;
      case "about": p(FS["~"]["about.txt"]()); break;
      case "pwd": p(this.cwd === "~" ? "/home/guest" : "/home/guest/projects"); break;
      case "ls": {
        const all = args.includes("-a") || args.includes("-la") || args.includes("-al");
        const target = args.find((a) => !a.startsWith("-"));
        let d = this.dir();
        if (target && target.replace(/\/$/, "") === "projects" && this.cwd === "~") d = FS["~"].projects;
        const names = Object.keys(d).filter((n) => all || !n.startsWith("."));
        if (all) names.unshift(".", "..");
        p(names.map((n) => (typeof d[n] === "object" ? `<span class="t-acc">${n}/</span>` : n.startsWith(".") ? `<span class="t-dim">${n}</span>` : n)).join("   "), { raw: true });
        break;
      }
      case "cd": {
        const t = (arg || "~").replace(/\/$/, "");
        if (t === "~" || t === ".." || t === "/home/guest") this.cwd = "~";
        else if (t === "projects" && this.cwd === "~") this.cwd = "~/projects";
        else if (t === "/" || t === "/root") p(this.root ? "Je bent al root, wat wil je nog meer?" : "bash: cd: Toegang geweigerd. Least privilege, vriend.", { cls: "t-bad" });
        else p(`bash: cd: ${t}: Bestand of map bestaat niet`, { cls: "t-bad" });
        this.updatePrompt();
        break;
      }
      case "cat": case "less": case "more": case "vim": case "nano": case "emacs": {
        if (["vim", "nano", "emacs"].includes(c) && !arg) { p(c === "vim" ? "Je zit nu vast in vim. Grapje. :q!" : `${c}: gebruik 'cat' maar, dit is een portfolio.`); break; }
        if (!arg) { p(`${c}: geef een bestand op`, { cls: "t-bad" }); break; }
        let name = arg.replace(/^~\//, "").replace(/^\.\//, "");
        let d = this.dir();
        if (name.startsWith("projects/")) { d = FS["~"].projects; name = name.slice(9); }
        if (name === "/etc/robots.txt" || name === "robots.txt") { p(["# zie /robots.txt in je browser 😉"]); break; }
        if (name === "/etc/passwd") { p(["root:x:0:0:root:/root:/bin/bash", "guest:x:1000:1000:nieuwsgierige bezoeker:/home/guest:/bin/bash", "aryan:x:1001:1001:the architect:/home/aryan:/bin/zsh"]); break; }
        if (name === "/etc/shadow") { p("cat: /etc/shadow: Toegang geweigerd (goed geprobeerd)", { cls: "t-bad" }); break; }
        const f = d[name];
        if (typeof f === "function") p(f());
        else if (typeof f === "object") p(`cat: ${name}: Is een map`, { cls: "t-bad" });
        else p(`cat: ${name}: Bestand of map bestaat niet`, { cls: "t-bad" });
        break;
      }
      case "neofetch": {
        const up = Math.floor((Date.now() - START) / 1000);
        const logo = [
          "      ▄▄▄▄▄▄▄▄▄▄      ",
          "    ▄█▀▀▀▀▀▀▀▀▀▀█▄    ",
          "   ██   ▄████▄   ██   ",
          "   ██  ██▀  ▀██  ██   ",
          "   ██   ▀████▀   ██   ",
          "   ██     ██     ██   ",
          "    ██    ▀▀    ██    ",
          "     ▀██▄    ▄██▀     ",
          "        ▀████▀        ",
        ];
        const info = [
          `<span class="t-acc">guest</span>@<span class="t-acc">imanipour.nl</span>`,
          "──────────────────────",
          `<span class="t-acc">OS</span>: ImanipourOS 3.0 (Secure Edition)`,
          `<span class="t-acc">Host</span>: GitHub Pages · imanipour.nl`,
          `<span class="t-acc">Kernel</span>: three.js + gsap + vite`,
          `<span class="t-acc">Uptime</span>: ${Math.floor(up / 60)}m ${up % 60}s`,
          `<span class="t-acc">Shell</span>: aryan-sh 1.0`,
          `<span class="t-acc">Theme</span>: ${THEMES[document.documentElement.dataset.theme]?.label}`,
          `<span class="t-acc">Resolutie</span>: ${screen.width}x${screen.height}`,
          `<span class="t-acc">CPU</span>: Nieuwsgierigheid @ ∞ GHz`,
          `<span class="t-acc">Memory</span>: 17× efficiënter dan gemiddeld`,
        ];
        const rows = Math.max(logo.length, info.length);
        const out = [];
        for (let i = 0; i < rows; i++) out.push(`<span class="t-acc">${esc(logo[i] || "".padEnd(22))}</span>  ${info[i] || ""}`);
        out.push(`${"".padEnd(24)}<span class="sw sw1"></span><span class="sw sw2"></span><span class="sw sw3"></span><span class="sw sw4"></span><span class="sw sw5"></span>`);
        await this.slow(out, { raw: true, delay: 30 });
        break;
      }
      case "projects": p([...FS["~"].projects["backup-security.md"](), "", ...FS["~"].projects["log-routing.md"]()]); break;
      case "skills": {
        const w = Math.max(...SKILLS.map((s) => s.name.length));
        await this.slow(SKILLS.map((s) => `${esc(s.name.padEnd(w))}  <span class="t-acc">${prettyBar(s.lvl)}</span>`), { raw: true, delay: 40 });
        break;
      }
      case "contact": p(FS["~"]["contact.txt"]()); break;
      case "email": case "mail": {
        await copyText(EMAIL);
        p(`${EMAIL}  → gekopieerd naar klembord ✓`, { cls: "t-ok" });
        toast("E-mailadres gekopieerd", { icon: "✓" });
        break;
      }
      case "linkedin": p("LinkedIn openen…"); window.open(LINKEDIN, "_blank", "noopener"); break;
      case "cv": p("CV genereren… (PDF, client-side)"); API.cv && API.cv(); break;
      case "goto": case "cd..": {
        const map = { about: "about", over: "about", work: "work", projects: "work", projecten: "work", skills: "skills", journey: "journey", play: "play", game: "play", privacy: "privacy", ctf: "ctf", contact: "contact", top: "top" };
        const id = map[(arg || "").toLowerCase()];
        if (!id) { p("gebruik: goto about|work|skills|journey|play|privacy|ctf|contact", { cls: "t-bad" }); break; }
        p(`→ ${id}`); API.goto && API.goto(id); this.onExit && this.onExit();
        break;
      }
      case "theme": {
        if (!arg) { p(`thema's: ${Object.keys(THEMES).join(" | ")}`); break; }
        if (!setTheme(arg.toLowerCase())) p(`onbekend thema: ${arg}`, { cls: "t-bad" });
        else p(`thema → ${arg}`, { cls: "t-ok" });
        break;
      }
      case "sound": {
        const v = arg === "on" ? true : arg === "off" ? false : !audio.enabled;
        audio.set(v); p(`geluid ${v ? "aan 🔊" : "uit 🔇"}`);
        break;
      }
      case "matrix": API.matrix && API.matrix(); p("Wake up, Neo…", { cls: "t-ok" }); break;
      case "game": case "play": p("FIREWALL wordt geladen…"); this.onExit && this.onExit(); API.game && API.game(); break;
      case "nmap": {
        const host = arg.replace(/^-\S+\s*/g, "").trim() || "imanipour.nl";
        await this.slow([
          `Starting Nmap 7.95 ( https://nmap.org )`,
          `Nmap scan report for ${esc(host)}`,
          `Host is up (0.0042s latency).`,
          `PORT     STATE     SERVICE`,
          `22/tcp   <span class="t-warn">filtered</span>  ssh`,
          `80/tcp   <span class="t-ok">open</span>      http → 301 https`,
          `443/tcp  <span class="t-ok">open</span>      https (TLS 1.3)`,
          `1337/tcp <span class="t-acc">open</span>      curiosity`,
          `3389/tcp <span class="t-warn">filtered</span>  ms-wbt-server (natuurlijk dicht)`,
          ``,
          `<span class="t-dim">Nmap done: 1 IP address (1 host up) scanned in 1.37 seconds</span>`,
          `<span class="t-dim">(gesimuleerd. Scan alleen systemen waar je toestemming voor hebt.)</span>`,
        ], { raw: true, delay: 140 });
        break;
      }
      case "ping": {
        const host = arg || "imanipour.nl";
        const lines = [`PING ${host} (185.199.108.153) 56(84) bytes of data.`];
        for (let i = 1; i <= 4; i++) lines.push(`64 bytes from ${esc(host)}: icmp_seq=${i} ttl=57 time=${(8 + Math.random() * 6).toFixed(1)} ms`);
        lines.push("", `--- ${esc(host)} ping statistics ---`, "4 packets transmitted, 4 received, 0% packet loss");
        await this.slow(lines, { raw: true, delay: 300 });
        break;
      }
      case "base64": {
        const dec = args[0] === "-d" || args[0] === "--decode";
        const txt = dec ? args.slice(1).join(" ") : arg;
        if (!txt) { p("gebruik: base64 [-d] <tekst>", { cls: "t-bad" }); break; }
        try {
          if (dec) p(new TextDecoder().decode(Uint8Array.from(atob(txt.trim()), (ch) => ch.charCodeAt(0))));
          else p(btoa(String.fromCharCode(...new TextEncoder().encode(txt))));
        } catch { p("base64: ongeldige invoer", { cls: "t-bad" }); }
        break;
      }
      case "flags": case "ctf": {
        p(FLAGS.map((f, i) => `${ctf.has(f.id) ? '<span class="t-ok">[✓]</span>' : '<span class="t-dim">[ ]</span>'} #${i + 1} ${ctf.has(f.id) ? esc(f.title) : "????????"} <span class="t-dim">(${f.pts} pts)</span>`), { raw: true });
        p(`score: ${ctf.score()} · ${ctf.count}/${ctf.total} gevonden`, { cls: "t-acc" });
        break;
      }
      case "submit": {
        const res = await ctf.submit(arg);
        p(res.msg, { cls: res.ok ? "t-ok" : "t-bad" });
        break;
      }
      case "hint": {
        const open = FLAGS.filter((f) => !ctf.has(f.id));
        if (!open.length) { p("Alles gevonden. Jij hebt geen hints nodig. 🏆", { cls: "t-ok" }); break; }
        const f = open[Math.floor(Math.random() * open.length)];
        p(`hint: ${f.hint}`, { cls: "t-acc" });
        break;
      }
      case "sudo": case "su": {
        const sub = c === "su" ? "su" : arg;
        if (!sub) { p("gebruik: sudo <commando>", { cls: "t-bad" }); break; }
        if (sub === "make me a sandwich") { p("Okay. 🥪"); break; }
        if (this.root) { await this.exec(sub === "su" || sub === "-i" ? "whoami" : sub); break; }
        this.pending = sub === "-i" ? "su" : sub;
        this.updatePrompt();
        break;
      }
      case "rm": {
        if (/-rf?\s+\/?(\*|\s|$)|-rf\s+\//.test(arg) || arg.includes("/")) {
          API.glitch && API.glitch();
          await this.slow(["rm: verwijderen van '/bin'…", "rm: verwijderen van '/etc'…", "rm: verwijderen van '/home/aryan/portfolio'…", "████████████████████ 100%"], { delay: 260, cls: "t-bad" });
          p("…grapje. Least privilege, weet je nog? Deze shell kan helemaal niks slopen. 😇", { cls: "t-ok" });
        } else p(`rm: kan '${arg || ""}' niet verwijderen: Read-only file system`, { cls: "t-bad" });
        break;
      }
      case "hack": {
        API.matrix && API.matrix(true);
        const steps = ["Bypassing mainframe firewall", "Injecting quantum SQL", "Decrypting the cyber", "Downloading more RAM", "Hacking the Gibson"];
        for (const s of steps) {
          this.print(`${s}… <span class="t-acc">[${"#".repeat(0).padEnd(20, ".")}]</span>`, { raw: true });
          const row = this.out.lastChild;
          for (let i = 1; i <= 20; i++) {
            await new Promise((r) => setTimeout(r, 18 + Math.random() * 30));
            row.innerHTML = `${s}… <span class="t-acc">[${"#".repeat(i).padEnd(20, ".")}]</span> ${i === 20 ? '<span class="t-ok">OK</span>' : ""}`;
            if (i % 3 === 0) sfx.key();
          }
        }
        p("ACCESS GRANTED. Grapje: echte security is saaier en veel interessanter. Ethical hacking only. 😇", { cls: "t-ok" });
        setTimeout(() => API.matrix && API.matrix(false), 2500);
        break;
      }
      case "ssh": p(`ssh: connect to host ${esc(arg || "imanipour.nl")} port 22: Connection refused (key-based auth only, en jij hebt geen key 😉)`, { cls: "t-bad" }); break;
      case "date": p(new Date().toLocaleString("nl-NL", { dateStyle: "full", timeStyle: "medium" })); break;
      case "echo": p(arg); break;
      case "history": p(this.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`)); break;
      case "uname": p(arg.includes("a") ? "ImanipourOS 3.0.0 imanipour.nl x86_64 Puzzle/Linux" : "ImanipourOS"); break;
      case "clear": case "cls": this.out.innerHTML = ""; break;
      case "reboot": sessionStorage.removeItem("ai.booted"); p("Rebooting…"); setTimeout(() => location.reload(), 600); break;
      case "coffee": p(["    ( (", "     ) )", "  ........", "  |      |]", "  \\      /", "   `----'", "Koffie gezet. Nu kan het echte werk beginnen. ☕"]); break;
      case "apt": case "git": p(`${c}: dat doe ik liever op een echte machine 😄`); break;
      case "sl": p("🚂 choo choo (je bedoelde vast 'ls')"); break;
      case "42": p("Het antwoord op alles. Maar wat was de vraag?"); break;
      case "top": p(["  PID USER     %CPU COMMAND", "    1 aryan    99.9 nieuwsgierigheid", "  420 aryan    42.0 puzzels-oplossen", " 1337 root      0.1 slapen"]); break;
      case "hello": case "hi": case "hallo": p("Hoi! 👋 Typ 'help' om te beginnen."); break;
      case "exit": case "logout": case "quit":
        if (this.root) { this.root = false; this.updatePrompt(); p("logout (root)"); }
        else if (this.onExit) this.onExit();
        else p("Je kunt niet ontsnappen. 😈 (of scroll gewoon verder)");
        break;
      default:
        sfx.error();
        p(`${esc(c)}: command not found. Typ <span class="t-acc">help</span>.`, { raw: true, cls: "t-bad" });
    }
    this.scroll();
  }

  async demo() {
    if (this.autoTyped) return;
    this.autoTyped = true;
    const type = async (cmd) => {
      for (const ch of cmd) {
        this.input.value += ch;
        await new Promise((r) => setTimeout(r, 55 + Math.random() * 60));
      }
      await new Promise((r) => setTimeout(r, 250));
      const v = this.input.value; this.input.value = "";
      await this.run(v);
      await new Promise((r) => setTimeout(r, 400));
    };
    await type("whoami");
    await type("cat focus.txt");
    this.print(`<span class="t-dim"># jouw beurt. klik hier en typ 'help'</span>`, { raw: true });
  }
}

export { COMMANDS, HIDDEN };
