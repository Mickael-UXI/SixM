import test from 'node:test';
import assert from 'node:assert/strict';
import { montarCinema } from './cinema.mjs';

function montarAmbiente({ reduzido = false, webgl = true } = {}) {
  const contador = { desenhos: 0, liberados: 0, contextos: 0, animacoes: 0, pausas: 0, descartes: 0, observadores: 0 };
  const observadores = {};
  function observador(tipo) {
    return class {
      constructor(fn) { observadores[tipo] = fn; }
      observe() { contador.observadores++; }
      disconnect() { contador.observadores--; }
    };
  }
  const preferencia = Object.assign(new EventTarget(), { matches: reduzido });
  const doc = Object.assign(new EventTarget(), {
    hidden: false,
    defaultView: {
      devicePixelRatio: 3, matchMedia: () => preferencia,
      IntersectionObserver: observador('area'), ResizeObserver: observador('tamanho')
    },
    createElement(tipo) {
      assert.equal(tipo, 'canvas');
      const gl = {
        isContextLost: () => false,
        getExtension: () => ({ loseContext: () => { contador.contextos--; } })
      };
      return Object.assign(new EventTarget(), {
        setAttribute() {},
        getContext(tipo) {
          assert.equal(tipo, 'webgl2');
          if (!webgl) return null;
          contador.contextos++;
          return gl;
        },
        remove() { palco.canvas = null; }
      });
    }
  });
  const palco = {
    ownerDocument: doc, clientWidth: 700, clientHeight: 420,
    append(canvas) { this.canvas = canvas; },
    setAttribute() { this.ativo = true; },
    removeAttribute() { this.ativo = false; }
  };
  class Objeto {
    rotation = { set() {} };
    position = { set() {} };
    add() {}
    updateProjectionMatrix() {}
    dispose() { contador.liberados++; }
  }
  class Renderer {
    render() { contador.desenhos++; }
    dispose() { contador.descartes++; }
    setPixelRatio(numero) { contador.escala = numero; }
    setSize(largura, altura) { contador.tela = [largura, altura]; }
  }
  const THREE = {
    Scene: Objeto, PerspectiveCamera: Objeto, Group: Objeto, DirectionalLight: Objeto,
    HemisphereLight: Objeto, MeshStandardMaterial: Objeto, Mesh: Objeto,
    TorusGeometry: Objeto, WebGLRenderer: Renderer
  };
  const gsap = {
    to(_, config) {
      assert.equal(config.paused, true);
      assert.ok(config.duration < 5);
      contador.animacao = config;
      return {
        play() { contador.animacoes++; },
        pause() { contador.pausas++; },
        kill() { contador.animacao = null; }
      };
    }
  };
  return {
    palco, contador, bibliotecas: { THREE, gsap },
    exibir: (sim = true) => observadores.area([{ isIntersecting: sim }]),
    reduzir: valor => { preferencia.matches = valor; preferencia.dispatchEvent(new Event('change')); },
    ocultar: valor => { doc.hidden = valor; doc.dispatchEvent(new Event('visibilitychange')); },
    largura: valor => { palco.clientWidth = valor; observadores.tamanho(); }
  };
}

test('desenha sob demanda, limita pixels, pausa fora da tela e limpa recursos uma vez', () => {
  const a = montarAmbiente();
  const c = a.contador;
  const controle = montarCinema(a.palco, a.bibliotecas);
  assert.equal(controle.estado, 'aguardando');
  assert.equal(c.contextos, 0);
  a.exibir();
  assert.equal(controle.estado, 'animando');
  assert.ok(a.palco.ativo);
  assert.equal(c.desenhos, 1);
  assert.equal(c.escala, 2);
  c.animacao.onUpdate();
  a.exibir(false);
  assert.equal(controle.estado, 'pausado');
  c.animacao.onUpdate();
  assert.equal(c.desenhos, 2);
  a.exibir();
  a.ocultar(true);
  assert.equal(c.pausas, 2);
  a.ocultar(false);
  assert.equal(c.animacoes, 3);
  c.animacao.onComplete();
  a.largura(3000);
  assert.equal(controle.estado, 'concluido');
  assert.deepEqual(c.tela, [3000, 420]);
  assert.ok(c.escala * 3000 <= 2048);
  assert.equal(c.animacoes, 3);
  controle.desmontar();
  controle.desmontar();
  assert.equal(c.liberados, 9);
  assert.equal(c.descartes, 1);
  assert.equal(c.observadores, 0);
  assert.equal(c.contextos, 0);
  assert.equal(c.animacao, null);
  assert.ok(!a.palco.ativo);
});

test('respeita mudança de preferência e ignora uma importação concluída após a desmontagem', async () => {
  const a = montarAmbiente({ reduzido: true });
  let carregamentos = 0;
  const controle = montarCinema(a.palco, { carregar: async () => { carregamentos++; return a.bibliotecas; } });
  a.exibir();
  assert.equal(controle.estado, 'reduzido');
  assert.equal(carregamentos, 0);
  a.reduzir(false);
  await Promise.resolve();
  assert.equal(controle.estado, 'animando');
  a.reduzir(true);
  assert.equal(a.contador.contextos, 0);
  assert.equal(a.contador.descartes, 1);
  a.reduzir(false);
  assert.equal(controle.estado, 'carregando');
  controle.desmontar();
  await Promise.resolve();
  assert.equal(controle.estado, 'desmontado');
  assert.equal(a.contador.contextos, 0);
  assert.equal(a.contador.desenhos, 1);
});

test('WebGL 2 ausente, perda de contexto ou módulo indisponível preservam a alternativa', async () => {
  const a = montarAmbiente({ webgl: false });
  let consultas = 0;
  const primeiro = montarCinema(a.palco, { carregar: () => { consultas++; } });
  a.exibir();
  assert.equal(primeiro.estado, 'alternativo');
  assert.equal(consultas, 0);
  assert.ok(!a.palco.ativo);
  primeiro.desmontar();

  const b = montarAmbiente();
  const segundo = montarCinema(b.palco, b.bibliotecas);
  b.exibir();
  b.palco.canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(segundo.estado, 'alternativo');
  assert.equal(b.contador.descartes, 1);
  assert.ok(!b.palco.ativo);

  let mensagem;
  const terceiro = montarCinema(b.palco, {
    carregar: async () => { throw new Error('Pacote ausente'); },
    aoFalhar: erro => { mensagem = erro.message; }
  });
  b.exibir();
  await Promise.resolve();
  assert.equal(segundo.estado, 'desmontado');
  assert.equal(terceiro.estado, 'alternativo');
  assert.equal(mensagem, 'Pacote ausente');
  assert.equal(b.contador.contextos, 0);
  assert.ok(!b.palco.ativo);
  terceiro.desmontar();
});
