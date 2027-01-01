# Contribuir com a SixM

Comece em uma ramificação própria e mantenha cada mudança ligada a uma tarefa do visitante. Para corrigir um problema, registre passos, entrada, resultado esperado e resultado observado. Sempre que possível, guarde o caso como uma regressão que falha antes da correção.

## Mapa do projeto

| Caminho | O que editar |
| --- | --- |
| [SKILL.md](sixm-v4/SKILL.md) | quando ativar a skill, escolha de fluxo e índice de guias |
| [Registro](sixm-v4/assets/modelos/modelos.json) | identificador, público, ação, seletor, marca fictícia e temas |
| [Modelos](sixm-v4/assets/modelos) | a pasta de cada site e seus recursos locais |
| [Núcleo](sixm-v4/assets/nucleo) | origem das rotinas comuns e do controlador temporário da galeria |
| [Estúdio](sixm-v4/assets/estudio) | exemplo de briefing, componentes CSS e adaptador de movimento |
| [Cais](sixm-v4/assets/aplicacao) | servidor, API, interface estática e cliente em TypeScript |
| [Roteiros](sixm-v4/scripts/roteiros) | tarefas específicas de cada modelo em navegador |
| [Bibliotecas](sixm-v4/scripts/lib) | validação de arquivos, capturas, relógio, servidor local e relatórios |
| [Referências](sixm-v4/references) | guias que acompanham a instalação |
| [Ferramentas](tools) | verificações do repositório e empacotamento |
| [Ensaios](ensaios) | casos fictícios, critérios e evidências separados da skill |

## Alterar um modelo

1. Reproduza a tarefa principal usando uma cópia gerada pelo comando `criar.mjs`. Preserve o original como controle.
2. Ajuste o HTML e os recursos de origem. Revise também o conteúdo sem JavaScript, o teclado, textos longos e fluxos de erro. Mantenha nomes acessíveis e foco visível. Ao alterar a fonte de preço ou duração, faça o mesmo com os textos exibidos.
3. Para alterações em rotinas comuns, edite os arquivos de `assets/nucleo`. A sincronização substitui as áreas marcadas e atualiza o controlador de prévia. O criador de sites remove esse controlador na exportação.
4. Confira as chaves do registro, o roteiro homônimo e a seção do [manual de modelos](sixm-v4/references/modelos.md). No roteiro use expectativas calculadas fora do código da página.
5. Regere o catálogo. Revise o diff das páginas e da tabela de cores. Use `--medir` quando uma mudança nos dez primeiros modelos exigir novas amostras de navegador. Atualize os exemplos de animação com `build-examples.mjs` quando mudar as receitas.
6. Confira a cópia exportada e o pacote. Se a alteração mudar a quantidade de modelos ou temas, trate isso como mudança explícita do catálogo. Atualize contagens, verificadores e documentação em conjunto.

```sh
node sixm-v4/scripts/sync-nucleo.mjs
node sixm-v4/scripts/build-galeria.mjs
node sixm-v4/scripts/sync-nucleo.mjs --conferir
node sixm-v4/scripts/build-galeria.mjs --conferir
node tools/testar.mjs
node tools/variantes.mjs
node tools/navegador.mjs
python3 tools/empacotar.py
```

## Trabalhar com vários agentes

Divida as áreas antes de editar. Um integrador cuida do registro, do manual, dos arquivos gerados e da revisão final. Quem cria o fluxo altera apenas a pasta e o roteiro do modelo. Quem implementa uma API mantém o contrato, clientes e testes alinhados. Um revisor independente usa a cópia como entregue, sem acesso prévio à conclusão do autor. O [mega prompt](MEGA-PROMPT.md) inclui um roteiro de revisão.

## Antes de propor uma alteração

- Descreva o problema, o comportamento esperado e a forma mais curta de reproduzi-lo.
- Liste os comandos executados. Indique ambiente, resultados, itens dispensados e o que ficou por testar.
- Para uma mudança visual, inclua capturas autorizadas em telas estreita e larga. Remova dados sensíveis de exemplos e evidências.
- Confira se os testes recusam um erro deliberado e continuam aceitando o caso válido.
- Preserve atribuições e licenças de recursos. Evite anexar arquivos de ambiente, credenciais, bancos de usuários ou históricos de navegação.
- Atualize o pacote de distribuição junto com a origem quando publicar uma versão.

O [guia de testes](docs/testes.md) explica os códigos de saída, o modo final e o que a automação cobre.
