// A stack of fine curves makes the waveform sharp at any Windows display scale.
export function drawWave(canvas) {
  const ctx = canvas.getContext('2d');
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = devicePixelRatio;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const gradient = ctx.createLinearGradient(0, 0, w, 0);
    gradient.addColorStop(0, '#74c9ff00');
    gradient.addColorStop(.28, '#65c7ff');
    gradient.addColorStop(.52, '#4578ff');
    gradient.addColorStop(.76, '#5854fa');
    gradient.addColorStop(1, '#9e79ff');
    ctx.fillStyle = ctx.strokeStyle = gradient;
    for (let x = 0; x < w; x += 6) {
      const t = x / w;
      const bar = h * (.09 + Math.pow(Math.sin(21 * t), 2) * .36 + Math.sin(x * 30) * .045);
      ctx.globalAlpha = .14;
      ctx.fillRect(x, (h - bar) / 2, 2, bar);
    }
    for (let n = 0; n < 64; n++) {
      const k = n / 63;
      ctx.beginPath();
      ctx.lineWidth = .92;
      ctx.globalAlpha = .21 + .23 * Math.cos(k * Math.PI) ** 2;
      for (let x = 0; x <= w + 2; x += 1.5) {
        const t = x / w;
        const amplitude = .11 + .30 * Math.exp(-(((t - .68) / .31) ** 2));
        const y = .53 + amplitude * (.81 * Math.sin(14.8 * t + 1.7 * k - 1.9)
          + .52 * Math.sin(9.5 * t - k * 2.9 + 1.5)) + .23 * (k - .5);
        ctx.lineTo(x, y * h);
      }
      ctx.stroke();
    }
  });
  resize.observe(canvas);
}
