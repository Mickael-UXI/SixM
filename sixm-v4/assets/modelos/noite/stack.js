/**
 * A stack of plates in CSS 3D for [data-stack]: they land one by one, follow the pointer,
 * spin when dragged and pull apart on click, on the button or when scrolled away.
 * No library and no WebGL.
 */
(() => {
  'use strict';

  const INTRO_SECONDS = 2.2;
  const TILT_DEG = 60;
  const BASE_TURN_DEG = 45;
  const SWAY_DEG = 8;
  const POINTER_TURN_DEG = 14;
  const POINTER_TILT_DEG = 6;
  const EASING = 6;
  const DRAG_TURN = 0.5;
  const SPIN_FRICTION = 2.5;
  const CLICK_SLOP_PX = 6;
  /** Gaps and drop height as shares of the plate size. */
  const REST_GAP = 0.21;
  const EXPLODED_GAP = 0.42;
  const DROP_HEIGHT = 0.45;
  const DROP_STAGGER = 0.18;
  const SLICES = 6;
  const SLICE_PX = 2;
  const ORBITERS = [
    { radius: 0.95, height: 0.25, bob: 0.18, speed: 0.55, phase: 0 },
    { radius: 1.12, height: -0.1, bob: 0.12, speed: 0.4, phase: 2.2 },
    { radius: 0.82, height: 0.55, bob: 0.1, speed: 0.75, phase: 4.1 },
  ];

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const easeOut = (value) => 1 - (1 - value) ** 3;
  function start(host, { signal, still }) {
    const stage = host.querySelector('.stack-stage');
    const world = host.querySelector('.stack-world');
    const layers = Array.from(host.querySelectorAll('.layer'));
    if (!stage || !world || layers.length === 0) return;
    const toggle = (host.querySelector('[data-stack-open]') ?? host.parentElement.querySelector('[data-stack-open]'));

    const slabs = [];
    for (const layer of layers) {
      for (let slice = SLICES; slice >= 1; slice -= 1) {
        const slab = document.createElement('div');
        slab.className = 'slab';
        slab.style.transform = `translateZ(${-slice * SLICE_PX}px)`;
        layer.prepend(slab);
        slabs.push(slab);
      }
    }
    const orbiters = ORBITERS.map((route) => {
      const node = document.createElement('span');
      node.className = 'orbiter';
      world.append(node);
      return { route, node };
    });

    let open = false;
    let spread = 0;
    let spin = 0;
    let velocity = 0;
    let dragging = null;
    let active = false;
    let frame = 0;
    let startedAt = 0;
    let lastAt = 0;
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

    const draw = (now) => {
      startedAt ||= now;
      const elapsed = Math.min(0.1, lastAt ? (now - lastAt) / 1000 : 0);
      lastAt = now;
      const time = (now - startedAt) / 1000;
      const size = layers[0].offsetWidth;
      const blend = 1 - Math.exp(-EASING * elapsed);
      pointer.x += (pointer.targetX - pointer.x) * blend;
      pointer.y += (pointer.targetY - pointer.y) * blend;
      // Scrolling the stack away pulls the plates apart.
      const scrolled = clamp01(-host.getBoundingClientRect().top / host.clientHeight);
      const target = Math.max(open ? 1 : 0, scrolled);
      spread = active ? spread + (target - spread) * blend : Number(open);
      if (!dragging) {
        spin += velocity * elapsed;
        velocity *= Math.exp(-SPIN_FRICTION * elapsed);
      }

      const sway = still ? 0 : Math.sin(time * 0.5) * SWAY_DEG;
      const turn = BASE_TURN_DEG + sway + spin + pointer.x * POINTER_TURN_DEG;
      const tilt = TILT_DEG - pointer.y * POINTER_TILT_DEG;
      world.style.transform = `rotateX(${tilt}deg) rotateZ(${turn}deg)`;

      const intro = still ? 1 : clamp01(time / INTRO_SECONDS);
      const gap = (REST_GAP + (EXPLODED_GAP - REST_GAP) * spread) * size;
      const middle = (layers.length - 1) / 2;
      const duration = 1 - DROP_STAGGER * (layers.length - 1);
      layers.forEach((layer, index) => {
        const landed = easeOut(clamp01((intro - index * DROP_STAGGER) / duration));
        const height = (index - middle) * gap + (1 - landed) * DROP_HEIGHT * size * (1 + index * 0.4);
        layer.style.transform = `translateZ(${height}px)`;
        layer.style.opacity = String(clamp01(landed * 2));
      });
      layers[layers.length - 1].style.setProperty('--level', String(window.ambient?.level() ?? 0));

      for (const { route, node } of orbiters) {
        const angle = (still ? 1.2 : time) * route.speed + route.phase;
        const x = Math.cos(angle) * route.radius * size;
        const y = Math.sin(angle) * route.radius * size;
        const z = (route.height + Math.sin(angle * 2) * route.bob) * size;
        // Turned back toward the camera so it never shows edge on.
        node.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${-turn}deg) rotateX(${-tilt}deg)`;
      }
    };

    const loop = (now) => {
      if (!active) return;
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    /** Without motion each change jumps straight to its end. */
    const settle = () => {
      startedAt = -1e6;
      lastAt = 0;
      spread = Number(open);
      draw(performance.now());
    };

    const flip = () => {
      open = !open;
      if (toggle) toggle.textContent = open ? 'Fechar camadas' : 'Abrir camadas';
      window.ambient?.whoosh();
      if (!active) settle();
    };
    toggle?.addEventListener('click', flip, { signal });

    stage.addEventListener('pointerdown', (event) => {
      dragging = { x: event.clientX, from: event.clientX };
      velocity = 0;
      stage.setPointerCapture(event.pointerId);
    }, { signal });
    stage.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const step = event.clientX - dragging.x;
      dragging.x = event.clientX;
      spin += step * DRAG_TURN;
      velocity = step * DRAG_TURN * 60;
      if (!active) draw(performance.now());
    }, { signal });
    const release = (event) => {
      if (!dragging) return;
      // A press that did not travel is a click, which opens the stack.
      const clicked = event.type === 'pointerup' && Math.abs(event.clientX - dragging.from) < CLICK_SLOP_PX;
      dragging = null;
      if (clicked) flip();
    };
    stage.addEventListener('pointerup', release, { signal });
    stage.addEventListener('pointercancel', release, { signal });

    if (!still) {
      window.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType !== 'mouse') return;
          pointer.targetX = (event.clientX / window.innerWidth) * 2 - 1;
          pointer.targetY = (event.clientY / window.innerHeight) * 2 - 1;
        },
        { passive: true, signal },
      );
    }
    const size = new ResizeObserver(() => { if (!active) settle(); });
    size.observe(host);
    if (still) settle();
    else {
      window.noite.whileActive(host, () => {
        active = true;
        lastAt = 0;
        frame = requestAnimationFrame(loop);
      }, () => {
        active = false;
        cancelAnimationFrame(frame);
      }, signal);
    }
    signal.addEventListener('abort', () => {
      size.disconnect();
      cancelAnimationFrame(frame);
      for (const node of [...slabs, ...orbiters.map((orbiter) => orbiter.node)]) node.remove();
      world.style.removeProperty('transform');
      for (const layer of layers) layer.removeAttribute('style');
      if (toggle) toggle.textContent = 'Abrir camadas';
    });
  }

  window.noite?.add('camadas', '[data-stack]', start);
})();
