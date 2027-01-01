/**
 * Funções comuns aos modelos: dinheiro, datas do negócio, contato e movimento.
 * A configuração vem de atributos do <html>:
 *   lang, data-whatsapp (só dígitos, com o país), data-moeda (BRL, EUR...), data-fuso (IANA).
 * Este bloco é copiado para cada modelo por scripts/sync-nucleo.mjs. Edite a origem, não a cópia.
 */
const SixM = (() => {
  'use strict';

  const root = document.documentElement;
  const locale = root.lang || 'pt-BR';
  const currency = root.dataset.moeda || 'BRL';
  const timeZone = root.dataset.fuso || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const digits = (root.dataset.whatsapp ?? '').replace(/\D/g, '');
  /** E.164 allows up to 15 digits; fewer than 8 is a typo, not a number. */
  const phone = digits.length >= 8 && digits.length <= 15 ? digits : '';

  /* ---------- text and money ---------- */
  const plain = (text) => text.replace(/[\u00a0\u202f]/g, ' ');
  /** Always receives whole cents. `short` drops ",00" from round values. */
  const money = (cents, { short = false } = {}) => new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: short && cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
  const cents = (node, name = 'centavos') => {
    const value = Number(node.dataset[name]);
    return Number.isInteger(value) && value >= 0 ? value : null;
  };
  const make = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    node.append(...children.filter((child) => child !== null && child !== undefined));
    return node;
  };

  /* ---------- civil time of the business ---------- */
  /** Date and minutes on the wall clock of the business, whatever the visitor's zone. */
  const civil = (instant = new Date(), zone = timeZone) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
      }).formatToParts(instant).map(({ type, value }) => [type, value]),
    );
    return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  };
  /** Civil dates are plain "YYYY-MM-DD" text; UTC here only avoids daylight saving jumps. */
  const asUtc = (date) => new Date(`${date}T00:00:00Z`);
  const addDays = (date, amount) => {
    const next = asUtc(date);
    next.setUTCDate(next.getUTCDate() + amount);
    return next.toISOString().slice(0, 10);
  };
  const weekday = (date) => asUtc(date).getUTCDay();
  const formatDate = (date, options) => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(asUtc(date));
  const parseTime = (text) => {
    const [hours, minutes = '0'] = text.split(':');
    return Number(hours) * 60 + Number(minutes);
  };
  const clock = (minutes) => {
    const rest = minutes % 60;
    return `${Math.floor(minutes / 60) % 24}h${rest ? String(rest).padStart(2, '0') : ''}`;
  };
  const duration = (minutes) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}`);
  const DAY = 1440;
  /** "09:00-12:00 18:00-01:00" becomes [[540, 720], [1080, 1500]]: an end before the start is after midnight. */
  const periods = (text = '') => {
    const ranges = text.trim().split(/[\s,]+/)
      .filter(s => /^(?:[01]?\d|2[0-3]):[0-5]\d-(?:(?:[01]?\d|2[0-3]):[0-5]\d|24:00)$/.test(s))
      .map(s => s.split('-').map(parseTime)).filter(([a,b]) => b !== a)
      .map(([a,b]) => [a,b > a ? b : b + DAY]).sort(([a],[b]) => a-b);
    const merged = [];
    for (const [a,b] of ranges) {
      const last = merged.at(-1);
      if (last && last[1] > a) last[1] = Math.max(last[1],b);
      else merged.push([a,b]);
    }
    return merged;
  };
  /** The period open right now, also when it started yesterday; `hoursOn` gives the periods of a date. */
  const openPeriod = (hoursOn, now = civil()) => [0, 1].map((back) => hoursOn(addDays(now.date, -back)).find(([from, to]) => now.minutes + back * DAY >= from && now.minutes + back * DAY < to)).find(Boolean) ?? null;
  /** True when the visitor reads a different wall clock from the business. */
  const otherZone = (instant = new Date()) => {
    const here = civil(instant, Intl.DateTimeFormat().resolvedOptions().timeZone);
    const there = civil(instant);
    return here.date !== there.date || here.minutes !== there.minutes;
  };
  /** How people call the clock of the business: "Horário Padrão de Brasília", never "America/Sao_Paulo". */
  const zoneName = (instant = new Date()) => new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'longGeneric' }).formatToParts(instant).find(({ type }) => type === 'timeZoneName').value;

  /* ---------- contact ---------- */
  const whatsapp = (message) => (phone ? `https://wa.me/${phone}?text=${encodeURIComponent(plain(message))}` : null);

  /** Without a number the visitor still leaves with the finished text, ready to paste. */
  function offerCopy(anchor, label = 'Copiar o texto') {
    const text = make('textarea', { readonly: true, rows: '4', 'aria-label': 'Texto do pedido', class: 'sixm-texto', hidden: true });
    const note = make('p', { role: 'status', class: 'sixm-aviso' });
    const button = make('button', { type: 'button', class: anchor.className, 'data-copiar': true, text: label });
    button.addEventListener('click', async () => {
      text.hidden = false;
      text.select();
      try {
        await navigator.clipboard.writeText(text.value);
        note.textContent = 'Texto copiado. Falta o negócio informar aqui para onde enviar.';
      } catch {
        note.textContent = 'Selecione e copie o texto. Falta o negócio informar aqui para onde enviar.';
      }
    });
    anchor.hidden = true;
    anchor.removeAttribute('href');
    anchor.after(button, text, note);
    return text;
  }

  /** One contact link. `set(message)` keeps its address in step with the page. */
  function contact(anchor, copyLabel) {
    if (phone) return { set: (message) => { anchor.href = whatsapp(message); } };
    const text = offerCopy(anchor, copyLabel);
    return { set: (message) => { text.value = plain(message); } };
  }

  /** Fixed links: the number comes from data-whatsapp, the message stays the one written in the page. */
  function wireContacts(scope = document) {
    for (const anchor of scope.querySelectorAll('a[data-acao="whatsapp"]')) {
      let message = anchor.dataset.mensagem;
      if (message === undefined) {
        const query = (anchor.getAttribute('href') ?? '').split('?')[1] ?? '';
        message = new URLSearchParams(query).get('text') ?? '';
      }
      contact(anchor).set(message);
    }
  }

  /* ---------- motion ---------- */
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotionChange = (listener) => reduced.addEventListener('change', listener);
  /** <button data-pausar> stops and resumes the looping animations of the page. */
  function wirePause() {
    for (const button of document.querySelectorAll('[data-pausar]')) {
      button.addEventListener('click', () => {
        const paused = root.dataset.movimento !== 'pausado';
        root.dataset.movimento = paused ? 'pausado' : 'ativo';
        button.textContent = paused ? 'Retomar movimento' : 'Pausar movimento';
      });
    }
  }

  /**
   * Runs the page. Interactive parts only replace the static ones (.sem-js) when everything
   * started, so a script failure leaves a readable page with working links.
   */
  function start(run) {
    // Sample pages accept ?cores=name so the gallery can preview the color sets.
    if (document.body.hasAttribute('data-demo')) {
      const chosen = new URLSearchParams(location.search).get('cores');
      if (chosen) root.dataset.cores = chosen;
    }
    run();
    wireContacts();
    wirePause();
    root.classList.add('js');
  }

  return { root, locale, phone, timeZone, plain, money, cents, make, civil, addDays, weekday, formatDate, parseTime, clock, duration, periods, openPeriod, otherZone, zoneName, whatsapp, contact, reduced, onMotionChange, start };
})();
