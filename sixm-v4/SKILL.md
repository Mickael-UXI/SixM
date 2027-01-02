---
name: sixm-v4
description: >-
  Crie, melhore e audite sites responsivos com a SixM V4. Aplique a revisão de 16 detalhes para remover a aparência genérica de IA. Use em landing pages,
  portfólios, vitrines, cardápios, agendamento, painéis, simulações de automação,
  eventos, imóveis, viagens, cursos, revistas, orçamentos e mapas de assentos.
  Inclui 30 modelos locais em HTML, CSS e JavaScript, o visual OxCloud, design abstrato Matéria, animação,
  3D, catálogo 3D inspirado na Kim Library, criação autoral, análise de referências, auditoria de interface, estilos JMApp, Null Store e Drav, API com SQLite e testes para computador e celular. Use também para ajustar um componente
  em React ou Next, corrigir um fluxo ou investigar uma falha visual com DeepWork.
  Preserve o escopo em sites existentes e em pedidos de análise sem edição.
  Não use para texto isolado, imagem avulsa ou manutenção exclusiva de servidor.
---

# SixM V4.2 · Ultimate Studio

30 modelos em HTML, CSS e JavaScript puros, com 99 paletas de interface e o visual fixo de `palco`. Cada pasta funciona sozinha: abre com dois cliques, sem instalar nada e sem internet.

## 1. Entender o pedido

| O pedido é | O que fazer |
|---|---|
| criar um site | seção 3 |
| redesenhar ou melhorar um site que existe | seção 4 |
| levar um efeito ou componente a um site | seção 4 e `references/componentes.md` |
| analisar, auditar, dar opinião | ler, medir e relatar. **Não altere arquivos** |
| um protótipo ou demonstração | seção 3, mantendo `data-demo` e dizendo o que é exemplo |

Faça o que foi pedido e só isso. Trocar uma cor não autoriza mexer em preço, texto ou menu.

Descubra quem visita, o que essa pessoa quer resolver, do que precisa para decidir, para onde a ação leva e o que a marca já tem. Procure primeiro no pedido e nos arquivos. Pergunte só o que muda o resultado; no resto, escolha algo fácil de desfazer e diga o que assumiu. Telefone, endereço, preço, horário e destinatário nunca se adivinham.

## Revisão de acabamento

Ao construir ou revisar interfaces, aplique [os 16 critérios](references/acabamento.md). Em site existente, **antes da primeira edição**, mostre os problemas confirmados em uma mensagem com regra, arquivo, linha original e efeito. Separe hipóteses e lacunas de teste. Se o pedido for só análise, pare no diagnóstico. Se incluir correção, preserve conteúdo e conceito, resolva uma causa por vez e teste novamente.

## 2. Decidir a direção

Quando o pedido citar Pinterest, design abstrato, produto em destaque, retrato editorial ou planos de vidro, leia [Matéria](references/materia.md). Use a [galeria](assets/galeria.html) para escolher a composição. Combine a aparência com o fluxo funcional adequado e mantenha as quatro demonstrações separadas dos 30 modelos exportáveis.

Para acervos 3D ou pedidos que mencionem Kim Library, nextz0123 ou o endereço do catálogo, leia [Catálogo 3D e prompt](references/catalogo-3d.md) e use [Vértice](assets/estudio/vertice.html) como exemplo. Priorize a referência que a pessoa indicar. Se pedir um prompt, adapte o bloco pronto sem exigir que ela repita o briefing. Preserve as demais direções nos outros projetos.

Quando a pessoa pedir design, inspiração, redesign ou uma aparência menos genérica, consulte o [repertório de nove fontes e o prompt pronto](references/repertorio.md). Escolha exemplos pela tarefa e use somente referências relevantes. Para pedidos de prompt, entregue o bloco adaptado ao projeto. Para implementação, transforme os princípios em decisões próprias e mostre quais fontes consultou. Não alegue ter visitado uma página indisponível.

Para criar ou revisar uma interface, leia [Direção e revisão](references/direcao.md). Comece pela evidência fornecida e pela ação que precisa funcionar. Use `scripts/revisar.mjs` para obter achados com prioridade e comparar versões de HTML. Em tarefas de análise sem edição, não grave relatórios sem autorização. Ao comparar taxas de dois períodos, use `scripts/taxas.mjs` para separar volume, proporção e pontos percentuais.

Quando a pessoa pedir o visual dos projetos JMApp, Null Store ou Drav, use [Assinaturas](references/assinaturas.md) e a prévia em `assets/estudio/assinaturas.html`. O quarto argumento de `scripts/original.mjs` seleciona a assinatura. A direção define a estrutura e a assinatura altera a aparência. Mantenha os temas opcionais em projetos novos e preserve a identidade em alterações delimitadas.


Quando houver pedido autoral, parta do conteúdo e de um esboço próprio. Comece por [Estúdio](references/estudio.md). Use as doze direções como vocabulário de projeto e componha uma estrutura adequada à decisão do visitante. Com referências, separe observação visual de inferência. Com projeto existente, preserve escolhas e contratos fora do pedido.

Para montar um sistema com contas, dados persistentes ou cliente React e Next.js, veja [Cais](references/aplicacao.md). Para componentes, animação opcional, variantes, análise automática, comparação visual ou documentação do projeto, siga o [Estúdio](references/estudio.md). Na entrega peça uma revisão independente quando autorizada e disponível. Caso contrário faça uma segunda passagem crítica, identificada como própria. Reproduza os achados antes de alterar o código.

Escolha pelo que a visita precisa **fazer**, não pelo efeito.

| Modelo | Para | A visita faz | A imagem que fica |
|---|---|---|---|
| `noite` | serviço digital, agência, algo que precisa impressionar | pede orçamento | céu noturno e camadas em 3D |
| `prancheta` | arquitetura, obra, escritório com projetos | vê os projetos e chama | volumes em isometria |
| `palco` | um produto em destaque, lançamento | entende e faz o pedido | produto que se abre em peças |
| `botica` | loja de poucos produtos | junta na sacola e pede | bancada de frascos |
| `grito` | lanchonete, açaí, pizzaria, comida de rua | monta o pedido | copo que enche |
| `painel` | sistema, aplicativo, assinatura | testa e pede acesso | quadro de pedidos vivo |
| `cadeira` | barbearia, salão, clínica, hora marcada | solicita um horário | letreiro e agenda aberta |
| `fluxo` | automação, integração, ferramenta técnica | testa uma regra | diagrama que executa |
| `ensaio` | fotografia, design, ateliê, artista | vê as obras | capa assimétrica |
| `programa` | festival, congresso, agenda cultural | escolhe sessões | cartaz com datas gigantes |
| `morada` | imobiliárias e lançamentos | Compara dois imóveis | Fachadas ilustradas e comparação lado a lado |
| `rota` | turismo e trilhas | Monta um percurso | Mapa com pontos ligados à lista de trechos |
| `aula` | educação e treinamento | Resolve exercícios e revê respostas | Formas geométricas e caderno de exercícios |
| `caderno` | revistas e publicações | Pesquisa e lê artigos | Manchete editorial com gravuras |
| `oficio` | gráficas e serviços por unidade | Calcula e revisa um orçamento | Cartazes sobrepostos e ficha de orçamento |
| `sessao` | cinemas e teatros | Escolhe sessão e lugares | Pôster e mapa de assentos |
| `atelier` | marcenaria e móveis sob medida | Calcular a estante | Vista em perspectiva com veios de madeira e régua de largura |
| `vinco` | coleções de moda e catálogos de roupas | Montar uma combinação | Dupla de páginas com gravuras de roupas sobre fundos de cor |
| `radio` | rádios comunitárias, podcasts e grades culturais | Montar uma grade pessoal | Mostrador analógico, ondas e faixas com marcações de horário |
| `horta` | cestas de produtores, feiras e cooperativas | Somar a cesta | Ilustrações botânicas, etiquetas por unidade e lista de compras |
| `peca` | exposições, galerias de arte e museus | Planejar uma visita | Esculturas de cerâmica, legendas de acervo e percurso numerado |
| `foco` | estúdios de fotografia e direção de arte | Comparar a iluminação | Mesa de luz com duas iluminações da mesma natureza-morta |
| `trama` | coworkings, salas de reunião e espaços compartilhados | Encontrar uma sala | Planta de escritório com mobiliário desenhado e seletor por capacidade |
| `nuvem` | Times de infraestrutura e produtos em nuvem | Estimar o gasto mensal por servidor, armazenamento e tráfego | Console escuro com servidores em perspectiva e recibo de custos |
| `farol` | Suporte e operações de serviços digitais | Pesquisar e filtrar ocorrências por situação e ler atualizações | Boletim com farol vetorial, indicadores de serviço e histórico expansível |
| `cofre` | Estúdios e equipes de empréstimo de equipamentos | Registrar saídas e devoluções com limites e desfazer a última operação | Ficha de almoxarifado com etiquetas técnicas e extrato de movimentações |
| `trilho` | Viagens regionais e consulta de transporte ferroviário | Comparar viagens por horário, duração ou tarifa e inverter o trajeto | Cartaz ferroviário com paisagem vetorial e bilhetes de horários |
| `turno` | Coordenação de pequenas equipes e escalas de atendimento | Distribuir pessoas por turno, evitar conflitos e identificar vagas | Agenda semanal em papel com grade de turnos, carimbo e contagem de horas |
| `prisma` | Designers e pessoas que criam interfaces | Construir uma paleta, medir contraste entre fundo e texto e obter variáveis CSS | Bancada de cores com amostras tipográficas e razão de contraste |
| `circuito` | Lojas de informática e oficinas de montagem | Combinar peças, calcular o custo e conferir soquete e potência | Estação de montagem com gabinete vetorial e resumo de peças |

Antes de programar, escreva em poucas linhas: objetivo, modelo, composição do topo, letras, paleta, elemento memorável, o que muda no celular e como você vai provar que a ação principal funciona. Compare duas soluções pela clareza, adequação e custo; escolha uma e siga.

- Várias referências pedem catálogo (`botica`); um objeto só pede apresentação (`palco`); trabalhos lado a lado pedem `prancheta` ou `ensaio`; hora marcada pede a agenda logo no topo.
- O visual da OxCloud é o `noite`. **OxCloud para barbearia** é a atmosfera do `noite` com a agenda do `cadeira`, e a peça 3D vira algo do ofício (navalha, tesoura) ou sai. O passo a passo está em "Juntar dois modelos", em `references/modelos.md`.
- Efeitos podem se somar quando servem à mesma ideia, continuam legíveis, têm como parar e não pesam. Uma ideia visual dominante por tela.
- A pessoa quer escolher olhando? Mostre `assets/estilos.html` ou abra `assets/galeria.html`.
- Para imagens e conteúdo externos, preserve autoria e licenças. Mantenha áudio desligado até uma ação explícita. Inclua uma opção de pausa e respeite movimento reduzido.
- Sem fotos, use composição de letras, diagrama ou ilustração própria. Não simule foto de cliente, de equipe ou de obra.

Antes de decidir, identifique o que depende de prova. Uma troca visual delimitada pede edição e conferência local. Para informação comercial incerta, conflito, comparação, bug, alegação de desempenho ou pedido de investigação sobre o site, consulte [DeepWork](references/deepwork.md). Use a fonte adequada e teste a hipótese que mudaria a decisão. Leia inteiro o arquivo que decide a resposta antes de dizer o que ele traz ou não traz: uma busca por palavra só mostra as linhas que ela achou. Respeite as restrições de acesso e de edição: "pesquisa profunda" define o rigor, não dá acesso nem amplia o pedido. Volte à tarefa inicial com uma ação concreta, o suporte para ela e qualquer limitação que possa mudar o resultado. Não publique afirmações sem base.

## 3. Site novo

1. Execute `node <esta-skill>/scripts/criar.mjs <nome> <pasta-nova> [tema]` ou copie `assets/modelos/<nome>/` inteira para uma pasta nova. Mantenha licenças e recursos locais. Nada do site nem das conferências fica dentro da pasta desta skill: numa atualização, isso se perde.
2. Leia em `references/modelos.md` a parte "Em todos" e a seção do modelo. Troque textos, dados, cores e identidade. Se for redesenhar ou reescrever a parte interativa, mantenha o que a seção marca como **Não perca**.
3. Só nos modelos com WhatsApp, configure o contato com `node <esta-skill>/scripts/contato.mjs <pasta> <número com país>`. Sem número, use `nenhum`: os botões passam a copiar o texto do pedido e isso vira pendência.
4. Faça o site se distinguir pela composição, conteúdo, desenho e tipografia. Teste o nome real mais longo, um estado vazio, um erro e a recuperação. Em aplicações com dados persistentes, implemente e valide a integração solicitada no projeto. Apague as seções sem conteúdo real. Poucas seções cheias valem mais que muitas vazias.
5. Tire `data-demo` do `<body>` quando nada de exemplo sobrar.
6. Confira (seção 6).

Para um projeto de portfólio ou uma entrega comercial, registre o que torna o site reconhecível sem o logotipo. Adapte também a arte, o conteúdo, as proporções e a experiência mobile. Evite repetir uma grade de cartões onde uma lista, uma tabela ou uma única imagem responde melhor ao pedido. Faça a ação principal aparecer cedo e confirme o resultado de forma acessível.

## 4. Site que já existe

Leia antes de mexer: estrutura, textos, links, formulários, fontes, cores e o que o código já resolve. Preserve o que funciona, use as tecnologias e a marca do projeto e altere uma parte por vez, conferindo cada uma. Em React, Next e parecidos, siga `references/componentes.md`. Não troque o site por um modelo sem que isso tenha sido pedido.

## 5. Só o que é verdade

Ao receber um pedido de sistema completo, separe as funções do navegador das que precisam de autenticação, API e banco de dados. Inspecione as rotas reais. Trate permissões, validações no servidor, falhas e reenvios. Use dados de teste. Informe quais operações se mantêm após recarregar e quais dependem de serviço externo.

- Os modelos trazem negócios fictícios. Nome, preço, horário, ficha técnica, plano, endereço, obra e o número `5500000000000` de exemplo não vão para um site real.
- Não invente cliente, depoimento, selo, estoque, avaliação, número de usuários ou promessa. Faltou a informação? Tire o bloco e avise.
- "Garantido", "o mais rápido" ou um percentual sem fonte viram uma descrição do que o serviço faz; a prova que falta vai para o relatório.
- Mensagem não é reserva, pedido não é pagamento, demonstração não é sistema. Um link de WhatsApp só abre a conversa. Só diga que algo é salvo, pago ou confirmado se houver uma integração real e testada. Os textos dos modelos já fazem essa diferença: mantenha.
- Relatórios, notas de pesquisa e testes ficam fora da pasta do site.

## 6. Conferir

```bash
node <esta-skill>/scripts/check.mjs <pasta-do-site> --out <pasta-fora-do-site> --final
```

Para uma conferência sem navegador, passe `--so estatico`. Para um fluxo personalizado, use `--cenario caminho.json`. A conferência pede o Node 20 ou mais novo e, para a parte visual, o Playwright com o Chromium. O site não depende de nenhum dos dois.

No modo padrão, o verificador lê os arquivos, abre o site no computador e no celular, sem movimento e sem JavaScript, e percorre a ação principal dos modelos citados em `data-modelo`. Sem `--final`, aceita os dados de exemplo.

| Resultado | Quer dizer |
|---|---|
| revisão (saída 3 com `--final`) | resolva as pendências manuais antes da entrega |
| reprovado (saída 1) | defeito do site: corrija a causa e rode de novo |
| bloqueado (saída 2) | faltou ferramenta, em geral o Playwright: o site **não** foi conferido no navegador |
| pendente | precisa do seu olho; não conta como aprovado |

Depois abra as capturas e olhe: o topo, a tela mais cheia, o erro, o estado vazio. Percorra a ação principal você mesmo. Se mudou uma interação de propósito, ajuste ou apague `data-modelo`, e teste o que entrou no lugar. O que não foi testado, diga que não foi.

Revise as seções em 360 × 800, 390 × 844 e desktop. Verifique a ação principal, foco por teclado, movimento reduzido e a capa de compartilhamento. Informe se houve emulação. Ao pedir a revisão de 16 detalhes, devolva as 16 linhas numeradas com evidência, usando “já estava certo”, “corrigido” ou “não se aplica”. Declare qualquer bloqueio em separado e deixe a medição pendente em vez de inventar aprovação.

## 7. Entregar

Se o navegador estiver disponível, inspecione e mostre uma captura do celular e uma do computador. Se estiver bloqueado, informe o limite. Diga o que foi feito, o que foi conferido e como, o que você assumiu e o que falta para publicar (número, fotos, endereço, preços a confirmar). Publicar, enviar mensagem e contratar serviço só quando pedirem. A pasta serve em qualquer hospedagem de arquivos estáticos.

## Onde está cada coisa

| Para | Leia ou abra |
|---|---|
| trocar o conteúdo de cada modelo, juntar dois, atualizar um site da versão antiga | `references/modelos.md` |
| seções, textos, letras, imagens, logo, ícone, imagem de compartilhamento | `references/guia-do-site.md` |
| critérios de interação e acessibilidade | [Padrões](references/padroes.md) |
| validação, regressões e cenários personalizados | [Testes](references/testes.md) |
| cores | `references/paletas.md`, `assets/paletas.html` |
| ver os modelos e as cores funcionando | `assets/galeria.html`, `assets/estilos.html` |
| animações | `references/animacoes.md`, `assets/exemplos.html` |
| 3D em CSS e quando usar three.js | `references/3d.md` |
| levar um efeito a outro site, React e Next | `references/componentes.md` |
| checar dados, pesquisar, diagnosticar, comparar, investigar um bug de site | [DeepWork](references/deepwork.md) |

Leia só o que o pedido exige. Nomes, usos e cores dos modelos vêm de `assets/modelos/modelos.json`.

Se mudar a própria skill, comece com `node scripts/test-all.mjs --static --out ../provas-locais`. Depois rode `node scripts/test-all.mjs --out <pasta-fora>`; `--so <parte>` roda uma parte.
