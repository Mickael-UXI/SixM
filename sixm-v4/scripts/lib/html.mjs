/** Leitura tolerante de HTML, só para conferir arquivos sem navegador e sem dependências. */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
/** Elements whose end tag may be omitted: a new one closes the previous. */
const SIBLINGS = { li: ['li'], p: ['p'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], option: ['option'] };
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

export const decodeEntities = (text) => text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
  if (name[0] !== '#') return NAMED[name.toLowerCase()] ?? whole;
  const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
});

export function parseHtml(source) {
  const elements = [];
  const texts = [];
  const open = [];
  const lineAt = (index) => source.slice(0, index).split('\n').length;
  const addText = (from, to, raw = false) => {
    const text = source.slice(from, to);
    if (text.trim()) texts.push({ text: raw ? text : decodeEntities(text), parent: open.at(-1) ?? null, index: from });
  };
  const token = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-z][\w:-]*)\s*>|<([a-z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?|\s*\/(?!>))*)\s*(\/?)>/gi;
  let last = 0;
  for (let match = token.exec(source); match; match = token.exec(source)) {
    addText(last, match.index);
    last = token.lastIndex;
    const [, closing, opening, rest, selfClosed] = match;
    if (closing) {
      const at = open.findLastIndex(({ tag }) => tag === closing.toLowerCase());
      if (at >= 0) open.length = at;
      continue;
    }
    if (!opening) continue;
    const tag = opening.toLowerCase();
    const attrs = {};
    for (const [, name, double, single, bare] of rest.matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      const key = name.toLowerCase();
      if (!Object.hasOwn(attrs, key)) attrs[key] = decodeEntities(double ?? single ?? bare ?? '');
    }
    if (SIBLINGS[tag]?.includes(open.at(-1)?.tag)) open.pop();
    const element = { tag, attrs, parent: open.at(-1) ?? null, index: match.index, line: lineAt(match.index), raw: '' };
    elements.push(element);
    if (selfClosed || VOID.has(tag)) continue;
    open.push(element);
    if (RAW.has(tag)) {
      const end = source.toLowerCase().indexOf(`</${tag}`, last);
      const stop = end < 0 ? source.length : end;
      element.raw = source.slice(last, stop);
      if (tag === 'title' || tag === 'textarea') addText(last, stop);
      token.lastIndex = stop;
      last = stop;
    }
  }
  addText(last, source.length);
  return { elements, texts, lineAt };
}

export const inside = (element, test) => {
  for (let node = element; node; node = node.parent) if (test(node)) return node;
  return null;
};
/** All the text below an element, in one line. */
export const textOf = (page, element) => page.texts.filter(({ parent }) => inside(parent, (node) => node === element)).map(({ text }) => text).join(' ').replace(/\s+/g, ' ').trim();
