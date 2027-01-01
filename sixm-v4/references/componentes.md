# Componentes

Para levar um efeito ou uma interação a um site que já existe.

## Sumário

Antes · Efeitos do noite · Só CSS · Interações dos outros modelos · React e Next · Cuidados que já vêm no modelo

## Antes

Veja o que o site já tem: fontes, cores, botões, grade, biblioteca de componentes. O efeito se adapta ao site, não o contrário. Leve só as regras de que ele precisa, com nomes que não colidam (`button`, `header` e `*` soltos mudam a página inteira). Compare antes e depois nas páginas que não deviam mudar.

## Efeitos do noite

Marque com atributos e leve `effects.js` (mais `sky.js`, `stack.js` ou `music.js`, se usar). Eles precisam das variáveis de `style.css` (`:root`, `[data-palette]`, `.night`) e de `palettes.css` para as paletas prontas. Leve também o bloco `cabeca.js` do `<head>`, antes do estilo: sem ele, numa conexão lenta o topo aparece montado de um jeito e pula quando o script chega.

| Efeito | Marcação | Arquivo |
|---|---|---|
| Menu que encolhe em pílula, com barra de leitura | `<header class="site-header night" data-header>` com `.bar` e `<span class="read-progress">` | effects.js |
| Menu do celular | `<button class="menu-button" data-menu aria-expanded="false" aria-controls="site-nav">` | effects.js |
| Título palavra por palavra | `<h1 data-focus>` | effects.js |
| Palavra em destaque com feixes | `<span data-cover>palavra</span>`, dentro do `data-focus` | effects.js |
| Palavras que se alternam | `<span data-rotate="um\|dois\|três">um, dois e três</span>` | effects.js |
| Bloco que aparece ao rolar | `data-reveal` (dentro de `.grid`, entram em sequência) | effects.js |
| Cartão que inclina | `data-tilt` | effects.js |
| Borda que acende no ponteiro | `data-glow` (junte `.featured` no cartão principal) | effects.js |
| Lista que avança uma vez | `<ol data-steps>` dentro de `.console.night` | effects.js |
| Linha que se desenha ao rolar | `data-flight` com `.flight-line` e `.flight-marker` | effects.js |
| Botão que para o movimento | `<button data-pausar>` | effects.js |
| Céu com grade, estrelas e nuvens | `<canvas data-sky>` como filho de um bloco `position: relative` escuro | sky.js |
| Peça 3D em camadas | `data-stack` com `.stack-stage`, `.stack-world`, `.layer > .face` e `[data-stack-open]` | stack.js |
| Música ambiente | `<button data-music aria-pressed="false">` | music.js, só depois do clique |

O texto entre as tags é a versão completa: aparece sem JavaScript, para leitor de tela e para quem pede menos movimento.

## Só CSS

- `.night`: escurece um trecho, em qualquer tema. `.sheet`: folha que sobe sobre o topo.
- `.btn-launch`: botão principal com luz na borda. `.btn-ghost`: o secundário. `.banner.night`: chamada final.

## Interações dos outros modelos

Índice com desenho (`prancheta`), produto que se abre (`palco`), sacola (`botica`), montador (`grito`), quadro (`painel`), agenda (`cadeira`), diagrama (`fluxo`), obras em tela cheia (`ensaio`) e grade com lista (`programa`) moram no `index.html` de cada um. Leve quatro partes: o HTML do bloco, os dados que ele lê, o CSS dele e o script com o núcleo **uma vez só**. Os dados estão em `modelos.md`; o exemplo passo a passo está em "Juntar dois modelos".

## React e Next

O script de cada efeito lê o documento ao carregar. Numa aplicação que troca de tela sem recarregar, ligue e desligue com o componente:

```jsx
'use client';
import { useEffect, useRef } from 'react';

export function Reveal({ children }) {
  const box = useRef(null);
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const node = box.current;
    if (calm.matches) return undefined;
    node.classList.add('waiting');
    const sight = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      node.classList.remove('waiting');
      sight.disconnect();
    }, { threshold: 0.2 });
    sight.observe(node);
    return () => { sight.disconnect(); node.classList.remove('waiting'); };
  }, []);
  return <div ref={box}>{children}</div>;
}
```

- No servidor a página sai completa; só o que é movimento entra depois. Assim o texto existe sem JavaScript e a montagem não muda o HTML de lugar.
- Tudo que liga, desliga: `AbortController` para eventos, `disconnect` para observadores, `cancelAnimationFrame` e `clearInterval` para laços. O modo estrito do React monta duas vezes em desenvolvimento e mostra o que ficou preso.
- Com os arquivos do `noite` sem reescrever: carregue-os num efeito do cliente e chame `window.noite.mount()` ao entrar e `window.noite.unmount()` ao sair. `window.noite.add(nome, seletor, iniciar)` inclui um efeito seu, que recebe `signal`, `still` e `onEnd` para se limpar.
- Preço, disponibilidade e total que valem dinheiro são calculados no servidor, não no componente.

## Cuidados que já vêm no modelo

Mantenha-os ao mexer:

- Movimento reduzido vale ao abrir e se mudar com a página aberta: nada se move sozinho e tudo continua visível.
- Se o script falhar, o conteúdo aparece inteiro, com um caminho de contato.
- Desenho e laços param fora da tela, com a aba oculta e no botão de pausa.
- Foco visível, ordem de teclado natural, janelas que devolvem o foco a quem as abriu e alvos de 44 px ou mais.
- As fontes vão na pasta, sob a licença SIL Open Font License, com os textos junto.
