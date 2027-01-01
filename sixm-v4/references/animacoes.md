# Animações

Receitas completas, cada uma independente. Os exemplos vivos estão em `assets/exemplos.html`, gerado a partir deste arquivo por `scripts/build-examples.mjs`.

As cores usam `var(--accent, #7023f6)`: dentro de um modelo seguem a paleta escolhida; fora dele, funcionam sozinhas. Cada receita cria só os atributos e propriedades de que precisa e apaga só esses. Nunca remova o `style` inteiro de um elemento do site: ele pode ter valores do cliente.

## Sumário

Regras de movimento · Título que entra em foco · Aparecer ao rolar · Texto com brilho · Borda de luz girando · Brilho que segue o ponteiro · Cartão que inclina · Flutuar e pulsar · Linha que se desenha · Faixa que passa sem fim · Seguir com suavidade · Barra ligada à rolagem · Troca de conteúdo com transição

## Regras de movimento

**Cada movimento precisa de um motivo:** mostrar o que mudou, guiar o olhar ou responder a um gesto. Sem motivo, só atrasa a leitura.

| Tipo | Duração | Curva |
|---|---|---|
| Resposta a clique ou ponteiro | 150 a 250 ms | `ease-out` |
| Entrada de bloco | 400 a 800 ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Saída | 200 a 300 ms (mais rápida que a entrada) | `ease-in` |
| Enfeite de fundo, em repetição | 5 a 10 s | `ease-in-out` |

- Em sequência, atrase cada item de 60 a 120 ms. Depois do sexto, pare de somar.
- Anime `transform`, `translate`, `rotate`, `scale` e `opacity`, que o navegador faz sem recalcular a página. `width`, `height`, `top` e `margin` engasgam. `filter: blur` é caro: só em entradas curtas.
- Some efeitos só quando contam a mesma história. Dois movimentos contínuos na mesma tela disputam o olhar: escolha o que ajuda a entender ou a decidir.
- Movimento que começa sozinho e passa de cinco segundos precisa de um jeito de parar, à vista e pelo teclado. O ponteiro por cima não basta: não existe no toque.
- O conteúdo nunca depende da animação para existir: sem JavaScript, tudo aparece.
- Respeite quem pede menos movimento. No CSS:

  ```
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
  }
  ```

  Use `transition: none`, não uma duração minúscula: com `0.01ms` toda propriedade ganha uma transição, e um script que mede o elemento logo depois lê o valor antigo.

  No JavaScript, guarde `const calm = matchMedia('(prefers-reduced-motion: reduce)')`, confira `calm.matches` antes de ligar `setInterval` ou `requestAnimationFrame` e escute `change`: a pessoa pode mudar a preferência com a página aberta.
- Pare de desenhar o que está fora da tela (`IntersectionObserver`), com a aba oculta e quando já chegou ao destino.
- Nos modelos, `<button data-pausar>` já para tudo que se repete.

## Título que entra em foco

Cada palavra sai do borrão, uma depois da outra.

```html
<h1 id="title" aria-label="Feito para aparecer">Feito para aparecer</h1>
```

```css
h1 { font-size: 2.2rem; text-align: center; }
.word { display: inline-block; animation: focus-in 0.8s cubic-bezier(0.16, 1, 0.3, 1) both; }
@keyframes focus-in { from { opacity: 0; filter: blur(14px); translate: 0 0.35em; } }
```

```js
const title = document.getElementById('title');
const words = title.textContent.split(' ').map((text, index) => {
  const word = document.createElement('span');
  word.className = 'word';
  word.textContent = text;
  word.setAttribute('aria-hidden', 'true');
  word.style.animationDelay = `${index * 0.12}s`;
  return word;
});
title.replaceChildren(...words.flatMap((word) => [word, ' ']));
```

## Aparecer ao rolar

O bloco sobe quando entra na tela. A classe `js` garante que, sem script, nada fica escondido.

```html
<p class="hint">Role aqui dentro</p>
<div class="item">Primeiro</div>
<div class="item">Segundo</div>
<div class="item">Terceiro</div>
<div class="item">Quarto</div>
```

```css
body { display: block; padding: 1rem; }
.hint { height: 11rem; opacity: 0.7; text-align: center; }
.item { margin-bottom: 1rem; padding: 1.5rem; border-radius: 1rem; background: #1c1330; }
.js .item { opacity: 0; translate: 0 28px; transition: opacity 0.6s, translate 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
.js .item.in { opacity: 1; translate: 0; }
```

```js
document.documentElement.classList.add('js');
const seen = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    }
  },
  { threshold: 0.2 },
);
for (const item of document.querySelectorAll('.item')) seen.observe(item);
```

## Texto com brilho

Um reflexo atravessa as letras. Use em uma ou duas palavras, não num parágrafo.

```html
<p class="shine">Oferta de lançamento</p>
```

```css
.shine {
  font-size: 1.8rem;
  font-weight: 700;
  background: linear-gradient(100deg, #fff 20%, var(--accent-glow, #ab7aff) 50%, #fff 80%) 0 0 / 220% 100%;
  background-clip: text;
  color: transparent;
  animation: shine 3.5s linear infinite;
}
@keyframes shine { to { background-position: -220% 0; } }
```

## Borda de luz girando

`@property` ensina o navegador a animar um ângulo. Sem ele a borda fica parada, mas continua bonita.

```html
<div class="ring">Plano em destaque</div>
```

```css
@property --angle { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
.ring {
  border: 2px solid transparent;
  border-radius: 1rem;
  padding: 2rem 2.5rem;
  background:
    linear-gradient(#140c26, #140c26) padding-box,
    conic-gradient(from var(--angle), var(--accent, #7023f6), #fff, var(--accent, #7023f6) 30%, var(--accent, #7023f6)) border-box;
  animation: turn 4s linear infinite;
}
@keyframes turn { to { --angle: 360deg; } }
```

## Brilho que segue o ponteiro

O JavaScript só informa a posição; o desenho é do CSS.

```html
<div class="spot">Passe o mouse aqui</div>
```

```css
.spot {
  width: 16rem;
  padding: 3.5rem 1rem;
  text-align: center;
  border: 1px solid #2c2246;
  border-radius: 1rem;
  background:
    radial-gradient(12rem circle at var(--x, 50%) var(--y, 0%), color-mix(in srgb, var(--accent-glow, #ab7aff) 35%, transparent), transparent 70%),
    #140c26;
}
```

```js
const card = document.querySelector('.spot');
card.addEventListener('pointermove', (event) => {
  const box = card.getBoundingClientRect();
  card.style.setProperty('--x', `${event.clientX - box.left}px`);
  card.style.setProperty('--y', `${event.clientY - box.top}px`);
});
```

## Cartão que inclina

Só com mouse: no toque o cartão ficaria torto depois que o dedo sai.

```html
<div class="tilt">Passe o mouse aqui</div>
```

```css
.tilt {
  padding: 3.5rem 2.5rem;
  border-radius: 1rem;
  background: linear-gradient(140deg, var(--accent, #7023f6), var(--accent-deep, #5509d7));
  transform: perspective(700px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform 0.2s ease-out;
}
```

```js
const card = document.querySelector('.tilt');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rest = () => { for (const name of ['--rx', '--ry']) card.style.removeProperty(name); };
card.addEventListener('pointermove', (event) => {
  if (calm.matches || event.pointerType !== 'mouse') return;
  const box = card.getBoundingClientRect();
  card.style.setProperty('--rx', `${(0.5 - (event.clientY - box.top) / box.height) * 14}deg`);
  card.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 14}deg`);
});
card.addEventListener('pointerleave', rest);
calm.addEventListener('change', rest);
```

## Flutuar e pulsar

Flutuar serve para uma imagem principal. Pulsar indica algo ao vivo (aberto agora, no ar).

```html
<div class="float">✦</div>
<p class="live"><i></i> Aberto agora</p>
```

```css
body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.5rem; }
.float { font-size: 4rem; color: var(--accent-glow, #ab7aff); animation: float 5s ease-in-out infinite; }
@keyframes float { 50% { translate: 0 -14px; rotate: 8deg; } }
.live { display: flex; align-items: center; gap: 0.6rem; }
.live i { width: 0.6rem; height: 0.6rem; border-radius: 50%; background: #5fe6a0; animation: ping 1.8s ease-out infinite; }
@keyframes ping { from { box-shadow: 0 0 0 0 #5fe6a0aa; } 80%, to { box-shadow: 0 0 0 0.7rem #5fe6a000; } }
```

## Linha que se desenha

Um traço de SVG aparece do começo ao fim, uma vez. `pathLength="1"` dispensa medir o caminho.

```html
<svg viewBox="0 0 300 100" fill="none" aria-hidden="true">
  <path pathLength="1" d="M10 80 C 80 -20, 140 120, 200 50 S 270 20, 290 30" />
</svg>
```

```css
svg { width: min(100%, 300px); }
path {
  stroke: var(--accent-glow, #ab7aff);
  stroke-width: 4;
  stroke-linecap: round;
  stroke-dasharray: 1;
  animation: draw 2.4s ease-in-out both;
}
@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
```

## Faixa que passa sem fim

No HTML a lista aparece uma vez só. O script faz a cópia que emenda sem salto e a esconde dos leitores de tela. Tem botão de parar, descansa fora da tela e, com movimento reduzido ou sem script, vira uma lista comum, inteira à vista.

```html
<div class="marquee">
  <ul><li>Corte</li><li>Barba</li><li>Sobrancelha</li><li>Hidratação</li></ul>
</div>
<button type="button" class="hold" hidden>Parar a faixa</button>
```

```css
body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; }
.marquee { width: 100%; }
.marquee ul { display: flex; flex-wrap: wrap; justify-content: space-around; gap: 0.75rem 2rem; margin: 0; padding: 0 1rem; list-style: none; font-size: 1.4rem; }
.marquee.moving { display: flex; overflow: clip; mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.marquee.moving ul { flex: none; flex-wrap: nowrap; min-width: 100%; animation: pass 14s linear infinite; }
.marquee.held ul, .marquee.away ul, .marquee:hover ul { animation-play-state: paused; }
@keyframes pass { to { translate: -100% 0; } }
.hold { min-height: 2.75rem; padding: 0 1.25rem; border: 1px solid #4a3a7a; border-radius: 999px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.hold[hidden] { display: none; }
```

```js
const strip = document.querySelector('.marquee');
const hold = document.querySelector('.hold');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let copy = null;
function review() {
  if (Boolean(copy) === !calm.matches) return;
  if (copy) { copy.remove(); copy = null; } else {
    copy = strip.firstElementChild.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    strip.append(copy);
  }
  strip.classList.toggle('moving', Boolean(copy));
  hold.hidden = !copy;
}
hold.addEventListener('click', () => {
  hold.textContent = strip.classList.toggle('held') ? 'Mover a faixa' : 'Parar a faixa';
});
new IntersectionObserver(([entry]) => strip.classList.toggle('away', !entry.isIntersecting)).observe(strip);
calm.addEventListener('change', review);
review();
```

## Seguir com suavidade

A base de quase todo movimento interativo: a cada quadro, anda uma fração do que falta. A conta com `Math.exp` dá a mesma velocidade em telas de 60 e de 120 quadros. Quando chega, para de desenhar; o próximo gesto liga de novo. Com movimento reduzido, vai direto ao lugar.

```html
<p>Mova o ponteiro</p>
<div class="dot" aria-hidden="true"></div>
```

```css
.dot { position: fixed; top: 0; left: 0; width: 1.5rem; height: 1.5rem; margin: -0.75rem; border-radius: 50%; background: var(--accent-glow, #ab7aff); box-shadow: 0 0 24px var(--accent-glow, #ab7aff); translate: 50vw 70vh; pointer-events: none; }
```

```js
const dot = document.querySelector('.dot');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ARRIVED_PX = 0.2;
const target = { x: innerWidth / 2, y: innerHeight * 0.7 };
const now = { ...target };
let last = 0;
let frame = 0;
const place = () => { dot.style.translate = `${now.x}px ${now.y}px`; };
function step(time) {
  const blend = 1 - Math.exp(-8 * Math.min(0.1, (time - last) / 1000));
  last = time;
  now.x += (target.x - now.x) * blend;
  now.y += (target.y - now.y) * blend;
  const arrived = Math.hypot(target.x - now.x, target.y - now.y) < ARRIVED_PX;
  if (arrived) Object.assign(now, target);
  place();
  frame = arrived ? 0 : requestAnimationFrame(step);
}
addEventListener('pointermove', (event) => {
  Object.assign(target, { x: event.clientX, y: event.clientY });
  if (calm.matches) { cancelAnimationFrame(frame); frame = 0; Object.assign(now, target); place(); return; }
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(step);
});
```

## Barra ligada à rolagem

Só CSS, com `animation-timeline`. Nem todo navegador tem: por isso o `@supports`, e a barra deve ser um enfeite, nunca informação necessária.

```html
<div class="bar"></div>
<p>Role aqui dentro</p>
<div class="tall"></div>
```

```css
body { display: block; text-align: center; }
.tall { height: 40rem; }
.bar { position: fixed; top: 0; left: 0; width: 100%; height: 6px; background: var(--accent-glow, #ab7aff); transform-origin: left; scale: 0 1; }
@supports (animation-timeline: scroll()) {
  .bar { animation: grow linear both; animation-timeline: scroll(); }
}
@keyframes grow { to { scale: 1 1; } }
```

## Troca de conteúdo com transição

`startViewTransition` anima entre o antes e o depois. Onde não existe, ou com movimento reduzido, a troca acontece na hora. Um segundo clique durante a animação pula para o fim dela, sem perder a troca.

```html
<button type="button">Ver o outro plano</button>
<p class="plan" role="status">Plano mensal</p>
```

```css
body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; }
button { min-height: 2.75rem; padding: 0 1.5rem; border: 0; border-radius: 999px; background: var(--accent, #7023f6); color: #fff; font: inherit; cursor: pointer; }
.plan { font-size: 1.6rem; view-transition-name: plan; }
```

```js
const plan = document.querySelector('.plan');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const swap = () => { plan.textContent = plan.textContent === 'Plano mensal' ? 'Plano anual' : 'Plano mensal'; };
document.querySelector('button').addEventListener('click', () => {
  if (calm.matches || !document.startViewTransition) { swap(); return; }
  // A skipped animation rejects "ready"; the content is changed all the same.
  document.startViewTransition(swap).ready.catch(() => {});
});
```
