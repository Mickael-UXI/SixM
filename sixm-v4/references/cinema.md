# Cena opcional com GSAP e Three.js

O [adaptador de cena](../assets/estudio/cinema.mjs) constrói uma escultura de sete aros iluminados. O GSAP gira o conjunto uma vez, por 1,65 segundo. O Three.js desenha os quadros da transição e ajusta a câmera ao tamanho disponível. O código deixa a arte estática visível até o primeiro desenho bem-sucedido.

Use esta cena em uma abertura que ganhe com a mudança de perspectiva. Para uma inclinação simples ou um cartão que vira, consulte [3D com CSS](3d.md). Mantenha títulos, ações e informações importantes fora da área decorativa.

## Arte inicial

Coloque a figura no local reservado à arte. O SVG aparece mesmo sem JavaScript, com movimento reduzido ou quando o navegador não consegue renderizar a cena. O elemento externo reserva espaço antes do carregamento.

```html
<figure class="escultura" aria-hidden="true">
  <svg viewBox="0 0 480 360" fill="none" stroke="#259caa" stroke-width="8">
    <g transform="translate(240 180) rotate(-23)">
      <ellipse rx="146" ry="115" stroke="#ff9563"/>
      <ellipse rx="126" ry="104"/>
      <ellipse rx="106" ry="91"/>
      <ellipse rx="86" ry="77"/>
      <ellipse rx="66" ry="60" stroke="#ff9563"/>
      <ellipse rx="46" ry="43"/>
      <ellipse rx="26" ry="25"/>
    </g>
  </svg>
</figure>
```

```css
.escultura {
  position: relative;
  aspect-ratio: 4 / 3;
  width: min(100%, 48rem);
  margin: 0;
  pointer-events: none;
  background: #102537;
}
.escultura > svg,
.escultura > [data-cinema-canvas] {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.escultura[data-cinema-ativo] > svg { visibility: hidden }
```

## Ligação ao projeto

Copie `assets/estudio/cinema.mjs` para a pasta do módulo que inicializa a página. O adaptador aceita bibliotecas fornecidas pelo projeto. A SixM não inclui cópias do GSAP nem do Three.js e o adaptador não inicia downloads. Siga o gerenciador de dependências e o processo de revisão de licenças do projeto.

Em um projeto com os pacotes `gsap` e `three` disponíveis no empacotador, carregue os módulos sob demanda. Execute no navegador após a montagem da figura.

```js
import { montarCinema } from './cinema.mjs'

const palco = document.querySelector('.escultura')
const cena = montarCinema(palco, {
  async carregar() {
    const [{ gsap }, THREE] = await Promise.all([import('gsap'), import('three')])
    return { gsap, THREE }
  },
  aoFalhar: erro => console.warn('A arte estática foi mantida.', erro.message)
})
```

Se as bibliotecas já estiverem disponíveis na aplicação, use diretamente os objetos. Em um módulo sem empacotador, as referências precisam estar disponíveis localmente ou em um mapa de importação do projeto. Evite carregar outra versão das bibliotecas.

```js
import { montarCinema } from './cinema.mjs'

export function iniciarAbertura(elemento, gsap, THREE) {
  const cena = montarCinema(elemento, { gsap, THREE })
  return () => cena.desmontar()
}
```

Chame `cena.desmontar()` ao remover a figura ou trocar de página. Em React, invoque a função de montagem em um efeito e retorne a função de limpeza. Uma nova montagem no mesmo elemento encerra a anterior.

## O que conferir

| Situação | Comportamento esperado |
| --- | --- |
| A página abre com a figura fora da tela | O carregamento aguarda a entrada na área visível quando há IntersectionObserver. |
| O visitante reduz o movimento antes de abrir | A arte inicial permanece, sem invocar o carregador. |
| A preferência muda durante a animação | A cena libera seus recursos e a ilustração volta. |
| A aba fica oculta ou a figura sai da tela | A animação pausa e continua do ponto em que parou quando volta. |
| O contêiner muda de tamanho | A câmera se adapta. A densidade fica limitada a 2 e o maior lado do desenho a 2.048 pixels. |
| A animação termina | A cena permanece no quadro final. Uma mudança de tamanho ainda pode solicitar outro desenho. |
| Falta WebGL 2 ou uma biblioteca, ou o contexto é perdido | O SVG permanece disponível. Para tentar novamente, monte uma nova cena. |

A propriedade `cena.estado` indica a situação atual. Os valores possíveis são `aguardando`, `carregando`, `reduzido`, `animando`, `pausado`, `concluido`, `alternativo` e `desmontado`.

## Teste local

Na raiz da SixM, execute o comando abaixo.

```sh
node --test assets/estudio/cinema.test.mjs
```

Os [testes do adaptador](../assets/estudio/cinema.test.mjs) simulam o navegador, o GSAP e o Three.js. Cobrem o ciclo de montagem, pausas, descarte de geometrias e materiais, troca de preferência, perda de contexto e falha de importação. A avaliação visual exige um navegador com as bibliotecas reais e WebGL 2. Confira em um celular e em uma tela grande, com e sem redução de movimento, e confirme que o conteúdo ao lado continua acessível durante toda a transição.
