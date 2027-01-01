# Seu primeiro site com a SixM

Vamos criar uma loja de cerâmica para testar uma sacola, sem enviar pedidos. Você vai sair com uma pasta independente e uma forma de conferir se uma alteração de preço está correta.

## 1. Conheça a loja sem instalar ferramentas

1. Na página inicial do repositório, baixe o código em **Code → Download ZIP**. Extraia o ZIP inteiro. Se preferir Git, use o comando de clonagem do [README](../README.md).
2. Abra a pasta `sixm-v4` e em seguida `assets`. Dê dois cliques em `galeria.html`. A visualização de código do GitHub mostra o texto do arquivo. O navegador local executa a página.
3. Escolha **botica** e a paleta **Argila**. Compare o topo da página no computador e no celular. Troque a letra dos títulos ou os cantos dos controles. O campo de CSS informa quais regras reproduzem o ajuste.
4. Abra a página em tamanho natural. Coloque um produto na sacola, aumente a quantidade e retire o item. A prévia pequena na galeria serve para comparar a aparência. A aba aberta é onde você testa os controles.

<details>
<summary>Veja a galeria e uma sacola com uma unidade de R$ 48</summary>

![Galeria em Chromium com prévias da composição](galeria.png)

![Sacola com um produto e total de R$ 48](botica.png)

</details>

Se uma prévia ficar vazia por restrição do navegador ao abrir arquivos locais, execute na raiz do repositório o comando abaixo. Abra [a galeria local](http://127.0.0.1:8000/galeria.html). Pare com Ctrl+C.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory sixm-v4/assets
```

No Windows, caso o Python esteja disponível pelo inicializador, substitua `python3` por `py`.

## 2. Crie uma cópia

**Sem terminal** — copie a pasta inteira `sixm-v4/assets/modelos/botica` para Documentos e renomeie para `minha-loja`. Abra o arquivo `index.html` em um editor de código. Na abertura de `<html>`, preserve o idioma e adicione `data-cores="argila"`. Se já existir esse atributo, altere só o valor. Abra `index.html` no navegador para ver o resultado.

**Com terminal** — abra o terminal na pasta que contém o README principal. Para as ferramentas e exemplos deste guia, use Node.js 24. Dentro do terminal, rode as linhas na ordem abaixo. Estes comandos já escolhem a cor e desativam o envio de exemplo.

```sh
node --version
node sixm-v4/scripts/criar.mjs botica ../minha-loja argila
node sixm-v4/scripts/contato.mjs ../minha-loja nenhum
```

O caminho `../minha-loja` fica ao lado do repositório. A pasta de destino deve ser nova. Use aspas se o caminho tiver espaços. Para recomeçar sem perder trabalho, use outro nome.

## 3. Transforme a demonstração

| Mudança | Onde começar | O que conferir |
| --- | --- | --- |
| Nome e identidade | título da aba, cabeçalho, rodapé, descrição, ícone e SVG | a marca antiga desapareceu inclusive da prévia de compartilhamento |
| Produtos | atributos e textos do HTML em cada `data-item` | cada produto tem ID distinto, nome, unidade e descrição correta |
| Preço | `data-centavos` e o preço escrito em `data-preco` | R$ 48 corresponde a `4800`. R$ 62 corresponde a `6200` |
| Paleta | `data-cores` na abertura de `<html>` e variáveis de cor | texto, controles, foco e estados continuam legíveis |
| Imagens | arquivos locais e descrições alternativas | os arquivos existem, estão autorizados e têm tamanho adequado |
| Contato | `contato.mjs` ou os pontos indicados no [guia de modelos](../sixm-v4/references/modelos.md#botica) | destino correto e mensagem revisada antes de qualquer envio |

Na **botica**, se alterar o preço só no atributo e deixar o texto antigo, quem navega sem JavaScript pode ver outro valor. Troque os dois. Nos modelos em que os dados vêm de JavaScript, revise a fonte indicada na seção do modelo e a alternativa de consulta em `data-static`.

Um bom teste usa duas peças de mesmo nome e IDs diferentes. Com uma de R$ 48 e outra de R$ 62, confira o total de **R$ 110**. Remova a de R$ 48. A de R$ 62 deve permanecer intacta. Esvazie a sacola e repita. Com `nenhum`, teste a cópia da mensagem. Se for usar um número real autorizado, passe o código do país, o DDD e o número com dígitos em lugar de `nenhum`. Esse dado ficará público. Abrir uma conversa só prepara a mensagem.

## 4. Confira e documente

```sh
node sixm-v4/scripts/check.mjs ../minha-loja --so estatico --out ../provas-loja
node sixm-v4/scripts/auditar.mjs ../minha-loja --readme ../minha-loja/README.md
```

A primeira linha examina os arquivos. A segunda identifica pontos de revisão e cria um README inicial. Se ele já existir, escolha outro nome. Complete a documentação com as instruções específicas da sua loja. No [guia de testes](testes.md), veja como habilitar o navegador.

Depois de substituir os dados fictícios e revisar o fluxo, retire o atributo `data-demo` do `body`. Rode o teste final. O modelo intacto deve ser recusado.

```sh
node sixm-v4/scripts/check.mjs ../minha-loja --final --out ../provas-loja-final
```

O resultado de uma ligação externa deve ser confirmado com o serviço de destino. Para venda com estoque, pedido persistente ou pagamento, implemente e valide a integração correspondente. O [Cais](../sixm-v4/references/aplicacao.md) demonstra contas e persistência de briefings.

## 5. Publique o projeto certo

Para hospedar um site estático, use o conteúdo de `minha-loja`. O `index.html` deve ficar na raiz servida. Preserve diretórios de fontes, ícones, CSS e JavaScript. Separe os relatórios das páginas públicas. Retire dados de teste, examine as permissões de uso e faça um último teste do link publicado em outro aparelho.

Volte ao [catálogo](catalogo.md) ou ao [README do projeto](../README.md).
