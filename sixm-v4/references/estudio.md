# Estúdio de criação e revisão

Use os comandos na raiz da SixM. Guarde cada projeto, captura, briefing de cliente e relatório em pasta externa. Consulte [os modelos](modelos.md) pelo fluxo que o visitante precisa completar. Quando a solução pedir uma composição inédita, parta do conteúdo.

## Escolher uma estrutura

1. Escreva a pergunta mais importante do visitante. Coloque no topo a resposta que ele consegue conferir. Uma calculadora deve mostrar as entradas e a unidade do resultado. Um portfólio pode começar pela obra e um seletor de projetos.
2. Desenhe duas ordens possíveis de leitura para 360, 390 e 1440 pixels. Compare o que a pessoa consegue fazer sem rolar, qual dado justifica a ação e qual estado muda com o primeiro toque. Evite transportar blocos de uma indústria para outra só porque o efeito é bonito.
3. Defina uma repetição funcional e uma quebra deliberada de ritmo. Uma grade é útil na comparação de produtos equivalentes. Um texto longo pede largura de leitura, títulos, links de localização e espaço.
4. Substitua promessas genéricas por ação e resultado verificáveis. Abra a tela mais cheia e a vazia. Se uma seção puder ser removida sem perda de informação, remova ou funde com outra.
5. Se o pedido exigir um trabalho do zero, crie marcação própria. O gerador abaixo só serve de ponto de partida. Ele produz um guia interativo com destino local, títulos, ilustração geométrica e itens expansíveis. Um checkout, reserva ou painel com sincronização precisa de implementação específica.

## Partir de um briefing

Copie [o exemplo de briefing](../assets/estudio/brief.json) para o projeto. Escreva marca, título, descrição, texto do link, seção e de 1 a 24 pares de pergunta e resposta. Escolha um identificador abaixo. O argumento opcional de direção prevalece sobre o JSON.

```sh
node scripts/original.mjs --listar
node scripts/original.mjs assets/estudio/brief.json ../oficina editorial
node scripts/original.mjs assets/estudio/brief.json ../oficina-b cinema
```

| Direção | Uso recomendado | Decisão de composição |
| --- | --- | --- |
| `minimal` · Apple minimalista | um produto com explicação breve | eixo central e grande área livre, sem elementos da marca de referência |
| `saas` · SaaS premium | recurso com demonstração | texto e demonstração no mesmo eixo |
| `cyber` · Cyberpunk | palco digital | contraste de luz e faixa tipográfica |
| `brutal` · Brutalismo moderno | chamadas diretas | letras compactas e bordas firmes |
| `editorial` · Luxo editorial | autor, estúdio, história | imagem primeiro no desktop e texto serifado |
| `orbital` · Tecnologia espacial | apresentação técnica | foco central e diagrama de órbitas |
| `bento` · Bento Grid | diferentes níveis de informação | uma área principal e duas de apoio |
| `vidro` · Glassmorphism | produto digital com camadas | superfície translúcida sobre base legível |
| `industrial` · Industrial futurista | ferramenta ou equipamento | grade de desenho, medidas, fonte monoespaçada |
| `loja` · E-commerce de luxo | peça de coleção | chamada curta e produto alinhado à esquerda, adicione venda se pedida |
| `dados` · Dashboard empresarial | perguntas e estados de um produto | índice lateral na tela larga |
| `cinema` · Portfólio cinematográfico | narrativa visual | faixa panorâmica e texto de apoio |

São doze direções, algumas compartilham a mesma estrutura. O catálogo de 100 visuais é contado à parte. Ao criar versões, compare em pelo menos dois tamanhos e descarte a composição que piorar o fluxo.

## Sistema visual e componentes

A saída contém `tema.css` e [sistema.css](../assets/estudio/sistema.css). Para reutilizar, carregue o tema antes da folha e aplique `class="sx"` a um contêiner. Use as variáveis de fundo, tinta, ação, texto sobre ação, família, peso, espaçamento entre letras e raio. Base de 4 px a 16 px por rem e intervalos de 8, 16, 24 e 40 px. O último espaço e os títulos usam escalas fluidas. Mantenha respiro, foco visível, nome acessível e fontes locais ou do sistema.

```html
<div class="sx">
  <div class="quadro">
    <div class="texto">
      <h2>Escolha o acabamento</h2>
      <label class="campo">Acabamento
        <select name="acabamento"><option>Fosco</option><option>Acetinado</option></select>
      </label>
      <a class="acao" href="#medidas">Consultar medidas</a>
      <details id="medidas"><summary>Medidas da peça</summary><p>Confira a ficha do produto.</p></details>
      <p class="aviso" role="status">Escolha uma opção para comparar.</p>
    </div>
  </div>
</div>
```

Use a biblioteca por partes. `.linha` distribui elementos de navegação, `.texto` compõe uma sequência, `.acao` indica a ação, `.campo` contém o controle e `.aviso` informa o estado. Adicione comportamento e dados da aplicação a mensagens dinâmicas. Para outros efeitos e componentes, veja [componentes](componentes.md), [cena opcional](cinema.md) e [cliente React e Next com API](aplicacao.md).

## Prévia e escolha da paleta

Abra `assets/galeria.html`, escolha o modelo e a cor, altere a letra, os cantos e a escala de base. A prévia transmite apenas opções predefinidas às duas telas. Copie a linha de criação exibida e aplique as regras sugeridas ao fim dos estilos do projeto, reconciliando a cascata em vez de manter regras duplicadas. A escala afeta medidas relativas. Unidades em px podem ficar iguais. O link de tamanho natural guarda a paleta. Os controles não reescrevem o site original. Se o navegador bloquear quadros de arquivos locais, sirva a pasta `assets` por um servidor local. A cópia pelo criador remove a rotina de prévia.

## Analisar uma referência e comparar mudanças

Observe agrupamento, densidade, eixo dominante, hierarquia, fluxo do olhar, texto sobre imagens e adaptação ao toque. Separe medidas de hipóteses. Registre o princípio a reaproveitar e o que deve ser desenhado de novo. Se só recebeu uma tela, a composição das outras larguras é uma proposta. Use imagens autorizadas e evite publicar capturas com dados pessoais.

```sh
node scripts/visual.mjs referencia ../referencia.png
node scripts/visual.mjs diferenca ../antes.png ../depois.png
node scripts/visual.mjs comparar ../oficina ../oficina-b ../comparacao
```

A leitura local aceita PNG de 8 bits RGB/RGBA sem entrelaçamento, até 50 MB e 20 megapixels. O primeiro comando identifica cores aproximadas e distribui luminosidade e bordas numa grade 3 × 3. O segundo mede a área alterada em imagens do mesmo tamanho. Fundo branco para transparência e tolerância de 16 níveis por canal.

O terceiro usa Playwright e um navegador instalado. Salva PNGs das primeiras telas em 390 × 844 e 1440 × 900, relatório HTML e JSON. A hora simulada e a sequência pseudoaleatória são mantidas para reduzir ruído. Pedidos externos são interceptados. Conteúdo remoto, animações ou fontes podem exigir outra validação. Compare as imagens e relate o que melhorou, o que regrediu e o que falta testar. Uma mudança em pixels não dá nota ao design.

## Auditar e documentar o projeto

```sh
node scripts/auditar.mjs ../oficina --comparar ../oficina-b
node scripts/auditar.mjs ../oficina --readme ../oficina/README.md
node scripts/check.mjs ../oficina --so estatico --out ../checagem
```

O auditor usa o índice HTML, as folhas locais e o tamanho dos arquivos. Sinaliza clichês, repetição, cartões, efeitos, rótulos, títulos e metadados. Com `--comparar` calcula a interseção dividida pela união de sequências de três elementos selecionados em `main`. Com menos de três sequências distintas em uma página, deixa a comparação sem valor. A partir de 75% pede revisão. Essa métrica ignora a posição final em tela e não prova cópia. O relatório separa falhas verificáveis de alertas. O README é uma primeira versão. Confira o que pode se tornar público e acrescente instruções de implantação específicas.

## Revisão de entrega

- Confira cada link, preço, prazo, ação e destino. Registre uma falha antes e o mesmo cenário depois. Sem internet ou sem navegador, identifique o teste bloqueado e continue os testes independentes.
- Teste a leitura por teclado, foco, zoom, movimento reduzido, rótulos, contraste e restauração de foco. Examine a tela estreita e o estado de erro. Peso em disco e auditoria estática não demonstram velocidade em campo ou acessibilidade completa.
- Quando houver autorização para agentes, divida escopos sem edição concorrente. Passe ao revisor um briefing e uma cópia executável. Peça evidência com arquivo, estado inicial, passos, esperado e observado. Confirme e corrija cada defeito reproduzível. Na ausência de revisor externo, identifique a autoavaliação. Não publique arquivos de clientes nem repositórios por conta própria.
- Para o catálogo, use [os testes](testes.md). Para o site do cliente, repita a validação em modo final depois de trocar o conteúdo de demonstração e registrar serviços externos ainda pendentes.
