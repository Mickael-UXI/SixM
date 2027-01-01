/* Guarda o lugar das peças interativas enquanto a página chega: nada pula quando o script inicia. */
((root) => {
  const done = () => root.classList.remove('montando');
  root.classList.add('montando');
  // Runs after the page script even when it fails, so the static version is never held back.
  document.addEventListener('DOMContentLoaded', done, { once: true });
  setTimeout(done, 3000);
})(document.documentElement);
