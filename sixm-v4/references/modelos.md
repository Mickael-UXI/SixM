# Os 30 modelos

Escolha pelo que a visita precisa fazer. `assets/galeria.html` mostra os 30 no computador e no celular, com as cores.

## Sumário

Na dúvida entre dois · Em todos · noite · prancheta · palco · botica · grito · painel · cadeira · fluxo · ensaio · programa · morada · rota · aula · caderno · oficio · sessao · atelier · vinco · radio · horta · peca · foco · trama · nuvem · farol · cofre · trilho · turno · prisma · circuito · Juntar dois modelos · Site da versão antiga

## Na dúvida entre dois

| Parece | Escolha | Quando |
|---|---|---|
| `botica` ou `palco` | `botica` | há várias referências e a pessoa junta itens |
| | `palco` | é um objeto só e é preciso entendê-lo |
| `prancheta` ou `ensaio` | `prancheta` | os trabalhos se comparam por dados: cidade, ano, tipo |
| | `ensaio` | a imagem fala sozinha e merece a tela inteira |
| `painel` ou `fluxo` | `painel` | o produto é uma tela que se usa o dia todo |
| | `fluxo` | o produto decide algo sozinho: "se passar de tanto, avise" |
| `noite` ou `programa` | `programa` | há dias, horários e lugares |
| | `noite` | é uma oferta única que precisa causar impacto |
| `grito` ou `botica` | `grito` | a pessoa monta o próprio pedido |

## Em todos

**A configuração está na tag de abertura `<html>`**, uma vez só:

```html
<!doctype html>
<html lang="pt-BR" data-modelo="cadeira" data-whatsapp="5500000000000" data-moeda="BRL" data-fuso="America/Sao_Paulo" data-cores="couro">
```

| Atributo | O que faz |
|---|---|
| `lang` | idioma e formato de números. Portugal: `pt-PT` |
| `data-whatsapp` | número com país, só dígitos. Vazio: os botões copiam o texto do pedido |
| `data-moeda` | `BRL`, `EUR`... Muda o formato, **não converte** o valor |
| `data-fuso` | fuso do negócio, não de quem visita. Portugal: `Europe/Lisbon` |
| `data-cores` | paleta (`data-palette` no `noite`). Veja `paletas.md` |
| `data-modelo` | diz ao verificador qual ação principal testar |

1. Quando houver WhatsApp, troque o número com `scripts/contato.mjs`: ele acerta o `<html>` e todos os links de uma vez e mantém as mensagens.
2. Nos modelos que usam atributos de dados no HTML, edite cada valor na sua fonte. Preços são centavos inteiros: `data-centavos="4800"` é R$ 48,00. O texto ao lado (`R$ 48`) é o que aparece sem JavaScript; mude os dois. O verificador acusa se ficarem diferentes. Quando o guia indicar tarifas ou fichas em JavaScript, como em `trilho`, altere a fonte indicada e confira o conteúdo sem JavaScript em `data-static`.
3. Troque `<title>`, `<meta name="description">`, a marca em `data-marca`, `icone.svg` e as etiquetas de compartilhamento (veja "Identidade" em `guia-do-site.md`).
4. `.com-js` só aparece quando o script iniciou; `.sem-js` é a alternativa para quando ele falha. Mantenha as duas versões dizendo a mesma coisa. Marque com `data-monta` a seção que o script redesenha: ela guarda o lugar até ficar pronta, e a página não pula ao carregar.
5. Os blocos marcados `cabeca.js`, `nucleo.css` e `nucleo.js` são iguais em todos os modelos que os têm. Para mudá-los, edite `assets/nucleo/` e rode `scripts/sync-nucleo.mjs`; num site já entregue, deixe como estão.
6. Os desenhos são de exemplo. Se o negócio tem fotos, use as fotos.
7. A aparência pode mudar inteira. A ferramenta do modelo não encolhe sem querer: ao reescrevê-la, mantenha o que está em **Não perca**, no fim de cada seção. Se algo sair de propósito, diga à pessoa o que saiu e por quê.

Do `prancheta` ao `programa`, cada modelo é um `index.html` com `<style>` e `<script>` dentro, `fonts/` e `icone.svg`.

## noite

Céu de noite, título que entra por palavras, palavra em destaque, peça 3D em camadas e música opcional. É o único em vários arquivos.

- Conteúdo em `index.html`; cores em `<html data-palette="...">`, 12 opções.
- Título: palavras com mais de 10 letras pedem `style="--letras: 13"` no `<h1>` (o número da maior palavra), para caber também sem script.
- A palavra em destaque é `<span data-cover>`, uma por título. `data-rotate="um|dois|três"` alterna palavras; o texto dentro da tag traz a frase completa.
- Peça 3D: três `.layer > .face`, de baixo para cima, com nomes curtos. Descreva as camadas numa frase `.sr-only`.
- "Como funciona" (`data-steps`) avança uma vez e para. A música é composta em código e só carrega depois do clique.
- `[data-pausar]` para tudo que se repete. Mantenha o botão.
- **Não perca:** o texto completo sem script, o botão de pausa e a ação principal igual em todos os pontos da página.

## prancheta

Grade clara, letras largas e índice de projetos. Escolher um projeto monta o volume em isometria.

- Cada projeto é um `li[data-projeto]` completo: nome, dados, texto e desenho ou foto. Apague, renomeie ou mude a ordem sem tocar no script. O primeiro abre.
- Desenho: `data-volumes='[[x,y,z,largura,profundidade,altura,destaque]]'` na ordem de pintura (o de trás e de baixo primeiro) e `data-arvores='[[x,y]]'`.
- Foto: troque os dois por `data-foto="fotos/casa.webp"` e `data-alt="O que a foto mostra"`. Se o arquivo faltar, aparece o nome no lugar.
- Filtros: `data-filtro` com os mesmos códigos de `data-tipo`. Um filtro sem projeto deve sair.
- "Como trabalhamos" é numerado porque é uma sequência. Se não for, tire os números.
- **Não perca:** o filtro, a ficha do projeto escolhido com cidade, ano e tipo, e o projeto citado na mensagem.

## palco

Um produto no centro. A rolagem abre o produto em peças e cada texto acende a peça de que fala.

- Peças e textos se encontram pelo nome em `data-peca`. Inclua, apague ou mude a ordem: a duração acompanha. Um texto sem `data-peca` mostra o conjunto.
- Desenhe de 3 a 5 peças em SVG, um `<g id>` por peça em `<defs>`, ou use fotos recortadas com `<image>`. `--afasta` diz para onde cada uma vai.
- Cores **do produto**: `li[data-cor]` com `--fabric`, `--fabric-deep` e `--stage`. A primeira é a que aparece ao abrir. Produto de uma cor só: deixe uma.
- O pedido leva produto, cor e quantidade. Não mostra preço nem estoque; se for mostrar, o dono confirma o valor.
- Tela baixa ou movimento reduzido: o produto aparece aberto, com os textos em lista.
- Ficha técnica: só o que o fabricante confirma.
- **Não perca:** todas as etapas legíveis sem rolagem animada, a troca de cor e a cor escolhida na mensagem.

## botica

Loja calma, com sacola que soma e pedido escrito para o WhatsApp.

- Produto: `li[data-item="codigo-unico"]` com `data-centavos`, `data-variante` (peso ou volume), nome em `[data-nome]` e preço em `[data-preco]`. Dois produtos podem ter o mesmo nome; o código é que não repete.
- Mais de um tamanho: `.variants` com um `input` por opção, cada um com seu `data-centavos`.
- `--field` é a cor do fundo do produto. Fotos entram no lugar do `<svg>`, com `width`, `height` e `alt`.
- A sacola soma os produtos e diz que a entrega é combinada. Não há pagamento nem estoque: quem confirma é a loja.
- Passou de uns 24 produtos? Precisa de busca e categorias: já é uma loja virtual, e este modelo deixa de servir.
- **Não perca:** tamanhos do mesmo produto como itens separados, quantidade que sobe, desce e tira, total somado na tela e na mensagem, e a sacola vazia com saída.

## grito

Cores chapadas, título enorme, faixa que corre e montador que enche o copo e soma.

- Regras no formulário: `data-inclusos` (quantos já vêm), `data-extra` (cada um a mais) e `data-entrega` (taxa fixa). Taxa que depende do endereço: apague `data-entrega` e o pedido diz "taxa a combinar".
- Tamanhos: `input[name="size"]` com `data-centavos` e `data-fill` (altura no copo, até 250).
- Acompanhamentos: `input[name="topping"]` com `data-desenho`, um dos desenhos de `SHAPES`. Sem desenho, a escolha vale do mesmo jeito.
- Horários: só em `.where`, `[data-dias][data-turnos]`. Aberto até de madrugada: `18:00-01:00`. O selo do topo é calculado dali, no fuso do negócio.
- Outra comida: mantenha escolher e ver montar; troque o desenho do copo e os de `SHAPES`.
- **Não perca:** o limite do que está incluso, o preço de cada extra, a entrega conforme a forma de receber e o total aberto na mensagem.

## painel

Claro e preciso, com um quadro de pedidos que funciona na página: criar, avançar, marcar item em falta, reiniciar.

- Colunas: `ul[data-etapa][data-acao]`. Pedidos iniciais: `li[data-pedido][data-quem][data-itens]`. Cardápio: `li[data-item][data-centavos]`; é dele que saem nomes e valores.
- É uma demonstração: nada é salvo, e a palavra "Demonstração" fica à vista.
- Recursos, planos e perguntas descrevem o que o produto faz hoje.
- Outro sistema: troque o quadro pela tela principal dele (agenda, estoque, chamados), com uma ação que a visita possa fazer.
- **Não perca:** criar, avançar e reiniciar com dados fictícios, item em falta fora dos pedidos novos, contas que fecham e o aviso de demonstração.

## cadeira

O agendamento é o topo: serviço, dia, horário e nome viram um pedido por mensagem.

- Serviços: `li[data-servico]` na tabela, com `data-min` (duração) e `data-centavos`. `data-online` inclui no agendamento. O formulário é montado dali.
- Horários: `tr[data-dia][data-turnos="09:00-12:00 13:00-19:00"]`; 0 é domingo, vazio é fechado. Turno que passa da meia-noite: `18:00-01:00` (os inícios oferecidos vão até a meia-noite). Feriados: `li[data-excecao="12-25"]` (todo ano) ou `"2027-03-02"` (uma vez).
- Só aparece o horário em que o serviço **termina** dentro do turno. Regras em `.booking`: `data-grade`, `data-antecedencia`, `data-horizonte`, `data-dias`.
- A agenda não sabe o que já foi marcado: ela solicita, o negócio confirma. Reserva de verdade precisa de um sistema com servidor.
- Clínica, consultório, estúdio: apague `.pole` e use `.sign { grid-template-columns: 1fr; }`; troque o título condensado por uma letra calma, "Solicitar horário" por "Solicitar consulta" e os serviços pelos atendimentos. Não peça sintoma nem dado de saúde por mensagem. O conselho da profissão tem regras de publicidade: o responsável confere antes de publicar.
- **Não perca:** dias com data e horas calculados no fuso do negócio, serviço que cabe no turno, o que já passou fora da lista, e o aviso de que a casa confirma. Sem saber os horários da casa, mantenha a agenda com um expediente marcado como exemplo e peça os reais.

## fluxo

Bancada escura com um diagrama em que a pessoa muda a regra, executa um teste e vê o caminho.

- O desenho sai da lista `.steps`: `data-passo` é o nome, `data-proximo` diz para onde vai, `data-coluna` e `data-linha` posicionam. No celular vale a ordem da lista.
- Condição: `data-operador` (`maior-igual`, `maior`, `menor`, `menor-igual`, `igual`), `data-limite` em centavos, `data-sim` e `data-nao`.
- `data-falha` marca o passo que quebra em "Simular falha". O histórico guarda as últimas execuções.
- Tudo acontece na página: nenhuma integração é chamada, e o texto diz isso. Só cite ferramentas que o serviço integra de verdade.
- **Não perca:** a regra que a pessoa muda, o caminho aceso, o motivo com o valor e o limite, o histórico das execuções (é ele que deixa comparar dois testes), a falha simulada e o aviso de simulação.

## ensaio

Cinza de estúdio, capa assimétrica, obras em tamanho grande e tela cheia.

- Obra: `li[data-obra][data-colecao]` com `--r` (largura/altura), imagem, `[data-nome]`, `[data-dados]` e `[data-legenda]`. Proporções diferentes convivem; não corte todas iguais.
- Coleções: um botão `data-filtro` por código de `data-colecao`.
- As obras de exemplo são desenhos em `obras/`. Troque por WebP de até 2000 px no lado maior, com `alt` que descreve a cena. Sem arquivo, fica um lugar com o nome.
- Só trabalhos do autor, com autorização de quem aparece.
- **Não perca:** cada obra inteira ao abrir, anterior e próxima, voltar ao mesmo ponto, título e ano sem script.

## programa

Cartaz com as datas gigantes e grade por local. A pessoa filtra, guarda sessões e é avisada de conflito.

- Dia: `section.day[data-dia="AAAA-MM-DD"]`. Sessão: `li[data-sessao]` com `data-inicio`, `data-fim`, `data-local`, `data-trilha`. Um fim menor que o início passa da meia-noite.
- Nome do evento: o `<h1>` do cartaz ajusta o tamanho sozinho, em uma ou duas linhas. Sem script, um nome comprido quebra de linha. Se trocar a fonte do nome, meça de novo a tabela `WIDTHS` logo depois do `<h1>`: ela evita que a página pule ao carregar.
- Locais e trilhas são as opções dos dois `<select>`. Cada trilha tem uma cor própria no `<style>`.
- A lista guardada fica no aparelho de quem visita. Se o navegador não deixar guardar, ela vale até fechar a página e o texto avisa.
- Horários sempre no relógio do lugar do evento, qualquer que seja o fuso de quem visita.
- Ingressos: só link para onde a venda acontece de fato.
- **Não perca:** filtro por trilha e local, guardar, aviso de conflito, sessão depois da meia-noite e o fuso do evento.

## Modelos com arquivos separados

Nos seis modelos a seguir, edite `style.css`, `app.js` e `index.html`. Use `data-interactive` para ações e `data-static` para a alternativa sem script. Os dados monetários usam `data-centavos`. Verifique também o texto de leitura sem script.

## morada

As fichas `#list article` usam `data-region`, `data-rooms`, `data-area` e `data-centavos`. Preserve o preço estático e as informações no texto. Atualize as opções dos filtros. O conjunto comparado mantém até dois imóveis mesmo ao trocar a região. Mostre a localização apenas com autorização. As fachadas são ilustrações.

- **Não perca** — Manter as fichas lado a lado após filtrar, recusar a terceira seleção e permitir substituir uma das duas.

## rota

Cada trecho de ida e volta contém `data-length` em décimos de quilômetro e `data-minutes`. Ligue os pontos do mapa na mesma ordem e atualize o texto visível. A soma é indicativa e não inclui acesso entre trechos. Não apresente o desenho como mapa para navegação real.

- **Não perca** — Conferir a soma de minutos e décimos de quilômetro, os marcadores e a limpeza da seleção.

## aula

Cada `.exercise` é uma atividade. `data-answer` contém a posição da resposta correta, começando em zero. Atualize explicação, alternativa textual do desenho, quantidade e máximo de `progress`. Avançar depende de acertar. Voltar preserva o progresso local e recomeçar o limpa.

- **Não perca** — Dar retorno para uma tentativa errada, preservar acertos na revisão e zerá-los ao reiniciar.

## caderno

Os artigos usam `data-topic` em acordo com o seletor de seção. O campo de pesquisa trata acentos e o texto expandido integra a busca. Use `details` para permitir leitura sem JavaScript. As quatro crônicas são amostras originais desta edição.

- **Não perca** — Permitir leitura sem scripts. Pesquisar termos sem acento, mostrar a contagem e oferecer um caminho para limpar filtros.

## oficio

Formatos e opcionais trazem `data-centavos`. Papel é cobrado por unidade e a prova impressa apenas uma vez. Mantenha os rótulos e a alternativa de leitura coerentes. Limites mínimo e máximo ficam no campo numérico. Confira os itens e deixe a pessoa voltar para editar a tiragem. A estimativa não inclui frete ou compromisso de produção.

- **Não perca** — Cobrar a prova uma única vez, multiplicar o papel por unidade e manter a quantidade depois da revisão.

## sessao

Cada sessão tem preço unitário `data-centavos` e lista `data-busy` de lugares indisponíveis separados por espaços. A grade original tem quatro fileiras de seis assentos. Ao trocar de sessão, zere a seleção. O resumo local não confirma ingresso nem reserva. Disponibilidade real exigiria integração autorizada.

Mantenha os textos com `data-preco-de` e `data-sessao-de` ligados ao ID de cada opção. Atualize o valor em `data-limite-visivel` e os valores alternativos sem JavaScript. Em `#seats`, defina `data-rows` com as letras das fileiras, `data-columns` com o número de colunas e `data-limit` com o máximo de escolhas. Para salas largas, preserve alvos de toque e use rolagem dentro do mapa. Verifique a lista de ocupados ao mudar a geometria.

- **Não perca** — Desativar lugares ocupados, informar o limite e limpar a seleção ao trocar a sessão.

## atelier

**Vão Móveis** · marcenaria e móveis sob medida. Vista em perspectiva com veios de madeira e régua de largura.

**Não perca** a ação de calcular a estante. Ajuste a faixa em centímetros no campo de largura e os valores por metro e por prateleira nos controles. Confira o desenho no menor e no maior tamanho. Compare o cálculo manual com o resumo e tente uma largura fracionária. A simulação exclui frete e instalação.

## vinco

**Vinco** · coleções de moda e catálogos de roupas. Dupla de páginas com gravuras de roupas sobre fundos de cor.

**Não perca** a ação de montar uma combinação. Edite os nomes e os desenhos de cada peça em seu grupo. Mantenha pelo menos uma opção para cada parte do corpo. Alterne as peças, guarde uma combinação e confirme que uma escolha nova invalida o resumo anterior.

## radio

**Rádio Curva** · rádios comunitárias, podcasts e grades culturais. Mostrador analógico, ondas e faixas com marcações de horário.

**Não perca** a ação de montar uma grade pessoal. Troque nome, horário e dia em cada linha da grade. Verifique a ordem do resumo ao marcar dois programas em dias diferentes, filtre e remova o último. A grade não reproduz áudio nem dispara lembretes.

## horta

**Quintal Vivo** · cestas de produtores, feiras e cooperativas. Ilustrações botânicas, etiquetas por unidade e lista de compras.

**Não perca** a ação de somar a cesta. Altere produto, unidade e preço em centavos em cada item. Atualize os valores impressos para quem navega sem JavaScript. Some duas unidades do mesmo produto, retire uma e confira os subtotais até esvaziar a cesta. Nenhuma compra é enviada.

## peca

**Sala Oito** · exposições, galerias de arte e museus. Esculturas de cerâmica, legendas de acervo e percurso numerado.

**Não perca** a ação de planejar uma visita. Organize as obras na ordem do percurso, atualize as salas, as técnicas e os minutos por parada. Marque as peças em ordem inversa e confira o total do trajeto. Inclua uma descrição para cada imagem e lembre que o tempo de deslocamento fica de fora.

## foco

**Foco Norte** · estúdios de fotografia e direção de arte. Mesa de luz com duas iluminações da mesma natureza-morta.

**Não perca** a ação de comparar a iluminação. Mantenha o mesmo enquadramento nas duas versões e edite os gradientes da cena em conjunto com a descrição. Confira as extremidades do controle de divisão, o teclado e o retorno a 50%. A imagem é uma ilustração vetorial.

## trama

**Trama Espaços** · coworkings, salas de reunião e espaços compartilhados. Planta de escritório com mobiliário desenhado e seletor por capacidade.

**Não perca** a ação de encontrar uma sala. Sincronize planta, nomes, lotação e equipamento de cada sala. Confira o filtro na capacidade exata, depois acima do limite e com a tela de apresentação ativada. Os resultados indicam adequação ao grupo, sem informação de disponibilidade ou reserva.

## nuvem

**Alta Camada** · Times de infraestrutura e produtos em nuvem. Console escuro com servidores em perspectiva e recibo de custos.

**Não perca** a ação de estimar o gasto mensal por servidor, armazenamento e tráfego. Ajuste os preços em centavos no objeto tarifas e revise os limites dos controles. Salve um cenário, altere as horas e confira a diferença mensal. Zere todos os recursos e restaure os valores iniciais. Os preços são ilustrativos.

## farol

**Sinal Norte** · Suporte e operações de serviços digitais. Boletim com farol vetorial, indicadores de serviço e histórico expansível.

**Não perca** a ação de pesquisar e filtrar ocorrências por situação e ler atualizações. Edite os artigos de ocorrência, a data do boletim e o texto de cada etapa. Use data-estado para separar casos abertos e resolvidos. Filtre por situação, procure um serviço sem acentos e limpe a busca. O boletim é um retrato local.

## cofre

**Acervo 12** · Estúdios e equipes de empréstimo de equipamentos. Ficha de almoxarifado com etiquetas técnicas e extrato de movimentações.

**Não perca** a ação de registrar saídas e devoluções com limites e desfazer a última operação. Atualize os nomes, códigos e quantidades de cada equipamento no seletor. Confira uma saída acima do saldo, a devolução depois de uma retirada e a reversão do último movimento. O histórico dura até recarregar ou restaurar.

## trilho

**Via Serra** · Viagens regionais e consulta de transporte ferroviário. Cartaz ferroviário com paisagem vetorial e bilhetes de horários.

**Não perca** a ação de comparar viagens por horário, duração ou tarifa e inverter o trajeto. Troque as estações e revise as linhas da tabela de viagens nos dois sentidos. Os horários usam minutos desde a meia-noite e os preços usam centavos. Teste uma saída tardia, a volta e a ordem de menor tarifa. Nenhum bilhete é emitido.

## turno

**Ponto e Hora** · Coordenação de pequenas equipes e escalas de atendimento. Agenda semanal em papel com grade de turnos, carimbo e contagem de horas.

**Não perca** a ação de distribuir pessoas por turno, evitar conflitos e identificar vagas. Altere a equipe, os intervalos de trabalho e a escala inicial juntos. Teste dois turnos da mesma pessoa no mesmo dia, remova uma atribuição e confira o total de horas. As mudanças ficam na página enquanto ela está aberta.

## prisma

**Oficina Prisma** · Designers e pessoas que criam interfaces. Bancada de cores com amostras tipográficas e razão de contraste.

**Não perca** a ação de construir uma paleta, medir contraste entre fundo e texto e obter variáveis CSS. Defina as cores iniciais nos campos de texto em hexadecimal. Compare preto com branco e depois duas cores iguais. Confira a recuperação de uma entrada incompleta e selecione o CSS gerado. A medição usa os pares de cores sólidas exibidos.

## circuito

**Bloco PC** · Lojas de informática e oficinas de montagem. Estação de montagem com gabinete vetorial e resumo de peças.

**Não perca** a ação de combinar peças, calcular o custo e conferir soquete e potência. Edite os componentes dos seletores, seus preços em centavos, soquetes e potências em watts. Troque o processador e a placa de vídeo para provocar dois conflitos e teste o ajuste. A simulação cobre apenas os critérios exibidos.

## Juntar dois modelos

Um manda na aparência, o outro empresta a interação. O caso mais comum é a atmosfera do `noite` com a agenda do `cadeira`:

1. Copie `assets/modelos/noite/`. No `<html>`, use `data-modelo="noite cadeira"`, `data-whatsapp`, `data-moeda` e `data-fuso`.
2. Do `cadeira/index.html`, leve para a página:
   - o trecho entre `agenda:inicio` e `agenda:fim`, para o topo;
   - a lista de serviços e a seção de horários, que são os dados da agenda;
   - as regras de `.booking` até `.sent .button`, as de `.prices`, `.hours` e `.special` e o bloco `nucleo.css`;
   - o bloco `cabeca.js`, no `<head>`, antes do estilo: guarda o lugar da agenda enquanto a página chega;
   - o `<script>` inteiro, que já inclui o núcleo, no fim do `<body>`, depois dos scripts do `noite`.
3. Ligue as cores: defina `--navy`, `--bone`, `--line`, `--mute`, `--brass`, `--accent` e `--foco` em `.booking`, `.prices` e `.hours` a partir das variáveis do `noite`. Um cartão claro sobre o céu escuro lê melhor que um cartão escuro.
4. O `.btn-launch` do topo aponta para `#marcar`. Os textos dizem "solicitar".
5. Troque a pilha 3D por algo do ofício ou apague `.stack`, `stack.js` e as órbitas. No celular, a agenda aparece antes da peça visual.
6. Apague as seções do `noite` que não servem e rode `check.mjs`: ele percorre as duas interações. Se tirou a principal do `noite`, deixe só `cadeira` em `data-modelo`.

O mesmo vale para a sacola do `botica`, o montador do `grito` ou a grade do `programa`: leve o HTML, os dados, o CSS e o script do bloco, e o núcleo **uma vez só**.

## Site da versão antiga

Um site feito com a versão anterior continua funcionando como está. Para atualizar, uma vez só:

| Antes | Agora |
|---|---|
| `data-model` e `data-currency` | `data-modelo` e `data-moeda`. Atualize os seletores e os scripts correspondentes |
| `data-price-cents` e `data-cents` | `data-centavos`. Preserve o inteiro, sem multiplicar |
| `data-periods` | `data-turnos` com intervalos separados por espaço |
| `data-price="48"` (reais) | `data-centavos="4800"`: multiplique por 100 uma única vez |
| número escrito em cada link e no script | `data-whatsapp` no `<html>` e `scripts/contato.mjs` |
| `cadeira`: `data-open`, `data-close`, `SLOTS` no script | `data-turnos` na tabela e `data-min` no serviço |
| `prancheta`: `PROJECTS` no script | atributos no `li[data-projeto]` |
| `palco`: `FOCUS` e `data-lift` | `data-peca` nos textos e nas peças |
| `grito`: `INCLUDED`, `EXTRA_PRICE` | `data-inclusos`, `data-extra` no formulário |
| `painel`: `MENU` no script | `li[data-item]` no HTML |

Use o catálogo atual para confirmar os nomes dos temas. Copie o modelo novo, passe o conteúdo e compare as duas páginas antes de trocar.
