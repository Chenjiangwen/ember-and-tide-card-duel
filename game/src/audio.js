// Tiny synthesized sound effects (WebAudio, no files, no network).
let ctx = null;
function ensure() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } } if (ctx?.state === "suspended") ctx.resume(); return ctx; }
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  const ac = ensure(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
export const sfx = {
  draw: () => tone(520, 0.09, "triangle", 0.05, 180),
  play: () => { tone(330, 0.12, "triangle", 0.09, 220); setTimeout(() => tone(660, 0.1, "sine", 0.06), 60); },
  attack: () => tone(180, 0.16, "sawtooth", 0.07, -110),
  hurt: () => tone(140, 0.2, "square", 0.05, -60),
  spell: () => { tone(880, 0.18, "sine", 0.07, 440); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.09), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.08), i * 150)),
  click: () => tone(700, 0.05, "sine", 0.04),
};
