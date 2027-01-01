/**
 * Night sky for <canvas data-sky>: grid cells that light under the pointer, a wave on
 * click, twinkling stars, a comet now and then and a floor of clouds. It stops drawing out of
 * sight, in a hidden tab or when paused, and paints a single frame when motion is reduced.
 */
(() => {
  'use strict';

  const CELL = 56;
  const STAR_DENSITY = 1 / 9000;
  const RIPPLE_SPEED = 0.55;
  const RIPPLE_WIDTH = 90;
  const RIPPLE_REACH = 700;
  const POINTER_REACH = 170;
  const COMET_EVERY_MS = 6500;
  const COMET_LIFE_MS = 1100;
  const CLOUD_DRIFT_PX = 40;
  const CLOUD_DRIFT_MS = 26000;
  const CLOUD_HEIGHT_SHARE = 0.34;
  const MAX_PIXEL_RATIO = 2;
  /** Stars and clouds are slow: half the frames are enough while nobody touches the sky. */
  const CALM_FRAME_MS = 32;
  /** A font that arrives moves the page a few pixels: the same clouds and stars still fit. */
  const SAME_SKY_PX = 48;
  /** Back to front: hue shift, lightness, alpha, baseline (share of the floor), radius range. */
  const CLOUD_LAYERS = [
    { shift: -4, light: 30, alpha: 0.5, base: 0.55, min: 60, max: 130 },
    { shift: 8, light: 48, alpha: 0.34, base: 0.74, min: 45, max: 100 },
    { shift: 8, light: 76, alpha: 0.26, base: 0.92, min: 30, max: 80, front: true },
  ];

  /** Seeded, so a resize redraws the same clouds. */
  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  function start(canvas, { signal, still }) {
    const context = canvas.getContext('2d');
    const host = canvas.parentElement;
    if (!context || !host) return;
    const style = getComputedStyle(canvas);
    const read = (name, fallback) => {
      const value = Number.parseFloat(style.getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };
    const hue = read('--h', 262);
    const second = read('--h2', hue);
    const sat = read('--sat', 92);
    const glowSat = read('--glow-sat', 100);
    const tone = (alpha, light = 72) => `hsla(${second}, ${glowSat}%, ${light}%, ${alpha})`;

    let width = 0;
    let height = 0;
    let stars = [];
    let clouds = null;
    let pointer = null;
    let ripples = [];
    let frame = 0;
    let active = false;
    let lastAt = 0;

    const paintClouds = (ratio) => {
      const floor = Math.round(height * CLOUD_HEIGHT_SHARE);
      const layer = document.createElement('canvas');
      layer.width = (width + CLOUD_DRIFT_PX * 2) * ratio;
      layer.height = floor * ratio;
      const pen = layer.getContext('2d');
      pen.scale(ratio, ratio);
      const next = random(7);
      for (const { shift, light, alpha, base, min, max, front } of CLOUD_LAYERS) {
        for (let x = -max; x < width + CLOUD_DRIFT_PX * 2 + max; x += min * 0.7) {
          const radius = min + next() * (max - min);
          const y = floor * base + (next() - 0.5) * radius;
          const puff = pen.createRadialGradient(x, y, 0, x, y, radius);
          const color = `${(front ? second : hue) + shift}, ${sat}%, ${light}%`;
          puff.addColorStop(0, `hsla(${color}, ${alpha})`);
          puff.addColorStop(0.65, `hsla(${color}, ${alpha * 0.45})`);
          puff.addColorStop(1, `hsla(${color}, 0)`);
          pen.fillStyle = puff;
          pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }
      }
      return { layer, floor, width, height };
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (clouds?.width === width && Math.abs(clouds.height - height) < SAME_SKY_PX) return;
      stars = Array.from({ length: Math.round(width * height * STAR_DENSITY) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.8,
        radius: Math.random() * 1.2 + 0.3,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.6 + 0.4,
      }));
      clouds = paintClouds(ratio);
    };

    const draw = (now) => {
      context.clearRect(0, 0, width, height);
      ripples = ripples.filter((ripple) => (now - ripple.at) * RIPPLE_SPEED < RIPPLE_REACH);

      context.lineWidth = 1;
      for (let x = ((width % CELL) / 2) - CELL; x < width; x += CELL) {
        for (let y = 0; y < height; y += CELL) {
          // The grid fades toward the horizon so the clouds stay clean.
          const fade = Math.max(0, 1 - y / (height * 0.72));
          if (fade === 0) continue;
          const cx = x + CELL / 2;
          const cy = y + CELL / 2;
          let glow = pointer ? Math.max(0, 1 - Math.hypot(pointer.x - cx, pointer.y - cy) / POINTER_REACH) * 0.32 : 0;
          for (const ripple of ripples) {
            const edge = (now - ripple.at) * RIPPLE_SPEED;
            const gap = Math.abs(Math.hypot(ripple.x - cx, ripple.y - cy) - edge);
            if (gap < RIPPLE_WIDTH) glow += (1 - gap / RIPPLE_WIDTH) * (1 - edge / RIPPLE_REACH) * 0.55;
          }
          if (glow > 0.01) {
            context.fillStyle = tone(glow * fade);
            context.fillRect(x + 1, y + 1, CELL - 1, CELL - 1);
          }
          context.strokeStyle = tone(0.09 * fade);
          context.strokeRect(x + 0.5, y + 0.5, CELL, CELL);
        }
      }

      for (const star of stars) {
        const alpha = still ? 0.55 : 0.35 + 0.55 * Math.abs(Math.sin((now / 1000) * star.speed + star.phase));
        context.fillStyle = tone(alpha, 94);
        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fill();
      }

      const cycle = now % COMET_EVERY_MS;
      if (!still && cycle < COMET_LIFE_MS) {
        const progress = cycle / COMET_LIFE_MS;
        const seed = Math.floor(now / COMET_EVERY_MS);
        const x = ((seed * 397) % 100) * 0.01 * width + progress * 320;
        const y = 90 + ((seed * 131) % 100) * 0.01 * height * 0.2 + progress * 130;
        const trail = context.createLinearGradient(x - 110, y - 45, x, y);
        trail.addColorStop(0, tone(0));
        trail.addColorStop(1, `rgba(255, 255, 255, ${Math.sin(progress * Math.PI)})`);
        context.strokeStyle = trail;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x - 110, y - 45);
        context.lineTo(x, y);
        context.stroke();
      }

      if (clouds) {
        const drift = still ? 0 : Math.sin((now / CLOUD_DRIFT_MS) * Math.PI * 2) * CLOUD_DRIFT_PX;
        context.drawImage(
          clouds.layer,
          drift - CLOUD_DRIFT_PX,
          height - clouds.floor,
          width + CLOUD_DRIFT_PX * 2,
          clouds.floor,
        );
      }
    };

    const loop = (now) => {
      if (!active) return;
      frame = requestAnimationFrame(loop);
      if (!pointer && !ripples.length && now - lastAt < CALM_FRAME_MS) return;
      lastAt = now;
      draw(now);
    };
    const paintOnce = () => { if (width && height) draw(performance.now()); };
    const local = (event) => {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };

    const size = new ResizeObserver(() => {
      const first = !clouds;
      resize();
      // Later sizes paint now, or the sky would blink; the first one waits so the page answers sooner.
      if (first) frame = requestAnimationFrame(paintOnce);
      else paintOnce();
    });
    size.observe(canvas);
    signal.addEventListener('abort', () => {
      size.disconnect();
      cancelAnimationFrame(frame);
    });
    if (still) return;
    window.noite.whileActive(canvas, () => {
      active = true;
      frame = requestAnimationFrame(loop);
    }, () => {
      active = false;
      cancelAnimationFrame(frame);
    }, signal);
    host.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') pointer = local(event); }, { signal });
    host.addEventListener('pointerleave', () => { pointer = null; }, { signal });
    host.addEventListener('pointerdown', (event) => {
      if (!active || event.target.closest('a, button, input, select, [data-stack]')) return;
      ripples.push({ ...local(event), at: performance.now() });
    }, { signal });
  }

  window.noite?.add('céu', 'canvas[data-sky]', start);
})();
