# SixM V4.2 · Ultimate Studio

[![Qualidade SixM](https://github.com/Mickael-UXI/SixM/actions/workflows/qualidade.yml/badge.svg?branch=main)](https://github.com/Mickael-UXI/SixM/actions/workflows/qualidade.yml)
[![Laboratório WebGL](https://github.com/Mickael-UXI/SixM/actions/workflows/laboratorio.yml/badge.svg?branch=main)](https://github.com/Mickael-UXI/SixM/actions/workflows/laboratorio.yml)
[![Catálogo](https://img.shields.io/badge/30_modelos-100_visuais-5638bb)](docs/catalogo.md)

**Crie um site e teste o que o visitante veio fazer.** Monte uma sacola, reserve um horário de demonstração ou organize uma escala. A SixM reúne uma skill para assistentes de IA, modelos que abrem direto no navegador e ferramentas para descobrir onde um fluxo falhou.

[**Baixar SixM_V4.skill**](https://github.com/Mickael-UXI/SixM/raw/refs/heads/main/SixM_V4.skill) · [**Projeto completo em ZIP**](https://github.com/Mickael-UXI/SixM/archive/refs/heads/main.zip) · [**Teste no celular**](#teste-no-celular) · [Mega prompt](MEGA-PROMPT.md) · [Catálogo](docs/catalogo.md) · [Resultados](docs/validacao.md)

## Matéria · cinco estudos de design

<p align="center">
  <img src="sixm-v4/assets/estudio/matcha.webp" width="21%" alt="Matcha gelado">
  <img src="sixm-v4/assets/estudio/burger.webp" width="21%" alt="Burger na brasa">
  <img src="sixm-v4/assets/estudio/retrato.webp" width="21%" alt="Retrato de Mila Reis">
  <img src="sixm-v4/assets/estudio/materia.webp" width="30%" alt="Escultura de metal de Matéria">
</p>

[**Baixar SixM-Materia.html**](https://github.com/Mickael-UXI/SixM/raw/refs/heads/main/SixM-Materia.html) · [**Copiar o prompt**](sixm-v4/references/materia.md#prompt-para-copiar) · [Direção de arte e fontes](sixm-v4/references/materia.md)

Abra o HTML baixado em um navegador. Escolha **Abrir acervo 3D** ou desça até **Ver coleção**. O arquivo traz as imagens, as fontes, os quatro estudos abaixo e o Vértice. Funciona offline. A galeria completa com os 30 modelos e os 100 visuais continua em `sixm-v4/assets/galeria.html` no ZIP do projeto.

| Produto central | Comida em movimento |
| --- | --- |
| [Dobra Café](sixm-v4/assets/estudio/sabor.html) · Troque o tamanho do copo e confira o total na sacola. | [Na brasa](sixm-v4/assets/estudio/sabor.html) · Selecione **Burger**, escolha Duplo e experimente alterar a quantidade. |
| **Retrato editorial** | **Planos de vidro** |
| [Mila Reis](sixm-v4/assets/estudio/retrato.html) · Explore três projetos, preencha o briefing e baixe o TXT. | [Lúmen](sixm-v4/assets/estudio/prisma.html) · Alterne mensal e anual. Simule a escolha para conferir cobrança e economia. |

A marca, o retrato, os produtos e os preços são exemplos. As imagens foram geradas para a coleção. Os estudos funcionam localmente, sem cobrança ou envio de dados. No Dobra, mude de produto pela navegação interna para manter a mesma sacola.

### Adaptar o visual ao seu projeto

> Use a SixM com a coleção Matéria para redesenhar minha página. Escolha uma direção compatível com a marca e a ação principal. Preserve conteúdo e funcionalidades. Antes das edições, apresente os problemas por arquivo e linha. Ao terminar, mostre a ação principal em 360, 390, 768 e 1440 px, o retorno por teclado e a versão com movimento reduzido.

Para alterar os estudos, edite os HTMLs em `sixm-v4/assets/estudio/`. Para a galeria, altere `sixm-v4/scripts/build-galeria.mjs`. Mantenha os arquivos de licença junto das fontes. Na raiz do projeto, reconstrua as entregas na ordem abaixo.

```sh
node sixm-v4/scripts/build-galeria.mjs
python3 tools/materia.py
python3 tools/empacotar.py
```

[Os testes de Matéria](tools/materia.mjs) verificam as páginas em quatro larguras e abrem o HTML portátil localmente em 360 e 1440 px, com HTTP e HTTPS bloqueados. O [roteiro do Vértice](tools/vertice.mjs) mede a rotação separadamente. As [execuções do GitHub Actions](https://github.com/Mickael-UXI/SixM/actions/workflows/qualidade.yml) guardam capturas temporárias nos artefatos de cada navegador, em arquivos com o prefixo `materia-`.

## Criar com referências de design

[**Copiar o prompt com nove fontes**](sixm-v4/references/repertorio.md#prompt-para-copiar) · [16 critérios de acabamento](sixm-v4/references/acabamento.md) · [Diagnóstico e testes](docs/acabamento.md)

> Use a SixM V4 para melhorar meu painel de automações. Preserve filtros, textos e integrações. Consulte o repertório de design e selecione referências para a lista de execuções, a recuperação de erros e a transição para detalhes. Mostre os problemas por arquivo e linha antes de editar. Aplique os 16 critérios e teste em 360, 390 e 1440 px.

Escolha as fontes pela tarefa. Para uma página de produto, explore Inspora, HorizonX, Land-book e SaaSpo. Para navegação e interação, experimente BoardUI, affectUI e Bencho. Consulte 60fps para movimento e Footer Design para o fim da página. O [guia de referências](sixm-v4/references/repertorio.md) traz os nove endereços, critérios de escolha e exemplos. A skill inclui o roteiro de pesquisa e criação. A consulta a exemplos atuais precisa de acesso à internet.

### Catálogo 3D com a direção da Kim Library

[**Copiar o prompt de catálogo 3D**](sixm-v4/references/catalogo-3d.md#prompt-para-copiar) · [Baixar a demonstração Vértice](https://github.com/Mickael-UXI/SixM/raw/refs/heads/main/sixm-v4/assets/estudio/vertice.html) · [Referência visual](https://nextz0123.github.io/catalogo-3d/)

> Use a SixM para criar meu catálogo com a direção visual da Kim Library. Quero busca por nome e ID, coleções com prévias, uma peça em destaque e favoritos. Mantenha minha marca e use as outras referências só onde ajudarem. Teste em 360, 390 e 1440 px.

[![Vértice com busca à esquerda, Trama lunar e quatro coleções](docs/vertice-desktop.png)](docs/vertice-desktop.png)

[Ver em 360 px](docs/vertice-mobile.png) · Capturas da versão azul anterior do Vértice. A coleção Matéria usa acabamento metálico.

Abra o HTML baixado no navegador. Busque `003`, escolha **Equinócio**, arraste a peça ou use as setas. Pressione **Home** para restaurar o ângulo. Use o marcador e abra **Salvos**. As oito formas são geradas localmente. Quando o navegador bloqueia o armazenamento, a lista dura apenas até recarregar a página.

A demonstração projeta curvas 3D em Canvas 2D e oferece prévias em SVG quando o Canvas está indisponível. Para um catálogo com arquivos GLB ou apenas fotos, siga a [escolha de implementação](sixm-v4/references/catalogo-3d.md#como-escolher-a-implementação).

## Três maneiras de começar

| Se você quer… | Faça isto | Como saber se funcionou |
| --- | --- | --- |
| Experimentar sem instalar | Extraia o ZIP. Abra `sixm-v4/assets/galeria.html` e escolha `botica`. Abra o modelo em uma aba própria. | Adicione uma unidade e confira o total na sacola. [Tutorial ilustrado](docs/primeiro-site.md) |
| Criar com um assistente | Importe o `.skill` ou forneça a pasta `sixm-v4` inteira. Copie o [pedido de exemplo](#como-usar-com-ia). | Confira o total antes e depois de retirar um item. |
| Desenvolver com o terminal | Use Node.js 24 e siga os [comandos da primeira loja](#do-download-ao-primeiro-site-pelo-terminal). | Abra a cópia e leia o resultado dos testes estáticos. |

## Assinaturas visuais

Abra `sixm-v4/assets/estudio/assinaturas.html` no ZIP extraído. Alterne entre as três opções e experimente cada controle. Clique em uma captura para ver a mesma tela em 1440 px.

| JMApp · planejamento | Null Store · vitrine | Drav · consulta |
|:---:|:---:|:---:|
| [![Painel claro com duas de três tarefas concluídas](docs/jmapp-390.png)](docs/jmapp-1440.png) | [![Kit em pixels e pacote de equipe de R$ 46 na sacola](docs/nullstore-390.png)](docs/nullstore-1440.png) | [![Consulta em preto e âmbar com recomendação de navegação por teclado](docs/drav-390.png)](docs/drav-1440.png) |
| Marque uma tarefa e confira a próxima etapa. | Troque o pacote e confira o subtotal. | Escolha uma prioridade e leia a orientação. |
| `jmapp` | `nullstore` | `drav` |

As capturas mostram o Chromium com largura emulada de 390 px. As [assinaturas](sixm-v4/references/assinaturas.md) adaptam cores, tipografia e composição de três projetos. A demonstração usa dados fictícios e volta ao estado inicial quando você recarrega a página.

## Teste no celular

[**Baixar SixM-Laboratorio.html**](https://github.com/Mickael-UXI/SixM/raw/refs/heads/main/SixM-Laboratorio.html) · [Guia de teste físico e alternativa por Wi-Fi](lab/README.md) · [Relatório de exemplo](docs/webgl/offline-cena.json)

1. Salve o HTML e abra no navegador do aparelho. As bibliotecas já estão no arquivo. Se o visualizador exibir o código ou o botão ficar desativado, use a alternativa por Wi-Fi do guia.
2. Escolha **Aparelho físico em mãos**. Digite somente o modelo e a versão do sistema.
3. Toque em **Iniciar cena**. Com animações permitidas, observe a rotação e a parada dos sete aros. Use **Baixar JSON** para salvar a medição.
4. Se disponível, toque em **Simular perda**. Confira se a versão estática aparece e baixe outro JSON. Com redução de movimento ativa, espere uma figura estática desde o início.

O relatório fica com você. Revise as informações de aparelho e navegador antes de compartilhar. O ensaio mede chamadas de desenho e verifica pixels. Para confirmar aceleração por GPU física, registre também o diagnóstico gráfico do aparelho. [Entenda os campos e os limites](lab/README.md#como-ler-o-resultado).

## Por dentro do catálogo

<details>
<summary>Ver três fluxos dos 30 modelos e os caminhos para personalização</summary>

| Viagens · `trilho` | Escalas · `turno` | Sacola · `botica` |
|:---:|:---:|:---:|
| [![Viagens da Serra Azul ao Porto do Sol](docs/trilho.png)](sixm-v4/references/modelos.md#trilho) | [![Escala semanal com seleção de pessoas](docs/turno.png)](sixm-v4/references/modelos.md#turno) | [![Sacola com um produto e total de 48 reais](docs/botica.png)](sixm-v4/references/modelos.md#botica) |

*Capturas reais em Chromium com tela de 390 × 844 emulada. Os nomes, preços e trajetos são exemplos.*

### Outros recursos

| Quero… | Caminho mais curto |
| --- | --- |
| Ver os modelos sem instalar nada | Extraia o ZIP e abra `sixm-v4/assets/galeria.html` no navegador. [Veja uma captura da galeria](docs/galeria.png). |
| Usar a skill com um assistente | Baixe o pacote e siga [Como usar com IA](#como-usar-com-ia). |
| Fazer meu primeiro site | Siga o tutorial [Da galeria à loja de cerâmica](docs/primeiro-site.md). |
| Criar uma composição original | Use um briefing e uma das [12 direções de criação](sixm-v4/references/estudio.md). |
| Trabalhar com contas e dados reais | Execute o [Cais](sixm-v4/references/aplicacao.md) com Node.js 24 e SQLite local. |
| Revisar um projeto | Veja [testes e diagnóstico](docs/testes.md) e o [pedido de revisão independente](MEGA-PROMPT.md#exemplos-prontos). |
| Melhorar a própria SixM | Consulte a [estrutura do código e o fluxo de contribuição](CONTRIBUTING.md). |

</details>

## Como usar com IA

1. Baixe [SixM_V4.skill](SixM_V4.skill) e, se o seu assistente aceitar pacotes `.skill`, importe o arquivo na área de skills. Se a V4 já estiver instalada, selecione **SixM V4 · Ultimate Studio**.
2. Em ferramentas que trabalham com pastas, use a pasta `sixm-v4` inteira. O arquivo [SKILL.md](sixm-v4/SKILL.md) é a entrada. Os guias, modelos e scripts usam caminhos relativos. Se a ferramenta só aceita texto, use a Parte B do [mega prompt](MEGA-PROMPT.md) e forneça os arquivos do projeto quando precisar executar algo.
3. Diga o que o visitante deve conseguir fazer. Inclua dados confirmados, limites de edição e uma forma de verificar a entrega. Se tiver V3 e V4 instaladas, indique a versão pelo nome.

**Experimente este pedido**

> Use a SixM V4 para criar uma loja de cerâmica com a base botica e a cor argila. Faça uma demonstração local com duas canecas de mesmo nome e tamanhos diferentes, uma de R$ 48 e outra de R$ 62. Confira se a sacola soma R$ 110 e se retirar a menor deixa R$ 62. Permita copiar a mensagem sem enviar. Entregue a pasta do site, o README e os resultados dos testes.

O arquivo `.skill` é um pacote ZIP com uma pasta `sixm-v4`. Instalação, execução de scripts e disponibilidade de navegador variam conforme o ambiente. Mesmo sem um assistente, você pode usar os modelos no navegador e as ferramentas pelo terminal.

## Do download ao primeiro site pelo terminal

Para usar todos os exemplos, recomendamos Node.js 24. O catálogo estático abre sem Node, npm ou internet. Os comandos abaixo partem da raiz do repositório, após entrar na pasta `SixM`.

```sh
git clone https://github.com/Mickael-UXI/SixM.git
cd SixM
node sixm-v4/scripts/criar.mjs --listar
node sixm-v4/scripts/criar.mjs botica ../minha-loja argila
node sixm-v4/scripts/contato.mjs ../minha-loja nenhum
node sixm-v4/scripts/check.mjs ../minha-loja --so estatico --out ../provas-loja
```

Abra `../minha-loja/index.html`. A nova pasta fica ao lado do repositório. O criador exige um destino novo para proteger seu trabalho. `nenhum` desativa o número de exemplo e permite copiar o resumo nos modelos com WhatsApp.

Para escolher visualmente, use `sixm-v4/assets/galeria.html`. A página permite mudar a paleta, a letra dos títulos, a escala e os cantos. Ela gera o comando e o CSS para aplicar à cópia. O comando mostrado **dentro da galeria** parte da pasta `sixm-v4`.

### Criar sem escolher um modelo

Copie [brief.json](sixm-v4/assets/estudio/brief.json) para personalizar seus textos. Veja as direções disponíveis e experimente o exemplo editorial.

```sh
node sixm-v4/scripts/original.mjs --listar
node sixm-v4/scripts/original.mjs sixm-v4/assets/estudio/brief.json ../oficina editorial
node sixm-v4/scripts/auditar.mjs ../oficina --readme ../oficina/README.md
```

Abra `../oficina/index.html`. O gerador monta um guia interativo com ilustração, links internos, tópicos expansíveis e tema próprio. Personalize o CSS e implemente o fluxo específico do projeto. Use [o guia do Estúdio](sixm-v4/references/estudio.md) para ler uma referência em PNG ou comparar duas versões.

O gerador inclui uma capa local de 1200 × 630. No JSON, use `acaoCurta` para personalizar o rótulo compacto e `urlPublica` para apontar a imagem à pasta HTTPS definitiva. Sem domínio, a prévia referencia `capa.png` na própria pasta. Confirme a marca e teste a URL antes de publicar.

### Aplicar uma assinatura ao seu briefing

```sh
node sixm-v4/scripts/original.mjs sixm-v4/assets/estudio/brief.json ../meu-guia editorial drav
```

`editorial` escolhe a composição entre [12 direções](sixm-v4/references/estudio.md). `drav` seleciona a aparência. Troque o último argumento por `jmapp` ou `nullstore` e escolha uma pasta nova para cada versão. Também é possível incluir `"assinatura": "drav"` no briefing. A assinatura altera o estilo do guia. Para reproduzir as interações de uma das três demonstrações, consulte [o exemplo em HTML](sixm-v4/assets/estudio/assinaturas.html).

### Testar login, sessão e persistência

```sh
node sixm-v4/assets/aplicacao/servidor.mjs
```

Abra [127.0.0.1:4177](http://127.0.0.1:4177), crie uma conta de teste e cadastre um briefing. Recarregue a página. O Cais grava os dados em `~/.sixm-cais/cais.sqlite`. Use Ctrl+C para parar. O [guia da aplicação](sixm-v4/references/aplicacao.md) explica rotas, configuração, cliente TypeScript, React, Next.js e limites de produção. O exemplo funciona localmente. Os 30 modelos continuam independentes dele.

## Revisar um projeto existente

Para investigar uma falha sem editar o projeto, peça ao assistente que reproduza o problema e indique o arquivo, o controle, a consequência para o visitante e o menor teste capaz de confirmar uma correção.

> Use a SixM V4 para revisar a finalização da compra em 320 px e 1440 px. Compare as pastas antes e depois. Teste o teclado, o erro de quantidade e a recuperação da sacola. Separe falhas reproduzidas de hipóteses. Preserve os arquivos.

Para um site estático com `index.html`, execute os comandos na raiz do repositório. Troque os nomes das pastas pelas suas cópias. Omita `--antes ../anterior` se houver uma versão só.

```sh
node sixm-v4/scripts/revisar.mjs ../atual --antes ../anterior
node sixm-v4/scripts/taxas.mjs sixm-v4/assets/estudio/taxas.json
```

O primeiro comando agrupa bloqueios, riscos e pontos para revisão e mostra o que apareceu ou deixou de ser detectado. O segundo confere os números de um painel. No exemplo, as reservas sobem de 30 para 40 e as visitas dobram. A conversão cai de 15% para 10%. A queda é de 5 pontos percentuais, equivalente a 33,3% da taxa inicial. Veja [como interpretar essas medidas](sixm-v4/references/direcao.md).

## O que mudou desde a V3

- Os 16 modelos anteriores foram preservados e ganharam a companhia de 14 novos fluxos. O [catálogo](docs/catalogo.md) mostra a conta de 99 paletas e um visual fixo.
- O verificador confere preços fracionários e negativos, duração exibida, horários inválidos, sobreposição entre dias e recursos remotos em modelos locais.
- O Estúdio permite criar estruturas próprias, inspecionar imagens de referência, gerar documentação e comparar capturas nas mesmas dimensões.
- O Cais demonstra contas isoladas, sessão, armazenamento, repetição segura de pedidos e recuperação de erros. O [adaptador de cena](sixm-v4/references/cinema.md) mostra como incorporar GSAP e Three.js opcionalmente.

## Testar e distribuir

| Verificação | Resultado registrado |
| --- | --- |
| [Catálogo e pacote](https://github.com/Mickael-UXI/SixM/actions/runs/53255510112) | 100 exportações, 144 testes de regressão e comparação do pacote com o código |
| [Acabamento](docs/acabamento.md) | 45 páginas em três larguras com verificação de seções e metadados. O Estúdio e as três assinaturas também passam por teclado e leitura de estilos |
| [Navegação](docs/resultados-navegador.json) | 827 verificações nos 30 roteiros em Chromium, com duas larguras |
| [Assinaturas e login](tools/assinaturas.mjs) | 45 combinações de estilo, largura e motor. Chromium, Firefox e WebKit também reproduziram uma sessão expirada com respostas simuladas |
| [Cena interativa](https://github.com/Mickael-UXI/SixM/actions/runs/53105908373) | WebGL por software no Chromium, com servidor e em arquivo offline. Aparelhos e GPUs físicas aguardam teste |

Para repetir as verificações locais e reconstruir o arquivo, use Node.js 24 e Python 3.

```sh
node tools/testar.mjs
node tools/variantes.mjs
python3 tools/empacotar.py
```

O empacotador recria `SixM_V4.skill` a partir da pasta fonte e confere cada arquivo. Para executar os roteiros com Chromium e conferir códigos de saída, siga o [guia de testes](docs/testes.md). Veja também os [resultados da validação](docs/validacao.md).

Antes de publicar um site, substitua todos os dados fictícios, valide o destino das ações e retire `data-demo` apenas depois da revisão. Uma conversa preparada, uma simulação de custo e uma solicitação de horário só confirmam a ação que o visitante executou. Pagamentos, reservas e notificações exigem integrações próprias.

## Créditos e licenças

| Projeto | O que foi adaptado | Referência |
| --- | --- | --- |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) · Leonxlnx | Direção visual, escrita para interfaces e cálculo de taxas com saída em português | [MIT](sixm-v4/references/licencas/Taste-MIT.txt) |
| [Impeccable](https://github.com/pbakaus/impeccable) · Paul Bakaus | Revisão de hierarquia, clareza, casos extremos, adaptação e acabamento | [Apache 2.0](sixm-v4/references/licencas/Impeccable-Apache-2.0.txt) · [NOTICE](sixm-v4/references/licencas/Impeccable-NOTICE.txt) |
| [Three.js](https://github.com/mrdoob/three.js) e [GSAP](https://gsap.com/standard-license/) | Cena do laboratório portátil | Créditos dentro do HTML e [gerador do arquivo](lab/portatil.mjs) |

O [registro de adaptações](sixm-v4/references/direcao.md#fontes-e-modificações) aponta para as revisões usadas e detalha o que cada projeto forneceu.

A SixM V4 reúne a base visual preservada na V3 e as ferramentas de validação desenvolvidas nas versões anteriores. A adaptação de [DeepWork](sixm-v4/references/deepwork.md) mantém o crédito a @lksaura. As licenças de fontes acompanham os arquivos nos diretórios dos modelos. Preserve os créditos e confira as condições de uso antes de redistribuir recursos de terceiros.

Este repositório não declara uma licença geral para o código. Para sugerir uma alteração ou relatar um erro, consulte [CONTRIBUTING.md](CONTRIBUTING.md).
