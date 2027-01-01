/**
 * Interface motion, switched on by data attributes: data-header, data-menu, data-focus, data-cover,
 * data-rotate, data-reveal, data-tilt, data-glow, data-steps, data-flight, data-music, data-pausar.
 * Every effect starts on its own: if one fails, the page and the others go on. The content is
 * complete without this file.
 *
 * window.noite: add(name, selector, setup), mount(), unmount(), whileActive(node, start, stop, signal).
 */
(() => {
  'use strict';

  const CONDENSE_AFTER_PX = 40;
  const WORD_STAGGER_S = 0.06;
  const LETTER_STAGGER_S = 0.035;
  const ROTATE_EVERY_MS = 2600;
  const REVEAL_STAGGER_S = 0.12;
  const MAX_TILT_DEG = 7;
  const STEP_EVERY_MS = 1300;
  const SMALLEST_FIT = 0.4;
  const BEAMS = [
    [5, 2.6, 0.2],
    [10, 1.9, 1.1],
    [90, 3.1, 0.6],
    [95, 2.3, 1.7],
  ];
  const SPARKS = [
    [6, 22], [14, 68], [22, 40], [29, 84], [37, 14], [44, 56], [52, 30], [58, 76],
    [66, 18], [72, 62], [79, 36], [86, 80], [92, 26], [96, 58], [33, 50], [63, 44],
  ];
  const LATTICE_ORBIT = [0, 1, 2, 5, 8, 7, 6, 3];

  const root = document.documentElement;
  const folder = new URL('.', document.currentScript.src);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const decoration = (className) => {
    const node = make('span', className);
    node.setAttribute('aria-hidden', 'true');
    return node;
  };

  /* ---------- registry: mount, unmount and motion state ---------- */
  const effects = [];
  let life = null;
  const paused = () => root.dataset.movimento === 'pausado';
  const watchers = new Set();
  const refreshActivity = () => { for (const watcher of watchers) watcher(); };

  /** Runs `start` while the node is on screen, the tab is visible and motion is on; `stop` otherwise. */
  function whileActive(node, start, stop, signal) {
    let near = false;
    let running = false;
    const review = () => {
      const should = near && !document.hidden && !paused() && !signal.aborted;
      if (should === running) return;
      running = should;
      if (running) start();
      else stop();
    };
    const sight = new IntersectionObserver((entries) => {
      near = entries[entries.length - 1].isIntersecting;
      review();
    });
    sight.observe(node);
    watchers.add(review);
    signal.addEventListener('abort', () => {
      sight.disconnect();
      watchers.delete(review);
      if (running) stop();
      running = false;
    });
  }

  function mountOne({ name, selector, setup }, scope) {
    for (const node of all(selector)) {
      try {
        setup(node, { signal: scope.signal, still: reduced.matches, onEnd: (undo) => scope.signal.addEventListener('abort', undo) });
      } catch (error) {
        console.warn(`O efeito "${name}" não iniciou; a página segue sem ele.`, error);
      }
    }
  }
  function mount() {
    if (life) return;
    life = new AbortController();
    for (const effect of effects) mountOne(effect, life);
    root.classList.add('js');
  }
  function unmount() {
    life?.abort();
    life = null;
    root.classList.remove('js');
  }
  /** Files loaded later (sky.js, stack.js) join the page at once when it is already running. */
  function add(name, selector, setup) {
    const effect = { name, selector, setup };
    effects.push(effect);
    if (life) mountOne(effect, life);
  }
  window.noite = { add, mount, unmount, whileActive, paused };

  document.addEventListener('visibilitychange', refreshActivity);
  // The preference can change with the page open: everything starts again under the new rule.
  reduced.addEventListener('change', () => { unmount(); mount(); });
  // Sample pages accept ?cores=name so the gallery can preview the palettes.
  if (document.body?.hasAttribute('data-demo')) {
    const chosen = new URLSearchParams(window.location.search).get('cores');
    if (chosen) root.dataset.palette = chosen;
  }

  /* ---------- header and menu ---------- */
  add('cabeçalho', '[data-header]', (header, { signal }) => {
    const update = () => {
      const room = root.scrollHeight - window.innerHeight;
      header.classList.toggle('condensed', window.scrollY > CONDENSE_AFTER_PX);
      header.style.setProperty('--progress', room > 0 ? String(window.scrollY / room) : '0');
    };
    window.addEventListener('scroll', update, { passive: true, signal });
    window.addEventListener('resize', update, { signal });
    update();
  });

  add('menu', '[data-menu]', (button, { signal, onEnd }) => {
    const header = button.closest('[data-header]');
    const nav = document.getElementById(button.getAttribute('aria-controls'));
    const wide = window.matchMedia('(min-width: 60.01rem)');
    const isOpen = () => header.classList.contains('menu-open');
    const setOpen = (open) => {
      header.classList.toggle('menu-open', open);
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Fechar' : 'Menu';
    };
    button.addEventListener('click', () => setOpen(!isOpen()), { signal });
    nav.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); }, { signal });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isOpen()) return;
      setOpen(false);
      button.focus();
    }, { signal });
    document.addEventListener('pointerdown', (event) => { if (isOpen() && !header.contains(event.target)) setOpen(false); }, { signal });
    wide.addEventListener('change', () => setOpen(false), { signal });
    onEnd(() => setOpen(false));
  });

  /* ---------- pause ---------- */
  add('pausa', '[data-pausar]', (button, { signal }) => {
    const label = () => { button.textContent = paused() ? 'Retomar movimento' : 'Pausar movimento'; };
    button.addEventListener('click', () => {
      root.dataset.movimento = paused() ? 'ativo' : 'pausado';
      label();
      refreshActivity();
    }, { signal });
    label();
  });
  // Looping decoration in style sheets rests while its block is out of sight.
  add('repouso', '.hero, .console', (block, { signal, onEnd }) => {
    whileActive(block, () => block.classList.remove('rest'), () => block.classList.add('rest'), signal);
    onEnd(() => block.classList.remove('rest'));
  });

  /* ---------- headline ---------- */
  /** Shrinks the headline until its longest word fits the screen. */
  add('título no espaço', '[data-focus]', (title, { signal, onEnd }) => {
    const fit = () => {
      title.style.removeProperty('--fit');
      const room = title.parentElement.clientWidth;
      const needed = title.scrollWidth;
      if (needed > room + 1) title.style.setProperty('--fit', String(Math.max(SMALLEST_FIT, (room / needed) * 0.99)));
    };
    window.addEventListener('resize', fit, { signal });
    // A font that arrives late changes every width.
    document.fonts?.addEventListener('loadingdone', fit, { signal });
    fit();
    onEnd(() => title.style.removeProperty('--fit'));
  });

  // Highlighted words. Runs before the headline split so the span moves as one piece.
  add('destaque', '[data-cover]', (cover, { still, onEnd }) => {
    if (still) return;
    const original = Array.from(cover.childNodes);
    const text = make('span', 'cover-text');
    for (const [top, duration, delay] of BEAMS) {
      const beam = decoration('cover-beam');
      Object.assign(beam.style, { top: `${top}%`, animationDuration: `${duration}s`, animationDelay: `${delay}s` });
      cover.append(beam);
    }
    SPARKS.forEach(([left, top], index) => {
      const spark = decoration('cover-spark');
      Object.assign(spark.style, { left: `${left}%`, top: `${top}%`, animationDelay: `${(index % 7) * 0.09}s` });
      cover.append(spark);
    });
    text.append(...original);
    cover.append(text);
    onEnd(() => cover.replaceChildren(...original));
  });

  // Each word comes into focus in turn, from a state that can already be read.
  add('título em foco', '[data-focus]', (title, { still, onEnd }) => {
    if (still) return;
    const original = Array.from(title.childNodes);
    let index = 0;
    const animated = (node) => {
      node.classList.add('focus-word');
      node.style.animationDelay = `${index * WORD_STAGGER_S}s`;
      index += 1;
      return node;
    };
    title.replaceChildren(...original.flatMap((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        // The wrapper animates so the element keeps its own effects.
        const holder = make('span');
        holder.append(child);
        return [animated(holder)];
      }
      return child.textContent.split(/(\s+)/).map((piece) => (piece.trim() ? animated(make('span', '', piece)) : document.createTextNode(piece)));
    }));
    onEnd(() => title.replaceChildren(...original));
  });

  // Cycling words. The markup holds the full sentence for readers without motion.
  add('palavras que trocam', '[data-rotate]', (host, { still, signal, onEnd }) => {
    const words = host.dataset.rotate.split('|').map((word) => word.trim()).filter(Boolean);
    if (still || words.length < 2) return;
    const original = Array.from(host.childNodes);
    const box = decoration('rotator');
    const current = make('span');
    // Every word reserves its real width, so nothing jumps and nothing is cut.
    box.append(...words.map((word) => make('span', 'rotator-sizer', word)), current);
    let index = 0;
    let timer = 0;
    const show = () => {
      let position = 0;
      current.replaceChildren(...words[index].split(' ').flatMap((word, i) => {
        const group = make('span', 'word');
        for (const letter of word) {
          const node = make('span', 'letter', letter);
          node.style.animationDelay = `${position * LETTER_STAGGER_S}s`;
          position += 1;
          group.append(node);
        }
        return i ? [' ', group] : [group];
      }));
      index = (index + 1) % words.length;
    };
    host.replaceChildren(make('span', 'sr-only', host.textContent), box);
    show();
    whileActive(host, () => { timer = setInterval(show, ROTATE_EVERY_MS); }, () => clearInterval(timer), signal);
    onEnd(() => host.replaceChildren(...original));
  });

  /* ---------- sections ---------- */
  // Only what is still below the fold waits for its turn: nothing already on screen disappears.
  add('entrada', '[data-reveal]', (node, { still, onEnd }) => {
    if (still || !('IntersectionObserver' in window) || node.getBoundingClientRect().top < window.innerHeight) return;
    const siblings = Array.from(node.parentElement.children);
    node.style.setProperty('--delay', `${node.parentElement.classList.contains('grid') ? siblings.indexOf(node) * REVEAL_STAGGER_S : 0}s`);
    node.classList.add('waiting');
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      node.classList.remove('waiting');
      seen.disconnect();
    }, { threshold: 0.01 });
    seen.observe(node);
    onEnd(() => {
      seen.disconnect();
      node.classList.remove('waiting');
      node.style.removeProperty('--delay');
    });
  });

  add('linha que avança', '[data-flight]', (flight, { still, signal, onEnd }) => {
    const update = () => {
      // Starts when the line shows up near the bottom and ends at mid screen.
      const progress = (window.innerHeight * 0.9 - flight.getBoundingClientRect().top) / (window.innerHeight * 0.45);
      flight.style.setProperty('--progress', String(still ? 1 : Math.min(1, Math.max(0, progress))));
    };
    window.addEventListener('scroll', update, { passive: true, signal });
    window.addEventListener('resize', update, { signal });
    update();
    onEnd(() => flight.style.removeProperty('--progress'));
  });

  add('cartão que inclina', '[data-tilt]', (card, { still, signal, onEnd }) => {
    if (still) return;
    const rest = () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); };
    card.addEventListener('pointermove', (event) => {
      // Touch would leave the card crooked after the finger lifts.
      if (event.pointerType !== 'mouse' || paused()) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--rx', `${-((event.clientY - box.top) / box.height - 0.5) * MAX_TILT_DEG}deg`);
      card.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * MAX_TILT_DEG}deg`);
    }, { signal });
    card.addEventListener('pointerleave', rest, { signal });
    onEnd(rest);
  });

  add('brilho no cartão', '[data-glow]', (card, { signal }) => {
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--x', `${event.clientX - box.left}px`);
      card.style.setProperty('--y', `${event.clientY - box.top}px`);
    }, { signal });
  });

  // A list worked through item by item, once. It ends complete, as it is without motion.
  add('etapas', '[data-steps]', (list, { still, signal, onEnd }) => {
    const items = Array.from(list.children);
    const lattices = items.map((item) => {
      const lattice = decoration('lattice');
      for (let cell = 0; cell < 9; cell += 1) {
        const dot = make('i');
        const order = LATTICE_ORBIT.indexOf(cell);
        if (order >= 0) {
          dot.dataset.lit = '';
          dot.style.animationDelay = `${(order / LATTICE_ORBIT.length) * 0.9}s`;
        }
        lattice.append(dot);
      }
      item.prepend(lattice);
      return lattice;
    });
    let tick = still ? items.length : 0;
    let timer = 0;
    const paint = () => items.forEach((item, index) => {
      item.classList.toggle('done', index < tick);
      item.classList.toggle('working', index === tick);
    });
    paint();
    if (!still) {
      whileActive(list, () => {
        timer = setInterval(() => {
          tick += 1;
          paint();
          if (tick >= items.length) clearInterval(timer);
        }, STEP_EVERY_MS);
      }, () => clearInterval(timer), signal);
    }
    onEnd(() => {
      for (const lattice of lattices) lattice.remove();
      for (const item of items) item.classList.remove('done', 'working');
    });
  });

  /* ---------- music: the module is only fetched when someone asks for it ---------- */
  let audio = null;
  const loadAudio = () => {
    audio ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('music.js', folder);
      script.onload = () => (window.ambient ? resolve(window.ambient) : reject(new Error('Web Audio indisponível')));
      script.onerror = () => reject(new Error('music.js não carregou'));
      document.head.append(script);
    });
    return audio;
  };
  add('música', '[data-music]', (button, { signal }) => {
    button.addEventListener('click', async () => {
      try {
        const playing = await (await loadAudio()).toggle();
        for (const other of all('[data-music]')) other.setAttribute('aria-pressed', String(playing));
      } catch (error) {
        console.warn('A música não está disponível neste navegador.', error);
        for (const other of all('[data-music]')) other.hidden = true;
      }
    }, { signal });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
