/** Funções que rodam dentro da página: medem o que uma pessoa consegue ver, tocar e ler. */
export function installPageTools() {
  if (globalThis.__sixm) return;
  const style = (node) => getComputedStyle(node);
  const squeeze = (text) => text.replace(/\s+/g, ' ').trim();
  const describe = (node) => {
    if (!node) return 'nada';
    const label = squeeze(node.getAttribute?.('aria-label') || node.textContent || '').slice(0, 40);
    return `<${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}${typeof node.className === 'string' && node.className ? `.${node.className.trim().split(/\s+/).join('.')}` : ''}>${label ? ` "${label}"` : ''}`;
  };
  const rendered = (node) => node.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true });
  /** Kept only for screen readers: one pixel or fully clipped. */
  const readerOnly = (node) => {
    for (let at = node; at && at !== document.body; at = at.parentElement) {
      const { clipPath, position, overflow } = style(at);
      if (position === 'absolute' && (/inset\((?:50|100)%/.test(clipPath) || (overflow === 'hidden' && at.offsetWidth <= 1 && at.offsetHeight <= 1))) return true;
    }
    return false;
  };
  const opacity = (node) => {
    let value = 1;
    for (let at = node; at instanceof Element; at = at.parentElement) value *= Number(style(at).opacity);
    return value;
  };
  const inViewport = ({ left, top, right, bottom }) => right > 0 && bottom > 0 && left < innerWidth && top < innerHeight;

  /** True when something else that can be seen, like a fixed bar, passes over part of a line. */
  function under(rect, node) {
    if (!inViewport(rect)) return false;
    const spots = [0.05, 0.5, 0.95].flatMap((x) => [0.1, 0.9].map((y) => [rect.left + (rect.right - rect.left) * x, rect.top + (rect.bottom - rect.top) * y]));
    return spots.some(([x, y]) => {
      const hit = document.elementsFromPoint(x, y).find((item) => opacity(item) > 0.05);
      return Boolean(hit) && !hit.contains(node) && !node.contains(hit) && !(node instanceof SVGElement);
    });
  }

  /* ---------- text ---------- */
  const ids = new WeakMap();
  const nodes = [];
  const idOf = (node) => {
    if (!ids.has(node)) { ids.set(node, nodes.length); nodes.push(node); }
    return ids.get(node);
  };
  /** Text blocks: elements with words of their own, with the boxes of those words. */
  function texts(root = document.body) {
    const found = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const byParent = new Map();
    while (walker.nextNode()) {
      const { currentNode } = walker;
      const parent = currentNode.parentElement;
      if (!currentNode.data.trim() || !parent || parent.closest('script, style, noscript, template, option, [aria-hidden="true"], defs, symbol')) continue;
      byParent.set(parent, [...(byParent.get(parent) ?? []), currentNode]);
    }
    for (const [parent, words] of byParent) {
      if (!rendered(parent) || readerOnly(parent)) continue;
      const rects = words.flatMap((word) => {
        const range = document.createRange();
        range.selectNodeContents(word);
        return [...range.getClientRects()].filter(({ width, height }) => width > 1 && height > 1).map(({ left, top, right, bottom }) => ({ left, top, right, bottom }));
      });
      if (!rects.length) continue;
      const computed = style(parent);
      const svg = parent instanceof SVGElement;
      const clipped = computed.webkitBackgroundClip === 'text' || computed.backgroundClip === 'text';
      const box = parent.getBoundingClientRect();
      found.push({
        id: idOf(parent),
        text: squeeze(words.map((word) => word.data).join(' ')).slice(0, 60),
        name: describe(parent),
        rects,
        color: svg ? computed.fill : computed.webkitTextFillColor || computed.color,
        gradient: clipped,
        overlapped: rects.some((rect) => under(rect, parent)),
        opacity: opacity(parent),
        size: parseFloat(computed.fontSize) * (svg && parent.getScreenCTM ? Math.abs(parent.getScreenCTM()?.a ?? 1) : box.width && parent.offsetWidth ? Math.min(1, box.width / parent.offsetWidth) : 1),
        weight: Number(computed.fontWeight),
        disabled: Boolean(parent.closest(':disabled, [aria-disabled="true"], label:has(:disabled)')),
      });
    }
    return found;
  }

  /* ---------- controls ---------- */
  const CONTROLS = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="switch"], [role="tab"], [tabindex]:not([tabindex="-1"])';
  /** The area a finger can use: the control, or its label when the input itself is hidden. */
  const targetOf = (node) => {
    if (!node.matches('input')) return node;
    const box = node.getBoundingClientRect();
    const label = node.closest('label') ?? (node.id ? document.querySelector(`label[for="${CSS.escape(node.id)}"]`) : null);
    return label && (['radio', 'checkbox', 'file'].includes(node.type) || box.width < 4 || Number(style(node).opacity) === 0) ? label : node;
  };
  const controls = () => [...new Set([...document.querySelectorAll(CONTROLS)].filter((node) => !node.closest('[inert]')).map(targetOf))].filter((node) => rendered(node) && !readerOnly(node) && node.getBoundingClientRect().width > 0);
  const nameOf = (node) => {
    const byId = (node.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
    const label = node.labels?.length ? [...node.labels].map((item) => item.textContent).join(' ') : '';
    const image = [...(node.querySelectorAll?.('img[alt], svg[aria-label], svg title') ?? [])].map((item) => item.getAttribute('alt') ?? item.getAttribute('aria-label') ?? item.textContent).join(' ');
    return squeeze(byId || node.getAttribute('aria-label') || label || node.textContent || image || node.getAttribute('title') || node.getAttribute('placeholder') || '');
  };
  const belongs = (hit, node) => Boolean(hit) && (node === hit || node.contains(hit) || (hit.tagName === 'LABEL' && hit.contains(node)) || (node.tagName === 'LABEL' && node.control === hit));
  const hitAt = (x, y) => document.elementFromPoint(x, y);
  /** Skip links wait outside the screen and come in when they receive the focus. */
  function onFocus(node) {
    const target = node.closest(CONTROLS);
    if (!target) return false;
    const before = document.activeElement;
    const kept = target.getAttribute('style');
    target.style.setProperty('transition', 'none', 'important');
    target.focus({ preventScroll: true });
    const shown = document.activeElement === target && inViewport(target.getBoundingClientRect());
    if (before && before !== document.body) before.focus({ preventScroll: true });
    else target.blur();
    // Lets the link go back outside before its own transition is allowed again.
    target.getBoundingClientRect();
    if (kept === null) target.removeAttribute('style');
    else target.setAttribute('style', kept);
    return shown;
  }
  /** Which element answers a tap on each control, after bringing it to the middle of the screen. */
  function reach(node) {
    node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const box = [...node.getClientRects()].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (!box) return null;
    const middle = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    if (!inViewport(box)) return onFocus(node) ? null : { problem: 'fica fora da tela' };
    const spots = [middle, ...[[0.2, 0.3], [0.8, 0.3], [0.2, 0.7], [0.8, 0.7]].map(([x, y]) => [box.left + box.width * x, box.top + box.height * y])].filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
    const hits = spots.map(([x, y]) => hitAt(x, y));
    const good = hits.filter((hit) => belongs(hit, node)).length;
    if (!belongs(hits[0], node) || good < spots.length / 2) return { problem: `está coberto por ${describe(hits.find((hit) => !belongs(hit, node)))}` };
    return { box: { width: box.width, height: box.height }, middle };
  }
  /** Who speaks to the browser says the words on screen (WCAG 2.5.3), so a label has to carry them. */
  const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  function wordsLost(node) {
    const label = node.getAttribute('aria-label');
    if (!label) return null;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let seen = '';
    while (walker.nextNode()) {
      const { parentElement: parent, data } = walker.currentNode;
      if (!parent.closest('[aria-hidden="true"], svg, .sr-only') && parent.checkVisibility()) seen += `${data} `;
    }
    return plain(seen).length > 1 && !plain(label).includes(plain(seen)) ? `"${label}" não contém "${seen.trim().replace(/\s+/g, ' ')}"` : null;
  }
  function checkControls({ minimum, touch }) {
    const covered = [];
    const small = [];
    const nameless = [];
    const mute = [];
    for (const node of controls()) {
      const input = node.tagName === 'LABEL' ? node.control ?? node : node;
      if (!nameOf(input)) nameless.push(describe(node));
      const lost = node.matches('a, button, summary, [role="button"]') ? wordsLost(node) : null;
      if (lost) mute.push(lost);
      if (input.matches(':disabled') || input.getAttribute('aria-disabled') === 'true' || style(node).pointerEvents === 'none') continue;
      if (node.matches('[tabindex]') && !node.matches('a, button, input, select, textarea, summary, [role="button"], [role="switch"], [role="tab"]')) continue;
      const result = reach(node);
      if (!result) continue;
      if (result.problem) { covered.push(`${describe(node)} ${result.problem}`); continue; }
      if (!touch) continue;
      const inline = node.tagName === 'A' && style(node).display === 'inline' && squeeze(node.parentElement.textContent).length > squeeze(node.textContent).length + 8;
      if (inline) continue;
      const [x, y] = result.middle;
      const half = minimum / 2 - 1;
      // The real area counts, including one enlarged by a pseudo-element.
      const wide = result.box.width >= minimum - 0.5 || (belongs(hitAt(x - half, y), node) && belongs(hitAt(x + half, y), node));
      const tall = result.box.height >= minimum - 0.5 || (belongs(hitAt(x, y - half), node) && belongs(hitAt(x, y + half), node));
      if (!wide || !tall) small.push(`${describe(node)}: ${Math.round(result.box.width)} × ${Math.round(result.box.height)}`);
    }
    return { covered, small, nameless, mute };
  }

  /* ---------- whole page ---------- */
  function sideways() {
    const root = document.documentElement;
    const room = root.clientWidth;
    if (root.scrollWidth > room + 1) {
      const wide = [...document.body.querySelectorAll('*')].filter((node) => rendered(node) && node.getBoundingClientRect().right > room + 1).at(0);
      return `a página rola ${root.scrollWidth - room} px para o lado${wide ? `, por causa de ${describe(wide)}` : ''}`;
    }
    return null;
  }
  /** Words cut by the edge of the screen or by a box that does not scroll. */
  function cutTexts() {
    const cut = [];
    for (const { id, rects, text } of texts()) {
      const node = nodes[id];
      for (let at = node; at instanceof Element && at !== document.documentElement; at = at.parentElement) {
        const { overflowX, overflowY, position } = style(at);
        if (/auto|scroll/.test(overflowX + overflowY) && at !== document.body) break;
        if (/hidden|clip/.test(overflowX) && !(at instanceof SVGElement)) {
          const box = at.getBoundingClientRect();
          if (rects.some(({ left, right }) => left < box.left - 2 || right > box.right + 2)) { cut.push(`"${text}" cortado por ${describe(at)}`); break; }
        }
        if (position === 'fixed') break;
      }
    }
    return cut;
  }
  /** Color painted through the letters stops at the edge of the box: tails of ç, g and p get cut. */
  function cutTails() {
    const cut = [];
    const pen = document.createElement('canvas').getContext('2d');
    for (const node of document.body.querySelectorAll('*')) {
      const look = style(node);
      if (look.webkitBackgroundClip !== 'text' || !rendered(node) || look.transform !== 'none') continue;
      const text = [...node.childNodes].filter((child) => child.nodeType === 3 && child.textContent.trim()).at(-1);
      if (!text) continue;
      const range = document.createRange();
      const [word] = text.textContent.trim().split(/\s+/).slice(-1);
      const at = text.textContent.lastIndexOf(word);
      range.setStart(text, at);
      range.setEnd(text, at + word.length);
      const line = [...range.getClientRects()].at(-1);
      if (!line) continue;
      pen.font = `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
      const ink = pen.measureText(word);
      const scale = line.height / (ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent);
      const bottom = line.top + (ink.fontBoundingBoxAscent + ink.actualBoundingBoxDescent) * scale;
      const over = bottom - node.getBoundingClientRect().bottom;
      if (over > 1) cut.push(`"${word}" perde ${Math.round(over)} px embaixo: a cor pintada nas letras acaba antes delas`);
    }
    return cut;
  }
  /** A box with hidden overflow still moves when the focus asks for it, and nobody can bring it back. */
  const shifted = () => [...document.body.querySelectorAll('*')].filter((node) => (node.scrollTop || node.scrollLeft) && !node.matches('input, textarea') && !/auto|scroll/.test(style(node).overflow)).map((node) => `${describe(node).split('"')[0].trim()} rolou por dentro ${Math.round(node.scrollTop || node.scrollLeft)} px e escondeu parte do conteúdo; use overflow: clip`);
  /** What a visitor would notice after an action, without attributes meant only for assistive technology. */
  const signature = () => JSON.stringify([
    document.body.innerText, location.hash, Math.round(scrollY / 8), document.querySelectorAll('dialog[open], details[open], :popover-open').length,
    [...document.querySelectorAll('input, select, textarea')].map((node) => (node.type === 'checkbox' || node.type === 'radio' ? node.checked : node.value)),
  ]);
  const endless = () => document.getAnimations().filter((animation) => animation.playState === 'running' && animation.timeline instanceof DocumentTimeline && animation.effect?.getComputedTiming().iterations === Infinity && animation.effect.target && rendered(animation.effect.target));
  async function settle(limit = 1200) {
    // Counts frames really drawn: on a busy machine a smooth scroll only starts with the next one. The timer is for a page that draws nothing.
    const frame = () => new Promise((done) => { requestAnimationFrame(done); setTimeout(done, 1000); });
    const until = performance.now() + limit;
    let place = null;
    for (let still = 0; still < 5 && performance.now() < until;) {
      await frame();
      still = place === scrollY ? still + 1 : 0;
      place = scrollY;
    }
    while (performance.now() < until) {
      const busy = document.getAnimations().some((animation) => animation.playState === 'running' && animation.timeline instanceof DocumentTimeline && animation.effect?.getComputedTiming().iterations !== Infinity);
      if (!busy) return;
      await frame();
    }
  }
  globalThis.__sixm = { describe, rendered, readerOnly, texts, nodes, idOf, controls, nameOf, targetOf, belongs, hitAt, reach, onFocus, checkControls, sideways, cutTexts, cutTails, shifted, signature, endless, settle, inViewport, opacity };
}
