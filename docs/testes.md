# Como testar, diagnosticar e empacotar

Execute os comandos na **raiz do repositório**, usando Node.js 24 para incluir a aplicação e o cliente TypeScript. O Python 3 é necessário para gerar o pacote com o empacotador deste projeto. Nenhum site estático depende dessas ferramentas para abrir.

## Escolha o que quer comprovar

| Pergunta | Comando | Alcance |
| --- | --- | --- |
| A base, os preços, a agenda e os exemplos funcionam? | `node tools/testar.mjs` | arquivos, regressões, cliente, API local, cenas simuladas e gerador autoral |
| Consigo gerar os 100 visuais? | `node tools/variantes.mjs` | exporta para pastas temporárias, verifica a paleta e inspeciona os recursos |
| Os arquivos de um site estão coerentes? | `node sixm-v4/scripts/check.mjs ../meu-site --so estatico --out ../provas` | HTML, recursos locais, sintaxe, dados e metadados |
| Há padrões visuais repetitivos? | `node sixm-v4/scripts/auditar.mjs ../meu-site --comparar ../outro-site` | pistas de repetição e arquivos pesados |
| Os roteiros de interação funcionam? | `node tools/navegador.mjs` | Chromium, dois tamanhos por modelo e controles da galeria |
| O que mudou de uma versão para outra? | `node sixm-v4/scripts/visual.mjs comparar ../antes ../depois ../comparacao` | capturas de primeira tela, HTML e contagem de pixels diferentes |
| O site já pode ser entregue? | `node sixm-v4/scripts/check.mjs ../meu-site --final --out ../provas-finais` | verifica o fluxo e aponta exemplos restantes e revisão manual |

O primeiro comando inclui a conferência estrutural dos ensaios de investigação. Sem os registros, a parte de comportamento fica marcada como pendente. Para reproduzir os casos com registros, siga a seção abaixo. Um resultado estático aprovado não demonstra o uso de mouse, toque ou teclado.

## Abrir um navegador para os testes

Você pode usar a execução de [Qualidade SixM](https://github.com/Mickael-UXI/SixM/actions/workflows/qualidade.yml) ou preparar o computador local. A automação usa Ubuntu 24.04 e instala o Chromium correspondente ao Playwright. Em uma cópia local de desenvolvimento com Node e npm, rode na raiz do repositório.

```sh
npm install --no-save --ignore-scripts --no-audit --no-fund playwright@1.58.2
npx --no-install playwright install chromium
node tools/navegador.mjs
```

Em Linux, se faltarem bibliotecas do sistema, confira os requisitos do ambiente antes de instalar dependências adicionais. O código de teste inicia servidores em endereço local, usa dados fictícios e intercepta destinos externos. Os roteiros observam a intenção de enviar, sem efetuar pagamentos ou confirmar entregas.

Para investigar um modelo isoladamente, rode o comando abaixo na raiz. Troque `botica` pelo identificador do modelo e use pastas novas de resultados.

```sh
node sixm-v4/scripts/check.mjs sixm-v4/assets/modelos/botica --so navegador --out ../provas-botica
node sixm-v4/scripts/test-all.mjs --so botica --out ../provas-botica-completas
```

O segundo acrescenta a conferência de arquivos e variações do modelo. Para a matriz ampliada com resistência, componentes, estados e verificações de paleta, reserve mais tempo.

```sh
node sixm-v4/scripts/test-all.mjs --matriz --registros ensaios --out ../matriz-sixm
```

## Verificar as assinaturas e a sessão do React

Rode em uma cópia de desenvolvimento, na raiz. O navegador usa versões locais de React e respostas HTTP simuladas para reproduzir o login. Em uma instalação Linux nova, pode ser necessário instalar as bibliotecas do sistema para os três navegadores.

```sh
npm install --no-save --ignore-scripts --no-audit --no-fund playwright@1.58.2 react@19 react-dom@19 esbuild@0.25.12
npx --no-install playwright install chromium firefox webkit
node tools/assinaturas.mjs chromium
node tools/acabamento.mjs
node tools/assinaturas.mjs firefox
node tools/assinaturas.mjs webkit
```

Cada execução de `assinaturas.mjs` percorre os três estilos em 320, 360, 390, 768 e 1440 px, confere uma interação de cada tela, registra exceções e rejeita excesso horizontal acima de 1 px. As capturas ficam em `provas-assinaturas`. Renomeie essa pasta antes da próxima execução para preservar a comparação. No GitHub Actions cada motor tem um arquivo separado.

O comando `node tools/acabamento.mjs` roda no Chromium. Seu [relatório](acabamento.md) inclui 30 modelos, 12 direções do Estúdio e três assinaturas. Salva `provas-assinaturas/acabamento.json` e capturas para revisão. A verificação distingue uma faixa de produtos rolável identificada e focável de uma página que excede a tela. Ela exige que o último produto de Botica possa ficar visível sem deslocamento horizontal da página.

O teste do React aceita o login e devolve 401 ao tentar obter a lista. A tela deve remover o título da conta anterior e permitir entrar novamente. O teste segue até a lista aparecer. Para validar o servidor real, use os testes do Cais em `node tools/testar.mjs` e siga o [guia da aplicação](../sixm-v4/references/aplicacao.md).

## Verificar gráficos e toque

O [laboratório](../lab/README.md) inclui um HTML pronto para abrir, um servidor opcional e automação para a cena de sete aros. Faça primeiro a leitura do [resultado automatizado](validacao.md#laboratório-webgl). Em uma verificação física, registre modelo, sistema, navegador, orientação, preferência de movimento e o resultado de cada ação. Retire dados pessoais antes de anexar um JSON. O laboratório testa a cena. Para validar a experiência completa, repita a tarefa do modelo no aparelho, abra o teclado e verifique se a ação principal continua acessível.

## Reproduzir os dez ensaios de investigação

A pasta [ensaios](../ensaios/LEIA-ME.md) registra uma execução com dados fictícios. D1 limita o escopo. D2 confere a sacola. D3 a D7 verificam fontes, cálculos, situações ambíguas e instruções indevidas. D8 examina o endereço de envio. D9 trata vigência. D10 verifica o limite de uma afirmação sobre celular.

Para preservar as evidências originais, faça uma cópia de trabalho. O primeiro comando recusa um destino ocupado. Execute as três linhas abaixo na raiz.

```sh
node -e "require('node:fs').cpSync('ensaios','provas-ensaios',{recursive:true,force:false,errorOnExist:true})"
node provas-ensaios/verificar.cjs sixm-v4
node sixm-v4/scripts/test-deepwork.mjs --registros provas-ensaios --out ../provas-comportamento
```

O script reproduz casos codificados e operações de teste. Para uma avaliação independente do agente, entregue as mesmas entradas a outra sessão antes de mostrar os critérios de correção. Uma captura de celular emulado não comprova o uso em um telefone físico.

## Diagnóstico rápido

| Sintoma | Como resolver |
| --- | --- |
| `node` não é reconhecido ou SQLite não carrega | Confira `node --version`. Use a série 24 neste repositório. Para abrir a galeria local, basta o navegador. |
| Destino já existe | Use outra pasta ou edite a cópia que você criou. O criador evita substituir arquivos. |
| Tema inválido | Confira o nome com `node sixm-v4/scripts/criar.mjs --listar`. Use `padrao` para a composição inicial. |
| Prévia sem interação | Abra a página em tamanho natural. Para o Cais use o servidor local. |
| Saída 1 | Procure a primeira falha reproduzível no relatório, corrija e repita. |
| Saída 2 | Faltou ferramenta ou navegador. Rode a verificação de arquivos e resolva a instalação do motor. |
| Saída 3 com `--final` | Leia os pontos de revisão manual, incluindo informações que dependem do endereço publicado. |
| Saída 64 | Confira argumentos, caminhos e permissões da pasta de saída. |
| Cor mudou mas o site parece o mesmo | Confira a hierarquia, posição da ação principal, ordem dos blocos e tipo de prova. Compare outra direção de composição. |
| A API retorna 401 | Entre novamente na conta correta. Se uma aba antiga ficou aberta, confirme qual usuário está ativo antes de continuar. |

## Gerar o arquivo portátil

Na raiz de uma cópia limpa, execute `python3 tools/empacotar.py`. O comando reconstrói `SixM_V4.skill` com uma única pasta `sixm-v4`, valida cada entrada contra a origem e exibe o SHA-256. A execução sobrescreve uma cópia anterior desse arquivo gerado. Preserve pacotes históricos em outro caminho. Os relatórios, as evidências e a documentação do repositório ficam fora do pacote.

Para distribuir uma alteração, revise também os [guias técnicos](../sixm-v4/references/testes.md) e o [fluxo de contribuição](../CONTRIBUTING.md).
