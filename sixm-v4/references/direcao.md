# Direção visual, escrita e revisão

Adaptação em português para a SixM V4.1 de partes do design-taste-frontend, Taste Copywriting e Impeccable. A implementação combina o catálogo e os revisores locais com critérios de composição e resiliência. Versões, atribuição e modificações ao fim do guia.

## Antes de construir

Trabalhe com o que já existe. Anote a tarefa, quem a executa, o material visual autorizado, o dado que comprova a promessa e o que a interface deve mostrar ao concluir a ação. Se faltar uma informação comercial, omita a alegação e preserve o resto.

| Situação | Começo útil | Prova na tela | Como adaptar a 320 px |
| --- | --- | --- | --- |
| Produto | escolha ou demonstração | o resultado muda ao escolher | mantenha o resultado perto do controle |
| Serviço | disponibilidade e condição | duração, local, horário e custo juntos | mostre a primeira opção válida e permita voltar |
| Portfólio | trabalho com contexto | autoria, restrição e solução | alterne visão geral e detalhe sem cortar o assunto |
| Ferramenta | estado de trabalho | entrada, saída e recuperação do erro | conserve o contexto ao recolher o painel auxiliar |
| Loja | peça, variante e preço | subtotal e entrega antes do pedido | mantenha a opção e a quantidade acessíveis |

Se a marca não tiver direção, proponha duas composições com hierarquias diferentes. Descarte a que esconde a ação, exige uma foto inexistente ou depende de dados inventados. Defina uma regra visual recorrente e uma exceção útil. Reduza adereços que competem com o destino principal. Uma seção adicional precisa responder uma pergunta nova. Em um site existente, registre o que deve permanecer reconhecível.

## Passagens de trabalho

Escolha só as passagens adequadas ao pedido. Se for apenas uma revisão, devolva os achados sem editar.

1. **Direção.** Identifique o objeto real, o primeiro verbo e a ordem de leitura. Use a página em escala normal e depois pequena. Se cor e movimento sumirem, ainda deve ser possível saber o que fazer.
2. **Texto.** Substitua uma frase promocional por um fato comprovável. Compare “Saiba mais” com “Comparar as quatro tarifas”. Ponha unidade, prazo e condição onde se decide. Não force um número sem fonte.
3. **Estados.** Em erro, diga o que ficou salvo e a menor ação de recuperação. Uma gravação confirmada seguida por consulta indisponível pede “Briefing salvo. Atualize a lista”. Se a conta mudou, oriente o novo acesso e proteja os registros da conta anterior.
4. **Adaptação.** Quebre a composição conforme o conteúdo. Valide nome longo, zoom, orientação, toque, Tab, Enter, Espaço e retorno do foco. Em idiomas diferentes, confira data, números, acentos e moeda. Não converta preços ao mudar o idioma.
5. **Resistência.** Teste zero resultados, perda de rede, repetição, duas abas, permissões e restauração. Identifique ação indisponível e permita corrigir dados sem recomeçar. Confirme se a preferência por movimento reduzido mantém a informação principal.
6. **Acabamento.** Revise alinhamento e espaçamentos em telas com dados e sem dados. Corrija a causa compartilhada antes de fazer ajustes por tela. Compare a mesma tarefa na versão anterior e na atual. Registre também o que não deve mudar.

## Revisão em arquivos locais

Execute na raiz da skill. As entradas são diretórios de sites com index.html. Use primeiro a versão atual e, se existir, indique a anterior.

```sh
node scripts/revisar.mjs ../atual --antes ../anterior
node scripts/auditar.mjs ../atual --comparar ../outro-projeto
```

O revisor agrupa achados por prioridade. Um bloqueio é uma falha detectada pelo verificador de arquivos. Alta indica risco a confirmar no fluxo. Revisar pede julgamento humano. A comparação usa tipo, arquivo e descrição, ignorando mudança de linha. Um alerta que deixou de ser detectado pode ter mudado de arquivo ou de descrição. Reproduza a tarefa antes de concluir que foi resolvido. O analisador não resolve CSS dinâmico, árvore de acessibilidade nem rotas de um aplicativo em execução. Use o navegador para isso.

Relate as ocorrências mais importantes com estado inicial, passos, linha ou controle, evidência, efeito sobre a pessoa, ajuste sugerido e reteste. Agrupe causas que afetam várias telas. Para trabalhos com edição autorizada, implemente a correção e teste novamente. Uma pontuação estética isolada não substitui esse relatório.

## Quando os números mudam de sentido

Use contagens de populações comparáveis em dois períodos. Nunca some segmentos sobrepostos. Mostre o nome do dado, a fonte e os denominadores. Na raiz da skill execute o exemplo local.

```sh
node scripts/taxas.mjs assets/estudio/taxas.json
```

Cada linha contém grupo, partes e total do primeiro período, partes e total do segundo. Use de 2 a 40 grupos distintos e contagens inteiras não negativas. Os rótulos aceitam pt-BR e pt-PT. No exemplo fictício, as reservas sobem de 30 para 40 enquanto as visitas dobram de 200 para 400. A taxa cai de 15% para 10%, uma diferença de −5 pontos percentuais e uma variação relativa de −33,3%. Mostre as duas grandezas. Não atribua a causa ao design sem uma comparação adequada. Um denominador nulo gera um valor ausente e uma taxa inicial zero impede a variação relativa.

## Fontes e modificações

- [Taste Skill, Leonxlnx](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca). A SixM adaptou critérios de seleção de direção e escrita dos dois guias de skill. O código de validação e arredondamento de [rates-model.mjs](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/scripts/lib/rates-model.mjs) foi adaptado em `scripts/taxas.mjs` para português, saída JSON, variação relativa e detecção de sentidos opostos. [Licença MIT](licencas/Taste-MIT.txt).
- [Impeccable, Paul Bakaus](https://github.com/pbakaus/impeccable/tree/e61499416c2ba80859b505233b423997b538ab8e/.agents/skills/impeccable). Este guia reorganiza em português os critérios de audit, critique, harden, clarify, adapt e polish. O arquivo `scripts/revisar.mjs` implementa uma seleção local de verificações e a comparação entre pastas. Os hooks e a extensão do upstream ficam fora da distribuição. [Licença Apache 2.0](licencas/Impeccable-Apache-2.0.txt) e [avisos originais](licencas/Impeccable-NOTICE.txt). Os avisos incluem recursos que só existem no projeto de origem.
- A [demonstração de assinaturas](assinaturas.md) usa as referências visuais dos três projetos do proprietário. As contas, APIs e dados privados desses projetos ficam fora das demonstrações.
