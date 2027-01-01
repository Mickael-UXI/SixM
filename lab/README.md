# Sete aros · Laboratório WebGL da SixM

Este ensaio usa o [mesmo adaptador da skill](../sixm-v4/assets/estudio/cinema.mjs), o Three.js e o GSAP locais. Ele verifica se o navegador realmente desenhou a escultura de sete aros, se o SVG reaparece após a perda do contexto WebGL 2 e se a preferência por movimento reduzido é respeitada. A página só pede uma identificação manual do ambiente. A pessoa que executa o teste decide se salva o relatório.

## Abrir sem instalar ferramentas

Baixe [SixM-Laboratorio.html](../SixM-Laboratorio.html) e abra o arquivo em um navegador que execute JavaScript. O visualizador de arquivos de alguns celulares não executa scripts. Se o botão continuar desabilitado, use o servidor na rede local descrito abaixo.

Escolha **Aparelho físico em mãos**, informe apenas modelo e versão do sistema, toque em **Iniciar cena** e aguarde. Confira os aros, gire o aparelho e observe a mudança de tamanho. Salve o primeiro resultado com **Baixar JSON**. Toque em **Simular perda** e confirme que a imagem estática volta. Salve outro JSON. Repita com movimento reduzido nas configurações de acessibilidade. O modo emulado serve para automação.

O teste portátil inclui as dependências. Para recriá-lo na raiz do repositório, acrescente esbuild@0.25.12 à instalação abaixo e execute `node lab/portatil.mjs`. A saída estará em `provas-navegador/webgl/SixM-Laboratorio.html`. O comando `node lab/testar.mjs --offline` verifica o arquivo sem acesso à rede, com Chromium e SwiftShader instalados.

## Preparar o computador

Use uma cópia de desenvolvimento do repositório, com Node.js 24 e npm. Execute os comandos na raiz, onde fica o README principal. O primeiro comando baixa as dependências. Os testes seguintes usam os arquivos instalados.

```sh
npm install --no-save --ignore-scripts --no-audit --no-fund three@0.180.0 gsap@3.13.0 playwright@1.58.2
node lab/servidor.mjs
```

Abra [a página no próprio computador](http://127.0.0.1:4188/). O servidor só fornece a página, o módulo de medição, o adaptador e as três partes das bibliotecas visuais. Ele não recebe os relatórios. Pare com Ctrl+C.

## Executar em um telefone físico

1. Conecte o telefone e o computador à mesma rede Wi-Fi privada de confiança. Encerre o servidor anterior.
2. Execute `node lab/servidor.mjs --rede`. Esse modo escuta na porta 4188 em todas as interfaces IPv4. Use apenas durante o ensaio. Não publique a porta na internet.
3. No telefone, digite o endereço exibido no terminal que corresponde à rede Wi-Fi do computador. O endereço 127.0.0.1 no telefone aponta para o próprio telefone.
4. Selecione **Aparelho físico em mãos**. Informe o modelo e a versão do sistema, sem nome, número de série, conta ou dados pessoais.
5. Com a redução de movimento desativada, toque em **Iniciar cena**. A escultura deve girar uma vez e parar. Examine cortes ou distorções na tela e verifique se os controles continuam utilizáveis. Salve o primeiro JSON.
6. Gire o telefone e confirme que a figura se adapta. Se quiser comparar cadência por orientação, inicie uma execução nova em cada posição. Não use uma só medição que misture as duas.
7. Toque em **Simular perda**. O botão exige que o navegador ofereça a extensão correspondente. Confira a troca para os aros estáticos e baixe o segundo JSON. Inicie novamente para testar a recuperação.
8. Se você puder mudar a preferência de movimento do seu aparelho, ative a redução, recarregue e inicie uma nova execução. A figura deve permanecer em SVG, sem chamadas WebGL. Baixe o terceiro arquivo. Restaure a preferência inicial.
9. Encerre o servidor com Ctrl+C. Revise os arquivos no dispositivo antes de compartilhá-los.

Se preferir manter o movimento reduzido, faça apenas a etapa estática e marque a animação como não testada. Para comparar dispositivos, mantenha a página em primeiro plano e a figura visível. Registre pelo menos três execuções por configuração. Identifique separadamente carregamento inicial, economia de energia, taxa de atualização e aquecimento, sem misturar amostras de contextos diferentes.

## Como ler o resultado

| Campo | Como interpretar |
| --- | --- |
| `ambienteDeclarado`, `modeloDeclarado` | Informação fornecida pela pessoa. O relatório não autentica o dispositivo. |
| `webgl.nome`, `webgl.classe` | Nome informado pelo navegador. SwiftShader, llvmpipe e outros renderizadores conhecidos são classificados como software. Nomes genéricos ou específicos de GPU continuam sem confirmação física. |
| `pixelsComArte`, `erroPrimeiroQuadro` | Quantidade de pixels não transparentes no primeiro desenho e código de erro de WebGL. Espere pixels positivos e código zero na cena animada. |
| `chamadasDeMalha` | No modelo original há sete malhas. A métrica vem do renderizador Three.js. |
| `amostras`, `fpsDesenho` | Instantes das chamadas de desenho em milissegundos e cadência média calculada por (quantidade − 1) × 1000 / duração entre a primeira e a última. Inclui o custo da leitura inicial de pixels, esperas e pausas. |
| `perdaSolicitada`, `perdaObservada` | Distinguem o pedido de perda do contexto da ocorrência do evento correspondente. |
| `arteEstaticaVisivel`, `canvasAtivo` | Permitem conferir a troca entre a ilustração e a cena na hora do download. |
| `transicoes` | Estados amostrados a cada 125 ms. Mudanças mais rápidas podem não aparecer. |

O valor de FPS descreve chamadas de desenho, sem medir diretamente o tempo da GPU ou os quadros efetivamente exibidos pelo painel. Aceleração física exige evidência independente do ambiente e do caminho de renderização ativo, por exemplo diagnóstico gráfico do navegador ou captura de uma ferramenta de desempenho do sistema durante o ensaio. Registre o nome e a versão dessa ferramenta. Se faltar comprovação, mantenha a GPU como **não confirmada**. Mesmo em um telefone real, uma implementação de software pode assumir o desenho.

## Teste automatizado no Chromium

Depois da instalação das dependências, execute na raiz do repositório.

```sh
npx --no-install playwright install chromium
node lab/testar.mjs
```

A automação usa uma tela emulada de 390 × 844, toque emulado e **SwiftShader por software**. Ela exige uma cena com pixels visíveis e sete malhas, verifica a perda do contexto e confirma que a cena reduzida não desenha nenhum quadro. Os relatórios JSON e a captura ficam em `provas-navegador/webgl/`. Uma falha de inicialização do navegador ou do WebGL deixa a medição sem prova.

O resultado deste laboratório vale para a cena de demonstração. Para testar o fluxo de um site, realize a tarefa principal no próprio dispositivo e registre também os problemas de leitura, foco e toque. Consulte o [guia de testes](../docs/testes.md).
