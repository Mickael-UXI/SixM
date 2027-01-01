# Conferir a SixM V4

Execute na raiz da skill com Node 20 ou mais recente. Use pastas externas novas. Os sites abrem localmente sem instalação. Para conferir interação, disponibilize Playwright e o navegador escolhido no ambiente de desenvolvimento. Nenhum comando instala dependências.

## Verificar um projeto

```sh
node scripts/criar.mjs --listar
node scripts/criar.mjs oficio "../grafica" gelo
node scripts/check.mjs "../grafica" --so estatico --out "../provas-arquivos"
node scripts/check.mjs "../grafica" --matriz --out "../provas-telas"
node scripts/check.mjs "../grafica" --final --out "../provas-finais"
```

O último comando deve recusar o protótipo intacto. Personalize primeiro textos, preços, contatos, metadados, fotos, SVG e alternativas sem JavaScript. Retire o marcador de exemplo apenas após essa revisão. Se a ação principal mudou, remova o identificador incompatível e forneça o roteiro que representa a ação atual.

| Código | Interpretação |
|---|---|
| 0 | Concluiu a parte escolhida. Consulte também as pendências no JSON |
| 1 | Há um defeito ou uma regressão |
| 2 | Ambiente incompleto. O navegador não confirmou o resultado |
| 3 | Há revisão manual em modo final |
| 64 | Corrija os argumentos ou o destino |

A análise estática confere links, HTML, alguns contratos de dados e sintaxe. O navegador percorre a ação em celular e computador. Use `--navegador firefox` ou `--navegador webkit` quando disponível. Revise as capturas e teste toque, Tab, Escape, textos longos, zoom, contraste, erro e recuperação em dispositivos reais. Intercepte qualquer serviço externo em testes. Em uma análise, opere em cópias temporárias.

## Cenário personalizado adicional

Salve o JSON fora do site. O exemplo assume A3 por R$ 8,00, papel por R$ 2,50 por unidade e prova única por R$ 12,00. Substitua esses valores por expectativas calculadas de modo independente.

```json
[
  {"alterar":"#amount","valor":2,"total":"#subtotal","centavos":1600},
  {"clicar":"#paper","total":"#subtotal","centavos":2100},
  {"clicar":"#proof","total":"#subtotal","centavos":3300},
  {"clicar":"form button","visivel":"#review","texto":"dl","contem":"33,00"},
  {"clicar":"#edit","visivel":"form"}
]
```

Execute `node scripts/check.mjs ../grafica --cenario ../passos.json --out ../provas-fluxo`. Cada passo admite uma ação e várias verificações. Use seletores CSS únicos. Também há `selecionar` com `valor`, `oculto` e `link` com `fragmento` ou `mensagem`. Verifique o endereço do contato sem clicar. Use só dados de teste. Os roteiros dos modelos continuam ativos enquanto houver `data-modelo`.

## Manutenção

```sh
node scripts/test-all.mjs --so arquivos,regressao,deepwork --out ../provas-locais
node scripts/test-all.mjs --matriz --out ../provas-completas
```

A primeira linha não requer navegador e também pode ser chamada com `--static` no lugar de `--so arquivos,regressao,deepwork`. O teste de DeepWork cobre integração e aritmética. O desempenho em pedidos reais requer registros externos. Na segunda linha, confira a contagem de falhas, bloqueios e pendências separadamente.

Para atualizar o catálogo, edite `assets/modelos/modelos.json` e os temas dos modelos juntos. Execute `node scripts/build-galeria.mjs` para regenerar as páginas e a tabela. Use `--medir` com navegador para renovar as amostras dos dez modelos originais após alterar seus estilos. Os vinte adicionais fornecem as cores diretamente no CSS. Execute `node scripts/sync-nucleo.mjs` se alterar o núcleo e `node scripts/build-examples.mjs` se alterar as receitas. Repita as duas suítes.
