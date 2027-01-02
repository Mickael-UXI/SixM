# Revisão dos 16 critérios

[Prompt com nove fontes](../sixm-v4/references/repertorio.md) · [Guia da skill](../sixm-v4/references/acabamento.md) · [Execução no GitHub](https://github.com/Mickael-UXI/SixM/actions/runs/53255510112) · [Medições por página](acabamento.json)

O [diagnóstico inicial](https://github.com/Mickael-UXI/SixM/tree/4c6f69ee41a55e10e5be62dfcd996af22c5b00cb/sixm-v4) avaliou o gerador e as demonstrações da V4.1. As linhas da primeira coluna de evidência referem-se a essa versão. Os nomes de arquivo abaixo partem de `sixm-v4`. A revisão preservou os textos de exemplo. A paleta, as sombras e a composição mudaram no Estúdio. O catálogo mantém as identidades dos 30 modelos.

## Resultado do Estúdio e das três assinaturas

| Nº | Resultado | Referência inicial e conferência |
| --- | --- | --- |
| 1 | Corrigido | `assets/estudio/assinaturas.css` 3–9 e 22. JMApp passa a usar violeta, Drav usa tons de âmbar e Null Store mantém a vitrine violeta. O gerador deriva neutros da cor principal. |
| 2 | Corrigido | `assinaturas.css` 8–9, 17–18 e 27. Degradês em OKLCH. O pontilhado da vitrine é intencional. |
| 3 | Corrigido | `assinaturas.css` 35. A sombra acompanha o fundo e tem luminosidade menor. |
| 4 | Corrigido | `assets/estudio/sistema.css` 25 e `scripts/original.mjs` 49, 67. O botão fica em uma linha. Rótulos extensos aceitam `acaoCurta` e mantêm a ação completa no nome acessível. |
| 5 | Já estava certo | `sistema.css` 8. O texto base usava peso 400. O teste lê peso e tamanho calculados dos textos visíveis. |
| 6 | Corrigido | `sistema.css` 41, 48–59 e `assinaturas.css` 74. Alinhamento da abertura verificado pela posição dos blocos. |
| 7 | Não se aplica | Sem citação no exemplo. O CSS agora oferece aspas suspensas e recuo alternativo em `blockquote[data-aspas]`. |
| 8 | Não se aplica | Sem `mark` na abertura de exemplo. A base oferece margem visual de 0,15 em e repetição da decoração. O destaque animado do modelo Noite também foi ajustado. |
| 9 | Não se aplica | Os exemplos não exibem cupons ou números de pedido. O estilo de identificadores agora pede zero cortado, sujeito ao suporte da fonte. |
| 10 | Não se aplica | Não há prazo confirmado no conteúdo de exemplo. A orientação exige texto visível, data, hora e fuso quando pertinente. |
| 11 | Corrigido | `sistema.css` 25–28. Uma transição no grupo sincroniza transform e opacity em 180 ms. Teste de duas entradas e duas saídas por largura. |
| 12 | Corrigido | `sistema.css` 61 já reduzia o movimento do botão. A nova transição respeita a preferência e ganhou medição de cadência. |
| 13 | Corrigido | `tools/assinaturas.mjs` 14 e 39–40 na raiz. Teste em 360 px e conferência individual das seções. Veja os dois casos do catálogo abaixo. |
| 14 | Corrigido | `assinaturas.css` 48. A altura mínima usa `100svh`. Prancheta e Palco também passaram a usar unidades estáveis. |
| 15 | Já estava certo | `sistema.css` 12 e 27. O teste confirma `:focus-visible` e contorno de pelo menos 2 px em cada parada percorrida por Tab. |
| 16 | Corrigido | `scripts/original.mjs` 72–74 e `assets/estudio/assinaturas.html` 6–9. As imagens locais foram decodificadas em 1200 × 630. A URL pública depende do endereço de publicação. |

## O que o navegador abriu

O Chromium percorreu as 12 direções com o briefing de exemplo, as três assinaturas e os 30 modelos nas três larguras. As 135 combinações renderizaram 932 seções ou contêineres medidos. Todas tiveram conferência de largura, metadados e tamanho da imagem. O Estúdio e as três assinaturas tiveram verificação adicional de estilos e 297 paradas de teclado, contando repetições entre páginas e larguras. Os 30 modelos têm [roteiros de interação separados](validacao.md).

| Largura | Cadência de callbacks durante a animação | Maior intervalo observado | Preferência por movimento reduzido |
| --- | ---: | ---: | --- |
| 360 px | 60,0 fps | 16,8 ms | Sem animação |
| 390 px | 60,0 fps | 16,8 ms | Sem animação |
| 1440 px | 60,0 fps | 16,8 ms | Sem animação |

A medição usa `requestAnimationFrame` durante transições de um grupo de elementos na página editorial. O teste injeta o atributo de grupo em uma cópia no navegador. Os valores descrevem a cadência do navegador automatizado. Não comprovam desempenho físico da GPU nem todos os efeitos de todos os sites.

### Dois casos que a largura total ocultava

- Em [Noite](../sixm-v4/assets/modelos/noite/style.css), o brilho de 130 vw excedia a primeira seção. Após o primeiro ajuste ainda havia excesso. A cena 3D passou a limitar o tamanho das placas pela largura disponível, e os efeitos da palavra destacada ficam contidos nela.
- Em [Botica](../sixm-v4/assets/modelos/botica/index.html), a vitrine tem rolagem própria. O teste preserva o carrossel, exige uma região nomeada e focável e verifica se o último produto fica visível sem deslocar a página.

A tolerância da medição é de 1 px. Os três cartões de Noite registraram esse valor nas três larguras. O efeito de borda usa pseudoelementos com `inset: -1px` no [CSS de Noite](../sixm-v4/assets/modelos/noite/style.css#L809). Nenhuma largura apresentou falha de rolagem da página inteira.

## Capturas do mesmo exemplo

[360 × 800](editorial-360.png) · [390 × 844](editorial-390.png) · [1440 × 900](editorial-1440.png)

As imagens mostram a página inteira a partir de cada janela emulada. Para reproduzir, veja o [guia de testes](testes.md).
