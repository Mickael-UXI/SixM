import { montarCinema } from './cinema.mjs';
import * as THREE from './three.module.js';

const porId = id => document.getElementById(id);
const palco = porId('palco');
const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
let controle, relato, timer;
const arredondar = n => Math.round(n * 10) / 10;
const visivel = () => getComputedStyle(palco.querySelector('svg')).visibility === 'visible';
const viewport = () => ({ largura: innerWidth, altura: innerHeight, densidade: devicePixelRatio });

function detalhes(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const nome = gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  const software = /swiftshader|llvmpipe|softpipe|software|basic render driver|lavapipe|swrast|warp\b/i.test(nome);
  return {
    nome, classe: software ? 'software identificado' : 'aceleração não confirmada',
    versao: gl.getParameter(gl.VERSION), perdaDisponivel: !!gl.getExtension('WEBGL_lose_context'),
    gpuFisicaConfirmada: false
  };
}

function registrar(estado) {
  if (relato.estado !== estado) {
    relato.estado = estado;
    relato.transicoes.push({ estado, data: new Date().toISOString() });
  }
  relato.telaFinal = viewport();
  relato.movimentoReduzidoFinal = reduzir.matches;
  relato.arteEstaticaVisivel = visivel();
  relato.canvasAtivo = !!palco.querySelector('canvas') && palco.hasAttribute('data-cinema-ativo');
  const { amostras, webgl } = relato;
  const n = amostras.length;
  const duracao = n > 1 ? amostras.at(-1) - amostras[0] : 0;
  relato.fpsDesenho = duracao > 0 ? arredondar(1000 * (n - 1) / duracao) : null;
  porId('quadros').textContent = String(n);
  porId('taxa').textContent = relato.fpsDesenho?.toLocaleString('pt-BR') ?? '—';
  porId('renderizador').textContent = webgl?.nome ?? '—';
  porId('classe').textContent = webgl?.classe ?? 'Sem medição de WebGL';
  const textos = {
    concluido: 'Cena concluída. Confira os aros e baixe o relatório.',
    alternativo: relato.erro + ' Arte estática disponível.',
    reduzido: 'Movimento reduzido. A arte estática foi preservada.',
    pausado: 'Cena pausada. Volte à figura para continuar.',
    carregando: 'Carregando os recursos locais…',
    aguardando: 'Aguardando a entrada da figura na tela…',
    animando: 'Desenhando os aros…'
  };
  if (porId('estado').textContent !== textos[estado]) porId('estado').textContent = textos[estado];
  porId('estado').dataset.estado = estado;
  porId('perder').disabled = estado !== 'concluido' || !webgl?.perdaDisponivel || relato.perdaSolicitada;
  porId('salvar').disabled = !['concluido','alternativo','reduzido'].includes(estado) || (relato.perdaSolicitada && !relato.perdaObservada);
}

function iniciar(evento) {
  const ambiente = porId('ambiente').value;
  const modelo = porId('modelo').value.trim();
  if (ambiente === 'fisico' && !modelo) {
    porId('estado').textContent = 'Para um aparelho físico, informe o modelo e o sistema.';
    porId('modelo').focus();
    return;
  }
  clearInterval(timer);
  controle?.desmontar();
  const dados = relato = {
    protocolo: 'SixM V4 / Sete aros / 1', data: new Date().toISOString(), ambienteDeclarado: ambiente,
    modeloDeclarado: modelo, navegador: navigator.userAgent, automacaoInformadaPeloNavegador: navigator.webdriver,
    telaInicial: viewport(), entrada: evento.pointerType || 'teclado ou outra entrada',
    movimentoReduzidoInicial: reduzir.matches, three: THREE.REVISION, gsap: window.gsap?.version ?? null,
    amostras: [], transicoes: [], webgl: null, pixelsComArte: null, perdaSolicitada: false, perdaObservada: false,
    limite: 'Amostras em ms após o início. FPS de chamadas de desenho, sujeito a pausas e custo da instrumentação. Ambiente autodeclarado. Sem comprovação física.'
  };
  palco.scrollIntoView({ block: 'center', behavior: 'instant' });
  const inicio = performance.now();
  class Medidor extends THREE.WebGLRenderer {
    constructor(opcoes) {
      super(opcoes);
      const gl = opcoes.context;
      dados.webgl = detalhes(gl);
      opcoes.canvas.addEventListener('webglcontextlost', () => { dados.perdaObservada = true; }, { once: true });
      // O WebGLRenderer instala render na instância. Medimos a chamada real antes de devolver o controle.
      const renderizar = this.render.bind(this);
      this.render = (...args) => {
        renderizar(...args);
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        dados.amostras.push(arredondar(performance.now() - inicio));
        dados.buffer = { largura: w, altura: h };
        dados.chamadasDeMalha = this.info.render.calls;
        if (dados.pixelsComArte !== null) return;
        // A transparência do fundo permite verificar se houve desenho além da limpeza do quadro.
        const pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let ocupados = 0;
        for (let i=3; i<pixels.length; i+=4) if (pixels[i]) ocupados++;
        dados.pixelsComArte = ocupados;
        dados.erroPrimeiroQuadro = gl.getError();
      };
    }
  }
  controle = montarCinema(palco, {
    THREE: { ...THREE, WebGLRenderer: Medidor }, gsap: window.gsap,
    aoFalhar: erro => { dados.erro = erro.message; }
  });
  registrar(controle.estado);
  timer = setInterval(() => registrar(controle.estado), 125);
}

porId('iniciar').addEventListener('click', iniciar);
porId('iniciar').disabled = false;
porId('perder').addEventListener('click', () => {
  const ext = palco.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context');
  if (!ext) return;
  relato.perdaSolicitada = true;
  porId('perder').disabled = porId('salvar').disabled = true;
  ext.loseContext();
});
porId('salvar').addEventListener('click', () => {
  registrar(controle.estado);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(relato,null,2)+'\n'], {type:'application/json'}));
  link.download = 'sixm-webgl-'+Date.now()+'.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
});
