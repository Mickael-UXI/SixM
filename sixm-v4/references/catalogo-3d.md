# Catálogo 3D · direção de design

Use ao receber o endereço do catálogo de nextz0123, o nome Kim Library ou um pedido de acervo 3D com essa estética. Para outros tipos de site, siga a identidade solicitada. A [demonstração Vértice](../assets/estudio/vertice.html) é uma interpretação independente. Abra o HTML localmente e experimente buscar por `003`, selecionar uma peça, girá-la e salvar uma favorita.

## Prompt para copiar

```text
Use a SixM para criar ou adaptar [projeto] para [público]. O visitante deve conseguir [tarefa principal] e confirmar [resultado]. Preserve a marca, o conteúdo, os dados, as rotas e a tecnologia que já funcionam. Quando esses campos estiverem vazios, procure as respostas no projeto.

REFERÊNCIA PRINCIPAL
Use https://nextz0123.github.io/catalogo-3d/ como direção para a primeira tela, a navegação e a experiência de explorar objetos. Observe a página inicial e uma coleção. Compare desktop e celular. Se a página não abrir, use a descrição e o exemplo Vértice da SixM e informe essa limitação.

DIREÇÃO VISUAL
Crie uma superfície contínua em grafite azulado. Escolha um único azul glacial para derivar tons neutros, realces e sombras. Use texto quase branco e uma fonte sem serifa de proporções próximas a Manrope. Reserve a monoespaçada para IDs e indicadores técnicos. Use vidro só onde a transparência ajuda a perceber profundidade. Evite uma caixa ao redor da primeira tela, brilhos em todos os componentes e cartões repetidos para qualquer informação.

Na tela larga, organize uma barra compacta com a identidade à esquerda, navegação curta no meio e uma ação útil à direita. Abaixo, use duas colunas equilibradas. Na esquerda, alinhe uma categoria curta, um título marcante, uma frase específica, busca e ação principal. Na direita, apresente um objeto autoral ou autorizado em tamanho generoso, com luz fria, reflexos, duas órbitas finas e legenda. Permita alternar entre a peça de destaque e outra peça sem trocar a página.

Em 360 e 390 px, mantenha título e busca antes do objeto. Dê espaço ao toque e à rolagem vertical. Ajuste a grade de quatro para duas e depois uma coluna quando o conteúdo pedir. Mostre o nome da coleção, a quantidade real de itens, uma prévia e o caminho para abrir. Elimine qualquer controle sem função.

COMPORTAMENTO
Busque por nome, categoria ou ID, sem exigir acentos. Atualize os resultados, ofereça limpar busca e trate o estado vazio. Preserve filtros, posição e foco ao voltar. O detalhe deve identificar a peça selecionada. Se houver modelo 3D, permita girar com arrasto horizontal, botões e teclado. Disponibilize pausa, retorno à posição inicial e alternativa estática. Se só existirem fotos, apresente-as como fotos. Nunca finja ter um modelo, download ou integração.

Carregue só a peça ativa em alta resolução. Use prévias leves nas coleções. Pause o desenho fora da tela e com a aba oculta. Respeite movimento reduzido e economia de dados. Trate falha de arquivo, contexto gráfico indisponível e erro ao trocar a peça. Mantenha busca e navegação utilizáveis.

REFERÊNCIAS DE APOIO
Escolha apenas as fontes úteis para o problema. Procure decisões de identidade em https://www.inspora.design/ e https://horizonx.so/, composição em https://land-book.com/, componentes em https://www.affectui.com/ e https://www.boardui.com/, gestos em https://bencho.dev/, transições em https://60fps.design/, comparação de planos em https://saaspo.com/ quando houver preços e fechamento da página em https://www.footer.design/. O catálogo principal define a hierarquia. Não junte nove estilos na mesma tela.

Abra exemplos públicos, anote a URL efetivamente consultada, a decisão observada e como ela foi adaptada. Preserve a autoria da nova interface. Use recursos próprios ou com licença compatível. Não reproduza logotipos, textos comerciais, personagens, arquivos 3D ou código do site de referência.

ENTREGA
Em site existente, antes de editar, mostre o diagnóstico por arquivo e linha. Aplique os 16 critérios de acabamento da SixM. Teste busca exata, busca sem resultado, troca e rotação da peça, teclado, retorno e redução de movimento em 360 × 800, 390 × 844 e 1440 × 900. Confira contagem, legibilidade, capa de 1200 × 630 e largura de cada seção. Meça a cadência de animações em execução, buscando no mínimo 24 quadros por segundo. Corrija e repita. Entregue os arquivos, capturas, decisões de design e limitações verificadas. Se o pedido for só um prompt, devolva o prompt adaptado.
```

## Como escolher a implementação

| Material disponível | Caminho |
| --- | --- |
| Geometria autoral simples | Veja Vértice. A demonstração calcula curvas no espaço, projeta os pontos em Canvas 2D e oferece uma vista estática em SVG. Não importa GLB. |
| Modelos próprios GLB ou glTF | Use o renderizador do projeto. Consulte [3D](3d.md) e [cena opcional](cinema.md) para pensar em câmera, movimento e recuperação. A cena de exemplo não é um carregador de modelos. |
| Fotos ou renders | Use galeria e troca de ângulos reais. Mantenha as legendas e os estados de busca. |
| Nenhum recurso confirmado | Comece com a geometria de demonstração e mantenha os exemplos identificados até a troca por dados reais. |

## Fonte e limites

A análise da [página de referência](https://nextz0123.github.io/catalogo-3d/) foi feita a partir do código público da [abertura e das coleções](https://github.com/nextz0123/catalogo-3d/blob/HEAD/liquid.js), da [composição responsiva](https://github.com/nextz0123/catalogo-3d/blob/HEAD/liquid.css) e do [sistema visual](https://github.com/nextz0123/catalogo-3d/blob/HEAD/prism/system.css). O texto acima especifica uma adaptação. A busca, os itens e os controles de Vértice são locais, sem login e sem serviços externos.

Consulte também o [repertório de nove fontes](repertorio.md) e os [16 critérios de acabamento](acabamento.md).
