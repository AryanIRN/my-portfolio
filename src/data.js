/* ============================================================
   Content: alles wat over Aryan op de site staat, op één plek.
   ============================================================ */

export const EMAIL = "aryanimanipours@gmail.com";
export const LINKEDIN = "https://www.linkedin.com/in/aryan-imanipour-951763213";

export const ROLES = [
  "Infrastructure",
  "Cyber Security",
  "Zero Trust",
  "Kostenoptimalisatie",
  "Risk Management",
  "Security by Design",
];

export const SKILLS = [
  { name: "Network & Infrastructure Architecture", sub: "Design · HA · Routing", icon: "network", lvl: 90 },
  { name: "Cloud & Containerization", sub: "Docker · Kubernetes", icon: "box", lvl: 82 },
  { name: "Windows Server & Active Directory", sub: "Identity · GPO · DNS", icon: "server", lvl: 85 },
  { name: "Linux System Administration", sub: "Shell · Hardening", icon: "terminal", lvl: 84 },
  { name: "Enterprise Security & Risk Management", sub: "Threats · Controls", icon: "shield", lvl: 92 },
  { name: "SecDevOps & CI/CD Tooling", sub: "Pipelines · Security by Design", icon: "git", lvl: 78 },
  { name: "Log Management & Routing", sub: "SIEM · Object Storage", icon: "activity", lvl: 91 },
  { name: "Vulnerability Research & Auditing", sub: "Pentest · Prioritering", icon: "search", lvl: 80 },
  { name: "Scripting & Automation", sub: "PowerShell · Python", icon: "code", lvl: 81 },
  { name: "Database Management & SQL", sub: "MS SQL · Modeling", icon: "database", lvl: 72 },
  { name: "IT Service Management", sub: "ITSM · SLA", icon: "layers", lvl: 76 },
  { name: "Identity & Access Management", sub: "IAM · Zero Trust", icon: "key", lvl: 87 },
];

/* Korte termen voor de 3D tag-sphere */
export const TAGS = [
  "Zero Trust", "SIEM", "SOC", "Docker", "Kubernetes", "Linux", "PowerShell",
  "Python", "Active Directory", "IAM", "Firewalls", "VLAN", "BGP", "HA",
  "Pentesting", "Risk Mgmt", "CI/CD", "SecDevOps", "MS SQL", "ITSM",
  "Object Storage", "Log Routing", "Hardening", "GPO", "DNS", "IaaS", "PaaS",
  "SaaS", "Auditing", "Compliance", "Back-up", "Baselines", "Threat Modeling",
  "Networking", "Automation", "Cloud",
];

export const ICONS = {
  network: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><path d="M12 8v4M12 12l-5 4M12 12l5 4"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  server: '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><line x1="6" y1="7" x2="6.01" y2="7"/><line x1="6" y1="17" x2="6.01" y2="17"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  git: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.778-7.778zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
};

/* ---------- CTF ----------
   Alleen SHA-256 hashes: de flags zelf staan verstopt op de site. */
export const FLAGS = [
  { id: "source",  hash: "84f06ef65d18f4be97bb1d58844154f96b6628cb48b6d986e0476aab37a072b1", title: "View Source",   hint: "Echte hackers lezen de broncode van de pagina.", pts: 100 },
  { id: "console", hash: "ffd45daffa439851533474d64eebf5272a52ff7344f9cf1e1059323d93f71a0a", title: "Console Cowboy", hint: "Developers praten tegen je… in de console (F12).", pts: 100 },
  { id: "hidden",  hash: "e21e93563372136dfbad6a628c1c0128b33b1c5f36d3be73d442b82b003f880c", title: "Dotfiles",      hint: "Niet elk bestand in de terminal laat zich zien. Probeer ls -a.", pts: 200 },
  { id: "konami",  hash: "53d4c4b88342c8068f7e8debeea2e4fd4da7fceb3320738c0f072423f852793f", title: "Old School",    hint: "↑ ↑ ↓ ↓ ← → ← → B A", pts: 150 },
  { id: "game",    hash: "bb0566ca31709496213106bbe0c57228d024e7bee3549f68309fd3b7d41cba7f", title: "Firewall Hero", hint: "Haal 1000+ punten in FIREWALL.", pts: 250 },
  { id: "root",    hash: "bf350be58a73d58c3c592b5db7f9ad50770a5049d6b730def176269965378e92", title: "Privilege Escalation", hint: "sudo su. Het wachtwoord? Robots weten meer dan je denkt.", pts: 300 },
  { id: "sectxt",  hash: "b53ac84fccf60b4581c66d4cf64ef00f1b32524e60fa50418492699757786522", title: "Responsible Disclosure", hint: "Elke serieuze site heeft een security.txt. Waar staat die ook alweer?", pts: 200 },
];
