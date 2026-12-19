/* ============================================================
   Sound design: 100% gesynthetiseerd met de Web Audio API.
   Geen audiobestanden, alles live gegenereerd.
   ============================================================ */
const KEY = "ai.sound";
let ctx = null;
let master = null;
let enabled = false;
let drone = null;
const listeners = new Set();

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  return ctx;
}

function tone({ freq = 440, to = null, type = "sine", dur = 0.12, vol = 0.2, delay = 0, attack = 0.005 }) {
  if (!enabled || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.15, freq = 2000, q = 1, delay = 0, type = "bandpass" }) {
  if (!enabled || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  tick: () => tone({ freq: 2400, type: "square", dur: 0.025, vol: 0.03 }),
  hover: () => tone({ freq: 1600, to: 2200, type: "sine", dur: 0.06, vol: 0.05 }),
  click: () => { tone({ freq: 520, to: 260, type: "triangle", dur: 0.1, vol: 0.18 }); noise({ dur: 0.05, vol: 0.06, freq: 4000 }); },
  key: () => tone({ freq: 900 + Math.random() * 500, type: "square", dur: 0.018, vol: 0.025 }),
  whoosh: () => noise({ dur: 0.5, vol: 0.12, freq: 900, q: 0.7, type: "lowpass" }),
  boot: () => {
    [220, 330, 440, 660, 880].forEach((f, i) => tone({ freq: f, type: "square", dur: 0.09, vol: 0.06, delay: i * 0.07 }));
  },
  granted: () => {
    tone({ freq: 523.25, type: "sawtooth", dur: 0.25, vol: 0.08 });
    tone({ freq: 659.25, type: "sawtooth", dur: 0.25, vol: 0.08, delay: 0.09 });
    tone({ freq: 783.99, type: "sawtooth", dur: 0.6, vol: 0.09, delay: 0.18 });
    tone({ freq: 60, to: 40, type: "sine", dur: 1.2, vol: 0.35 });
  },
  error: () => { tone({ freq: 180, type: "sawtooth", dur: 0.18, vol: 0.12 }); tone({ freq: 140, type: "sawtooth", dur: 0.25, vol: 0.12, delay: 0.12 }); },
  success: () => [880, 1108, 1318, 1760].forEach((f, i) => tone({ freq: f, type: "triangle", dur: 0.18, vol: 0.1, delay: i * 0.06 })),
  flag: () => {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ freq: f, type: "square", dur: 0.12, vol: 0.06, delay: i * 0.075 }));
    noise({ dur: 0.8, vol: 0.05, freq: 6000, q: 0.5, delay: 0.3, type: "highpass" });
  },
  blast: () => { noise({ dur: 0.25, vol: 0.18, freq: 700, q: 0.8 }); tone({ freq: 200, to: 50, type: "sine", dur: 0.25, vol: 0.2 }); },
  hit: () => { tone({ freq: 90, to: 30, type: "sawtooth", dur: 0.4, vol: 0.3 }); noise({ dur: 0.4, vol: 0.2, freq: 300, type: "lowpass" }); },
  glitch: () => { for (let i = 0; i < 6; i++) tone({ freq: 100 + Math.random() * 2000, type: "square", dur: 0.03, vol: 0.05, delay: i * 0.035 }); },
};

function startDrone() {
  if (!ensure() || drone) return;
  const g = ctx.createGain();
  g.gain.value = 0;
  g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2.5);
  const f = ctx.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = 420; f.Q.value = 6;
  const lfo = ctx.createOscillator();
  const lfoG = ctx.createGain();
  lfo.frequency.value = 0.07; lfoG.gain.value = 260;
  lfo.connect(lfoG).connect(f.frequency);
  const oscs = [55, 55.4, 82.4, 110.2].map((fr, i) => {
    const o = ctx.createOscillator();
    o.type = i % 2 ? "sawtooth" : "triangle";
    o.frequency.value = fr;
    o.connect(f);
    o.start();
    return o;
  });
  f.connect(g).connect(master);
  lfo.start();
  drone = { g, oscs, lfo };
}
function stopDrone() {
  if (!drone) return;
  const d = drone;
  drone = null;
  d.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
  setTimeout(() => { d.oscs.forEach((o) => o.stop()); d.lfo.stop(); }, 700);
}

export const audio = {
  get enabled() { return enabled; },
  storedPref() { return localStorage.getItem(KEY) === "1"; },
  set(on) {
    enabled = !!on;
    localStorage.setItem(KEY, enabled ? "1" : "0");
    if (enabled) {
      ensure();
      if (ctx && ctx.state === "suspended") ctx.resume();
      startDrone();
    } else stopDrone();
    listeners.forEach((fn) => fn(enabled));
  },
  toggle() { this.set(!enabled); },
  onChange(fn) { listeners.add(fn); },
};
