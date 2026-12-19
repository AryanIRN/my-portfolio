/* Matrix-regen voor "hacker mode". */
import { $ } from "./ui.js";

export function createMatrix() {
  const canvas = $("#matrix");
  const ctx = canvas.getContext("2d");
  const chars = "アイウエオカキクケコサシスセソタチツテトナニヌネノ01ABCDEF<>/{}#$%&*ARYAN".split("");
  let cols = [], fs = 16, raf = null, on = false;

  function resize() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    fs = innerWidth < 600 ? 13 : 16;
    cols = Array.from({ length: Math.ceil(innerWidth / fs) }, () => Math.random() * -50);
  }
  addEventListener("resize", () => on && resize());

  function draw() {
    const acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    ctx.fillStyle = "rgba(3,4,6,0.08)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${fs}px JetBrains Mono, monospace`;
    cols.forEach((y, i) => {
      const ch = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillStyle = Math.random() > 0.96 ? "#fff" : acc;
      ctx.fillText(ch, i * fs, y * fs);
      cols[i] = y * fs > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
    });
    raf = requestAnimationFrame(draw);
  }

  return {
    get on() { return on; },
    set(v) {
      on = v === undefined ? !on : !!v;
      document.documentElement.classList.toggle("hacker", on);
      if (on) { resize(); cancelAnimationFrame(raf); draw(); }
      else { cancelAnimationFrame(raf); setTimeout(() => !on && ctx.clearRect(0, 0, canvas.width, canvas.height), 600); }
      return on;
    },
  };
}
