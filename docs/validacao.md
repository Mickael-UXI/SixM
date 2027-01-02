# Validação da SixM V4.2

Este relatório descreve as verificações da distribuição `SixM_V4.skill`. O [histórico de execuções](https://github.com/Mickael-UXI/SixM/actions/workflows/qualidade.yml) mostra o estado de cada revisão. Para repetir os testes, consulte o [guia de diagnóstico](testes.md).

## O que foi medido

| Verificação | Evidência | Até onde o resultado vale |
| --- | --- | --- |
| Integridade | 264 arquivos conferidos na extração, byte por byte | conteúdo da pasta `sixm-v4` |
| Catálogo | 30 modelos e 30 roteiros, 100 exportações aprovadas | arquivos, atributo de cor e remoção do controlador de prévia |
| Regressões | 144 casos aprovados | inclui entradas propositalmente incorretas e restauração dos originais |
| Aplicação e Estúdio | 20 testes aprovados | seis do Cais, três de cenas simuladas e onze do Estúdio |
| Cliente React | TypeScript estrito e recuperação de sessão após resposta 401 nos três motores | Respostas HTTP simuladas no navegador. A aplicação Next.js completa requer validação própria |
| Assinaturas | 3 estilos × 5 larguras × 3 motores, 45 combinações aprovadas | Chromium, Firefox e WebKit em 320, 360, 390, 768 e 1440 px, com uma interação por estilo |
| [Acabamento](acabamento.md) | 135 combinações de página e tamanho, 932 seções e contêineres, 297 paradas de teclado | Três larguras emuladas. A cadência foi medida na transição do exemplo editorial |
| Investigação | 10 de 10 cenários executados com sucesso no GitHub | casos controlados com dados fictícios |
| Navegador | 827 verificações aprovadas nos 30 roteiros, mais o teste da galeria | fluxos principais em celular emulado e computador, além dos controles da galeria |
| Imagens | comparação de `turno` e `trilho` gerada em duas dimensões | teste do mecanismo de captura e diferença, sem nota estética |

Os grupos se sobrepõem. Evite somar as contagens para criar uma nota geral. As 100 exportações incluem temas de um mesmo modelo. O navegador percorre a configuração inicial de cada modelo.

## Laboratório WebGL

O [teste automatizado do laboratório](https://github.com/Mickael-UXI/SixM/actions/runs/53105908373) rodou em Chromium com toque emulado e SwiftShader. As duas variantes passaram, uma com servidor local e outra em um único HTML com a rede desativada. Estes registros vieram da variante offline.

| Ação | Evidência do ensaio com renderização por software |
| --- | --- |
| [Iniciar a cena](webgl/offline-cena.json) | Sete chamadas de malha, 57.272 pixels com arte no primeiro desenho, código de erro zero e 89 amostras |
| [Simular perda](webgl/offline-perda.json) | Perda solicitada e observada. O canvas saiu e o SVG voltou a ficar visível |
| [Reduzir movimento](webgl/offline-reduzido.json) | Nenhuma chamada de desenho, sem contexto WebGL, com a imagem estática visível |

O [arquivo portátil](https://github.com/Mickael-UXI/SixM/raw/refs/heads/main/SixM-Laboratorio.html) tem SHA-256 `1c00c25f35301d090d8db8cf64db059f804bc286d9fa550e176cc84305c68124`. Ainda não há medição em telefone físico ou GPU física. Use o [protocolo no aparelho](../lab/README.md) e guarde o diagnóstico gráfico junto aos relatórios.

## Falhas detectadas durante o desenvolvimento

- **Sessão no cliente React.** Um login aceito seguido de 401 ao carregar a lista mantinha os dados da conta na tela. A correção limpa a sessão e permite nova entrada. Os três motores executaram a sequência completa.
- **Dados incompletos.** O verificador ganhou casos para campos ausentes, símbolos monetários repetidos e sobreposições de semana. As entradas inválidas devem produzir diagnósticos utilizáveis.

- **Preços e agenda.** O verificador antigo ignorava o sinal em preços negativos, interpretava uma única casa decimal como unidade inteira e aceitava duração incoerente. Também foram testados horários inválidos, turnos sobrepostos e viradas de dia.
- **Conta alterada em outra aba.** A mesma sessão de navegador podia passar para outra conta. A aba antiga agora precisa identificar o usuário correto antes de sair. Um salvamento seguido por erro de sessão orienta novo login. Um erro temporário permite atualizar a lista.
- **Botão Restaurar.** No modelo `atelier`, o identificador `reset` encobria o método do formulário no navegador. O botão recebeu outro nome e o roteiro passou a conferir o retorno à medida inicial.
- **Mensagens de pedido.** Três roteiros liam frases completas como se fossem um número. Os testes passaram a localizar o preço na linha correta e mantiveram a validação estrita do valor.
- **Ambiente.** A primeira execução remota encontrou incompatibilidade entre o Chromium escolhido e o Ubuntu padrão. O fluxo fixa Ubuntu 24.04 e uma versão definida do Playwright.

## Como ler as evidências

A [pasta de ensaios](../ensaios/LEIA-ME.md) preserva o registro inicial feito sem Chromium local. O caso D10 ficou bloqueado nessa primeira tentativa. O GitHub Actions repetiu o ensaio com Chromium, abriu a sacola em 390 × 844 e conferiu um total de 4800 centavos, sem excesso horizontal. Consulte [a captura da sacola](botica.png) e [a execução de referência](https://github.com/Mickael-UXI/SixM/actions/runs/53255510112). A verificação de arquivos sem `--registros` sempre sinaliza que a parte comportamental precisa ser executada em separado.

O modo automatizado usa uma tela emulada. A validação física, tecnologias assistivas, integrações de terceiros, comportamento de GPU real e a matriz completa de resistência continuam sendo verificações específicas do projeto.

## Verificações aprovadas por modelo

As duas colunas mostram a quantidade de verificações dentro de cada roteiro. Os fluxos são diferentes e podem ter quantidades diferentes de passos em cada tela. A soma de 827 vem do [registro das verificações](resultados-navegador.json).

| Modelo | Tela de 390 × 844 | Tela de 1440 × 900 |
| --- | ---: | ---: |
| `noite` | 29 | 25 |
| `prancheta` | 32 | 38 |
| `palco` | 27 | 27 |
| `botica` | 29 | 29 |
| `grito` | 59 | 59 |
| `painel` | 19 | 22 |
| `cadeira` | 28 | 28 |
| `fluxo` | 26 | 26 |
| `ensaio` | 24 | 26 |
| `programa` | 21 | 21 |
| `morada` | 6 | 6 |
| `rota` | 8 | 8 |
| `aula` | 7 | 7 |
| `caderno` | 4 | 4 |
| `oficio` | 4 | 4 |
| `sessao` | 13 | 13 |
| `atelier` | 4 | 4 |
| `vinco` | 4 | 4 |
| `radio` | 4 | 4 |
| `horta` | 4 | 4 |
| `peca` | 4 | 4 |
| `foco` | 4 | 4 |
| `trama` | 4 | 4 |
| `nuvem` | 5 | 5 |
| `farol` | 7 | 7 |
| `cofre` | 8 | 8 |
| `trilho` | 6 | 6 |
| `turno` | 6 | 6 |
| `prisma` | 7 | 7 |
| `circuito` | 7 | 7 |
| **Total** | **410** | **417** |

O teste da galeria verificou os dois quadros, a troca de tipografia e cantos, a restauração e a ausência de erros de script. As [capturas](galeria.png) e o [resultado do caso D10](botica.png) foram conferidos no arquivo de evidências da execução vinculada acima.

## Identificar o pacote

O SHA-256 do arquivo portátil publicado e do pacote gerado pelo GitHub Actions deve ser o mesmo para esta revisão.

```text
a31600800ef6479677e1461c330cd5ea022442271de3b4fe46ebf43e808fa5d9
```

Na raiz do repositório, para calcular o valor sem instalar utilitários adicionais além do Python, use o comando abaixo.

```sh
python3 -c "import hashlib, pathlib; print(hashlib.sha256(pathlib.Path('SixM_V4.skill').read_bytes()).hexdigest())"
```
