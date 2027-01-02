# Assinaturas visuais

Abra a [demonstração de assinaturas](../assets/estudio/assinaturas.html) no navegador e use as setas do teclado no seletor. Os três exemplos trabalham com dados locais. O tema ativo pode ser escolhido com `?assinatura=jmapp`, `?assinatura=nullstore` ou `?assinatura=drav` ao final da URL. A página precisa de [sistema.css](../assets/estudio/sistema.css) e [assinaturas.css](../assets/estudio/assinaturas.css) na mesma pasta.

## Escolha pela ação

| Identificador | Quando usar | Elementos adaptados | Como conferir |
| --- | --- | --- | --- |
| `jmapp` | Organizar tarefas ou apresentar uma ferramenta | Fundo claro com variações de violeta, título de peso médio, explicação ao lado do painel | Marque as três tarefas, desmarque a primeira e confira se a pauta volta a apontar a etapa pendente. |
| `nullstore` | Comparar e escolher um produto digital | Violeta sobre fundo escuro pontilhado, ícones em pixels, preço destacado e família monoespaçada | Adicione o pacote pessoal. Escolha o de equipe sem confirmar. O subtotal deve permanecer em R$ 24. Troque o pacote e confira R$ 46. Retire o pacote. |
| `drav` | Dar destaque a uma consulta curta | Bloco central alinhado à esquerda, fundo escuro aquecido por âmbar, ilustração linear e texto de apoio de alto contraste | Mude a prioridade pelo teclado e verifique se a recomendação acompanha o valor selecionado. |

As referências vieram das interfaces JMApp, Null Store e Drav. O CSS, as ilustrações e os fluxos desta demonstração foram escritos para a SixM. Os exemplos não usam os servidores, cadastros, pagamentos ou modelos de IA dos projetos originais. Os três estilos são opções de personalização e ficam fora da soma de 100 visuais do catálogo.

## Aplicar em uma composição autoral

1. Gere o projeto como descrito no [Estúdio](estudio.md). Para o JMApp, comece pela direção `saas`. Para Null Store, experimente `loja`. Para Drav, experimente `minimal`.
2. Em uma cópia existente, leve `assinaturas.css` para o mesmo diretório de `sistema.css`. Carregue o arquivo após o tema e o sistema. Na abertura do `body` com a classe `sx`, adicione `data-assinatura`. Mantenha os demais atributos da página.
3. Ajuste conteúdo, ordem dos elementos e ilustração conforme a tarefa real. O atributo altera os estilos, mantendo os elementos, dados e eventos do projeto. Preserve a opção de voltar ao tema inicial removendo apenas o atributo.
4. Se usar um dos 30 modelos tradicionais, reaproveite os tokens nas variáveis locais e revise o contraste. Antes de importar estilos de `.sx` em um site existente, teste o efeito da cascata em uma cópia. Componentes com cores próprias podem depender de outras variáveis.

```html
<link rel="stylesheet" href="tema.css">
<link rel="stylesheet" href="sistema.css">
<link rel="stylesheet" href="assinaturas.css">
```

```html
<body class="sx" data-assinatura="jmapp" data-demo>
  <main class="quadro">
    <section class="sx-painel" aria-labelledby="pauta">
      <h1 id="pauta">Pauta da semana</h1>
      <p class="sx-nota">Confira os horários antes de publicar.</p>
      <details>
        <summary>Como conferir</summary>
        <p>Compare a data e o fuso de cada atividade com a agenda oficial.</p>
      </details>
    </section>
  </main>
</body>
```

## Adaptar a identidade

- `--fundo`, `--tinta` e `--apoio` controlam a página e a leitura. `--painel` e `--linha` definem a superfície de trabalho.
- `--acao` e `--sobre` formam o par de fundo e texto do botão. `--sinal` destaca o foco, as respostas e os títulos breves.
- `--corpo`, `--fonte`, `--peso`, `--tracking` e `--raio` refinam a tipografia e os cantos. As famílias preferidas dependem de instalação local e têm alternativas do sistema. Nenhuma fonte é baixada pela demonstração.
- `.sx-painel` reúne um grupo de controles. `.sx-ficha` distribui dois ou mais elementos em uma linha flexível. `.sx-nota` e `.sx-resposta` distinguem explicação e resultado. Use `role="status"` para mudanças importantes. As regras `.sx-lab` pertencem somente à demonstração.

Examine a cópia em largura estreita e larga. Confirme Tab, Shift+Tab, setas e Espaço, foco visível, zoom de 200%, estados de erro e o contraste sobre a parte mais clara e mais escura do fundo. A leitura de pares de cores sólidas não mede todos os pixels de um gradiente. Para comparar as capturas, siga [o guia visual](estudio.md).
