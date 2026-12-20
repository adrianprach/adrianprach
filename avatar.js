// Pixel avatar: a 40x40 Game of Life that settles into a pixel-art portrait,
// holds, then breaks back up into Life. Reduced motion shows the portrait still.
(() => {
  const cv = document.getElementById("avatar");
  if (!cv) return;
  const FACE = "0000112233333333333333333333332222220000000000133333333333333333333333322222100000000023333333332333333333333332222210000000013333333333323333333333333322221000000002333333233332333333333333333222200000000233333323333323333333333333322220000000023332332333333233332333333332222000000003333233233333332333223333333322200000000333322323633333223322333333332220000000033321332245423332233222333333222000000003332226313556223321332422333322200000000213233453245554333212246223332220000000021323424533655554222112572223322000000001112122126665553232221134332222100000000012125633455555655377323433322210000000001212553345555555533733563333212000000000132265624555555656231454333331100000000013226442455555543321355633333210000000001321643655555555444455562333311000000000132165555655555555555556333222100000000013213555566555555555555633322210000000002321255555655555555555562332221000000000232214555555555555555554232222100000000023222265555555555555554123222210000000002322212655665555555563113322221000000000232222114555555555631321332222100000000023222122145555554211332233221210000000002322212221355631002333223322221000000000232221222212221113333212322222100000000023222122222111233332221222222210000000002322212222221122222222122122221010000000232221211111112222222211222222100000000023222111111122222222221122222210000000002322221111122222222222112221121000000000232222111112222222222211222111200000000023222211111222222222211222111120000000002312211111222222222111122211111100000000131221181123222322111112221111110000000003112118812777777211112121211111000000000211221881237777388811212122111100";
  const FP = ["#363438", "#341612", "#363438", "#766F6B", "#9C948E", "#FFE8D6", "#DEBEAA", "#80868E", "#DE1618"];
  const N = 40, C = 3, W = N * C, STEP = 150;
  let a = new Uint8Array(N * N), b = new Uint8Array(N * N);
  const d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { a[i] = Math.random() < 0.3 ? 1 : 0; d[i] = Math.random() * 0.98; }
  let phase = "life", t0 = performance.now(), last = 0, mix = 0, raf = 0;
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

  const css = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;
  let bg, ink, acc;
  const readColors = () => { bg = css("--k6", "#EDEAE2"); ink = css("--k1", "#1F1E1C"); acc = css("--k0", "#0F766E"); };

  const step = () => {
    let pop = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let k = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) k += a[((y + dy + N) % N) * N + ((x + dx + N) % N)];
      const i = y * N + x, v = a[i] ? (k === 2 || k === 3) : k === 3;
      b[i] = v ? 1 : 0; pop += b[i];
    }
    [a, b] = [b, a];
    if (pop < 40) for (let j = 0; j < 120; j++) a[Math.floor(Math.random() * N * N)] = 1;
  };
  const seedFromFace = () => { for (let i = 0; i < N * N; i++) { const f = FACE.charCodeAt(i) - 48; a[i] = f >= 1 && f <= 3 ? 1 : 0; } };

  const draw = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = W * dpr; }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, W);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      let col = null;
      if (mix > d[i]) col = FP[FACE.charCodeAt(i) - 48];
      else if (a[i]) col = (x + y) % 7 === 0 ? acc : ink;
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * C, y * C, C - 0.4, C - 0.4);
    }
  };

  const tick = (now) => {
    const e = now - t0;
    if (phase === "life") {
      mix = 0;
      if (now - last > STEP) { last = now; step(); }
      if (e > 7000) { phase = "toFace"; t0 = now; }
    } else if (phase === "toFace") {
      mix = Math.min(1, e / 1400);
      if (e >= 1400) { phase = "face"; t0 = now; }
    } else if (phase === "face") {
      mix = 1;
      if (e > 4500) { seedFromFace(); phase = "toLife"; t0 = now; }
    } else {
      mix = 1 - Math.min(1, e / 1000);
      if (e >= 1000) { phase = "life"; t0 = now; }
    }
    draw();
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    cancelAnimationFrame(raf);
    readColors();
    if (mq.matches) { mix = 1; phase = "face"; draw(); return; }
    phase = "life"; mix = 0; t0 = performance.now();
    raf = requestAnimationFrame(tick);
  };

  window.addEventListener("pointermove", (e) => {
    if (phase !== "life" || mq.matches) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return;
    const cx = Math.floor((x / r.width) * N), cy = Math.floor((y / r.height) * N);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.random() < 0.5) a[((cy + dy + N) % N) * N + ((cx + dx + N) % N)] = 1;
  });
  document.addEventListener("themechange", () => { readColors(); draw(); });
  if (mq.addEventListener) mq.addEventListener("change", start);
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); else start(); });
  start();
})();
