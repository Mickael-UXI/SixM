/** Escultura decorativa de sete aros. Não importa bibliotecas nem inicia conexões. */
const montagens = new WeakMap();

export function montarCinema(palco, { gsap, THREE, carregar, aoFalhar } = {}) {
  const documento = palco?.ownerDocument;
  const janela = documento?.defaultView;
  if (!janela) throw new TypeError('Informe um elemento do documento no navegador.');
  montagens.get(palco)?.desmontar();
  const reduzir = janela.matchMedia?.('(prefers-reduced-motion: reduce)');
  const area = janela.IntersectionObserver && new janela.IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    atualizar();
  });
  const tamanho = janela.ResizeObserver && new janela.ResizeObserver(atualizar);
  let visivel = !area;
  let estado = 'aguardando';
  let geracao = 0;
  let quadro;
  const controle = {
    get estado() { return estado; },
    desmontar() {
      if (estado === 'desmontado') return;
      estado = 'desmontado';
      area?.disconnect();
      tamanho?.disconnect();
      if (!tamanho) janela.removeEventListener('resize', atualizar);
      reduzir?.removeEventListener('change', atualizar);
      documento.removeEventListener('visibilitychange', atualizar);
      liberar();
      montagens.delete(palco);
    }
  };

  function liberar() {
    geracao++;
    const anterior = quadro;
    quadro = undefined;
    palco.removeAttribute('data-cinema-ativo');
    if (!anterior) return;
    anterior.canvas.removeEventListener('webglcontextlost', contextoPerdido);
    anterior.animacao?.kill();
    anterior.canvas.remove();
    anterior.recursos.forEach(recurso => recurso.dispose());
    anterior.renderer?.dispose();
    if (anterior.gl && !anterior.gl.isContextLost()) {
      anterior.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }
  function falhar(erro) {
    if (estado === 'desmontado' || estado === 'alternativo') return;
    estado = 'alternativo';
    liberar();
    aoFalhar?.(erro);
  }
  function contextoPerdido() { falhar(new Error('Contexto WebGL perdido.')); }
  function desenhar(q) {
    if (q !== quadro || !visivel || documento.hidden || reduzir?.matches) return;
    try {
      q.renderer.render(q.cena, q.camera);
      if (q === quadro) palco.setAttribute('data-cinema-ativo', '');
    } catch (erro) { falhar(erro); }
  }
  function construir(q, motor, tres) {
    if (!motor?.to || !tres?.WebGLRenderer) throw new Error('GSAP ou Three.js indisponível.');
    const guardar = recurso => { q.recursos.push(recurso); return recurso; };
    q.renderer = new tres.WebGLRenderer({ canvas: q.canvas, context: q.gl, alpha: true, antialias: true });
    q.cena = new tres.Scene();
    q.camera = new tres.PerspectiveCamera(36, 1, 0.1, 100);
    const grupo = new tres.Group();
    grupo.rotation.set(-0.3, -1.08, -0.5);
    const luz = new tres.DirectionalLight(0xffe6ce, 3.2);
    luz.position.set(3, 5, 6);
    const recorte = new tres.DirectionalLight(0x89dcff, 2.4);
    recorte.position.set(-5, 2, -3);
    q.cena.add(grupo, luz, recorte, new tres.HemisphereLight(0xe3f7ff, 0x56434a, 1.8));

    const metal = guardar(new tres.MeshStandardMaterial({ color: 0x259caa, metalness: 0.46, roughness: 0.32 }));
    const cobre = guardar(new tres.MeshStandardMaterial({ color: 0xff9563, metalness: 0.35, roughness: 0.35 }));
    for (let i = 0; i < 7; i++) {
      const anel = guardar(new tres.TorusGeometry(0.35 + i * 0.17, 0.051, 12, 72));
      const aro = new tres.Mesh(anel, i === 2 || i === 6 ? cobre : metal);
      aro.rotation.set(i * 0.11, i * -0.18, 0);
      grupo.add(aro);
    }
    q.animacao = motor.to(grupo.rotation, {
      x: 0.52, y: 0.64, z: 0.16, duration: 1.65, ease: 'power3.out', paused: true,
      onUpdate: () => desenhar(q),
      onComplete: () => {
        if (q !== quadro) return;
        q.pronto = true;
        estado = 'concluido';
      }
    });
    palco.append(q.canvas);
  }

  async function preparar() {
    estado = 'carregando';
    const versao = ++geracao;
    try {
      const canvas = documento.createElement('canvas');
      const q = quadro = { canvas, recursos: [] };
      canvas.setAttribute('aria-hidden', 'true');
      canvas.setAttribute('data-cinema-canvas', '');
      canvas.addEventListener('webglcontextlost', contextoPerdido);
      q.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
      if (!q.gl) throw new Error('WebGL 2 indisponível.');
      const modulos = carregar ? await carregar() : { gsap, THREE };
      if (versao !== geracao) return;
      construir(q, modulos.gsap, modulos.THREE);
      estado = 'aguardando';
      atualizar();
    } catch (erro) {
      if (versao === geracao) falhar(erro);
    }
  }
  function atualizar() {
    if (estado === 'desmontado' || estado === 'alternativo') return;
    if (reduzir?.matches) {
      estado = 'reduzido';
      liberar();
      return;
    }
    const largura = palco.clientWidth;
    const altura = palco.clientHeight;
    if (!visivel || documento.hidden || !largura || !altura) {
      if (quadro?.animacao) {
        quadro.animacao.pause();
        estado = 'pausado';
      }
      return;
    }
    if (!quadro) { void preparar(); return; }
    if (!quadro.animacao) return;
    try {
      const q = quadro;
      const escala = Math.min(janela.devicePixelRatio || 1, 2, 2048 / Math.max(largura, altura));
      if (q.largura !== largura || q.altura !== altura || q.escala !== escala) {
        Object.assign(q, { largura, altura, escala });
        q.renderer.setPixelRatio(escala);
        q.renderer.setSize(largura, altura, false);
        q.camera.aspect = largura / altura;
        q.camera.position.z = 5.65 / Math.min(1, q.camera.aspect);
        q.camera.far = q.camera.position.z + 10;
        q.camera.updateProjectionMatrix();
        desenhar(q);
        if (q !== quadro) return;
      }
      estado = q.pronto ? 'concluido' : 'animando';
      if (!q.pronto) q.animacao.play();
    } catch (erro) { falhar(erro); }
  }

  montagens.set(palco, controle);
  reduzir?.addEventListener('change', atualizar);
  documento.addEventListener('visibilitychange', atualizar);
  area?.observe(palco);
  if (tamanho) tamanho.observe(palco);
  else janela.addEventListener('resize', atualizar);
  atualizar();
  return controle;
}
