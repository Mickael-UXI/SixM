# SixM V4 · Ultimate Studio

[![Testes da SixM](https://github.com/Mickael-UXI/SixM/actions/workflows/qualidade.yml/badge.svg?branch=main)](https://github.com/Mickael-UXI/SixM/actions/workflows/qualidade.yml)

Crie um site a partir de uma tarefa real. Escolha um dos **30 modelos** para testar uma sacola, uma agenda, um simulador ou outro fluxo. Compare **100 visuais** na galeria, personalize a cópia e use os testes para conferir se o que aparece na tela corresponde aos dados.

**[Baixar SixM_V4.skill](https://github.com/Mickael-UXI/SixM/raw/refs/heads/main/SixM_V4.skill)** · **[Baixar o projeto em ZIP](https://github.com/Mickael-UXI/SixM/archive/refs/heads/main.zip)** · **[Mega prompt](MEGA-PROMPT.md)** · **[Catálogo](docs/catalogo.md)** · **[Primeiro site](docs/primeiro-site.md)**

| Viagens · `trilho` | Escalas · `turno` | Sacola · `botica` |
|:---:|:---:|:---:|
| [![Viagens da Serra Azul ao Porto do Sol](docs/trilho.png)](sixm-v4/references/modelos.md#trilho) | [![Escala semanal com seleção de pessoas](docs/turno.png)](sixm-v4/references/modelos.md#turno) | [![Sacola com um produto e total de 48 reais](docs/botica.png)](sixm-v4/references/modelos.md#botica) |

*Capturas reais em Chromium com tela de 390 × 844 emulada. Os nomes, preços e trajetos são exemplos.*

## Comece pelo seu objetivo

| Quero… | Caminho mais curto |
| --- | --- |
| Ver os modelos sem instalar nada | Extraia o ZIP e abra `sixm-v4/assets/galeria.html` no navegador. [Veja uma captura da galeria](docs/galeria.png). |
| Usar a skill com um assistente | Baixe o pacote e siga [Como usar com IA](#como-usar-com-ia). |
| Fazer meu primeiro site | Siga o tutorial [Da galeria à loja de cerâmica](docs/primeiro-site.md). |
| Criar uma composição original | Use um briefing e uma das [12 direções de criação](sixm-v4/references/estudio.md). |
| Trabalhar com contas e dados reais | Execute o [Cais](sixm-v4/references/aplicacao.md) com Node.js 24 e SQLite local. |
| Revisar um projeto | Veja [testes e diagnóstico](docs/testes.md) e o [pedido de revisão independente](MEGA-PROMPT.md#exemplos-prontos). |
| Melhorar a própria SixM | Consulte a [estrutura do código e o fluxo de contribuição](CONTRIBUTING.md). |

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

### Testar login, sessão e persistência

```sh
node sixm-v4/assets/aplicacao/servidor.mjs
```

Abra [127.0.0.1:4177](http://127.0.0.1:4177), crie uma conta de teste e cadastre um briefing. Recarregue a página. O Cais grava os dados em `~/.sixm-cais/cais.sqlite`. Use Ctrl+C para parar. O [guia da aplicação](sixm-v4/references/aplicacao.md) explica rotas, configuração, cliente TypeScript, React, Next.js e limites de produção. O exemplo funciona localmente. Os 30 modelos continuam independentes dele.

## O que mudou desde a V3

- Os 16 modelos anteriores foram preservados e ganharam a companhia de 14 novos fluxos. O [catálogo](docs/catalogo.md) mostra a conta de 99 paletas e um visual fixo.
- O verificador confere preços fracionários e negativos, duração exibida, horários inválidos, sobreposição entre dias e recursos remotos em modelos locais.
- O Estúdio permite criar estruturas próprias, inspecionar imagens de referência, gerar documentação e comparar capturas nas mesmas dimensões.
- O Cais demonstra contas isoladas, sessão, armazenamento, repetição segura de pedidos e recuperação de erros. O [adaptador de cena](sixm-v4/references/cinema.md) mostra como incorporar GSAP e Three.js opcionalmente.

## Testar e distribuir

A [execução da V4](https://github.com/Mickael-UXI/SixM/actions/runs/53104320922) concluiu os 30 roteiros no Chromium com **827 verificações aprovadas**. O catálogo teve 100 exportações verificadas. Essas duas contagens cobrem operações diferentes.

```sh
node tools/testar.mjs
node tools/variantes.mjs
python3 tools/empacotar.py
```

O empacotador recria `SixM_V4.skill` a partir da pasta fonte e confere cada arquivo. Para executar os roteiros com Chromium e conferir códigos de saída, siga o [guia de testes](docs/testes.md). Veja também os [resultados da validação](docs/validacao.md).

Antes de publicar um site, substitua todos os dados fictícios, valide o destino das ações e retire `data-demo` apenas depois da revisão. Uma conversa preparada, uma simulação de custo e uma solicitação de horário só confirmam a ação que o visitante executou. Pagamentos, reservas e notificações exigem integrações próprias.

## Autoria e recursos

A SixM V4 reúne a base visual preservada na V3 e as ferramentas de validação desenvolvidas nas versões anteriores. A adaptação de [DeepWork](sixm-v4/references/deepwork.md) mantém o crédito a @lksaura. As licenças de fontes acompanham os arquivos nos diretórios dos modelos. Preserve os créditos e confira as condições de uso antes de redistribuir recursos de terceiros.

Este repositório não declara uma licença geral para o código. Para sugerir uma alteração ou relatar um erro, consulte [CONTRIBUTING.md](CONTRIBUTING.md).
