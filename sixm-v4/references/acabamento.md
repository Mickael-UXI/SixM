# Acabamento de interfaces em 16 passos

Preserve o que a página diz, o fluxo, a ideia visual e as integrações existentes. Comece pela ação mais importante. Faça uma cópia de referência fora do projeto ou use a revisão atual do Git. Não edite o original até mostrar o diagnóstico.

## Antes de editar

1. Abra as páginas afetadas e os estados de erro, vazio e sucesso. Leia também o CSS e os componentes responsáveis.
2. Execute `node scripts/revisar.mjs ../site` a partir da pasta da skill, em um site estático com index.html. Localize cada indício no código fonte. Se o CSS for gerado, encontre o arquivo autoral. Uma indicação de “projeto” não basta para atribuir uma linha.
3. Envie uma tabela curta com número da regra, caminho, linha da versão inicial, problema observado e efeito na tarefa. No caso de uma tag ausente, indique a linha do contêiner. Diferencie falta de teste de falha reproduzida.
4. Se a pessoa pediu correção, ajuste e confira um item por vez. Em auditoria sem edição, entregue apenas a análise.

## Os 16 critérios

| Nº | O que fazer | Como conferir |
| --- | --- | --- |
| 1 | Escolha uma única cor de marca por composição. Derive dela superfícies, tinta e cinzas com o mesmo matiz e croma baixo. | Compare os tokens e os estados dos controles. Preserve contraste e a informação de gráficos e fotos. |
| 2 | Em degradês contínuos, use `linear-gradient(115deg in oklch, …)` ou `radial-gradient(ellipse at top in oklch, …)`. | Confira a transição no tamanho real. Retire paradas duplicadas que criem linhas acidentais. |
| 3 | Reduza a luminosidade do fundo na sombra, mantendo seu matiz. Evite preto e cinza puros. | Compare com o fundo efetivo em cada tema. |
| 4 | Use `white-space:nowrap` nos botões. Se faltar espaço, encurte o verbo e o objeto, sem perder a ação. | Verifique o texto mais longo, carregamento e sucesso. Nada de reticências, corte ou redução automática de fonte. |
| 5 | Abaixo de 18 px, mantenha peso calculado de no mínimo 400. | Confira rótulos, notas, mensagens, rodapés e textos herdados após o carregamento das fontes. |
| 6 | Alinhe título, parágrafo, botão e imagem pela borda esquerda do mesmo bloco. | Meça a posição dos elementos, o recuo interno da arte e o espaço em branco do SVG. |
| 7 | Projete aspas de abertura para fora com `hanging-punctuation:first` ou recuo negativo apenas na primeira linha citada. | Teste a quebra e preserve espaço na margem. Na base SixM, aplique `data-aspas` a blockquote que começa com uma aspa visível. |
| 8 | Destaque palavras com `mark`, `padding-inline:.15em` e `box-decoration-break:clone`. | Confira o início e o fim de cada fragmento quando há quebra de linha. |
| 9 | Em códigos, cupons e identificadores de pedido, ative `font-variant-numeric:slashed-zero`. | Use `code`, `data-cupom`, `data-codigo` ou `data-pedido`. Confira “O0” com a fonte real, pois o recurso depende dos glifos. |
| 10 | Apresente o prazo confirmado por extenso com dia, mês, ano, hora e fuso relevante. | Use `time` com `datetime` e texto visível como “Até 7 de maio de 2027, às 18h, horário de Brasília”. Não invente a data nem dependa de vermelho. |
| 11 | Anime o contêiner das camadas sobrepostas, com a mesma duração, curva e início na entrada e na saída. | Em `data-camadas`, alterne `inert` no grupo, movendo o foco antes de fechar. Teste interrupção e reabertura. |
| 12 | Anime `transform` e `opacity`. Respeite `prefers-reduced-motion` também no JavaScript. | Meça a animação ativa em primeiro plano. Exija pelo menos 24 quadros/s e investigue pausas. Registre duração, amostras e ambiente. Sem medição, não afirme desempenho. |
| 13 | Ajuste grades, imagens, controles e textos longos em 360 px e 390 px. | Examine cada seção, inclusive após interação. Nunca esconda o problema com overflow global. Repita em 1440 px. |
| 14 | Substitua `100vh` por `100svh` quando a altura deve ser estável e `100dvh` quando precisa acompanhar a área visível. | Verifique a barra do navegador, teclado virtual e rotação no dispositivo quando disponível. |
| 15 | Mantenha `:focus-visible` nítido em todos os controles, inclusive links, campos e resumos expansíveis. | Percorra com Tab e Shift+Tab. Verifique contraste, ordem, contorno completo, tecla Enter e retorno de foco. |
| 16 | Inclua `og:title`, `og:description` e `og:image` com arquivo de 1200 × 630 px. | Abra a imagem e confira dimensões reais. Em produção, use URL HTTPS absoluta e confirme acesso público sem login. |

## Gerar e retestar

No briefing do Estúdio, `acaoCurta` permite definir um rótulo de até 18 caracteres. Quando o rótulo longo precisa ser encurtado, sua versão completa continua no nome acessível. `urlPublica` recebe a URL HTTPS da pasta publicada. Sem domínio, a capa de demonstração usa `capa.png` local. Substitua a ilustração da prévia ao trocar a marca. Em uma cópia do catálogo, atualize manualmente o endereço da imagem ao publicar.

```sh
node scripts/check.mjs ../site --out ../provas
node scripts/revisar.mjs ../site --antes ../versao-anterior
```

O relatório estático aponta indícios. Confirme com a página em execução. Verifique o fluxo com os dados do usuário sem divulgar dados pessoais. Entregue uma tabela de 16 linhas, em ordem, com arquivo, prova e um resultado por item. Use “já estava certo” para algo presente e verificado antes, “corrigido” para falha resolvida e retestada e “não se aplica” apenas quando o elemento não existe. Se alguma etapa não pôde ser comprovada, identifique o bloqueio em vez de aprovar por suposição.
