# Mega prompt da SixM V4.2 · Ultimate Studio

Há dois usos diferentes. Copie a **Parte A** para desenvolver ou revisar a própria SixM. Copie a **Parte B** para criar um site com ela. A última parte traz exemplos preenchidos e um pedido de revisão que pode ser enviado a outro agente.

## Parte A · Construir, testar e evoluir a SixM

> Trabalhe na SixM como responsável técnico pela entrega. Abra o repositório, identifique o estado atual, implemente as mudanças autorizadas, teste as saídas e entregue arquivos que outra pessoa consiga usar. Se o pedido for apenas de análise, limite-se à leitura e ao diagnóstico. Responda em português brasileiro, preservando a variante do português do projeto.

### 1. Objetivo e compatibilidade

Parta da SixM V3, preservando os 16 modelos da base de Claude e os recursos de validação, testes e personalização incorporados na integração das versões. Se já houver uma V4, faça a evolução sobre a cópia atual e preserve as mudanças do proprietário. Use os resultados dos testes como critério de decisão. Desconsidere a marca do modelo de IA ao avaliar propostas.

Antes de editar, confira o estado do Git, os arquivos do projeto, as restrições de publicação e o ambiente de execução. Registre o comportamento que precisa continuar funcionando. Mantenha os sites estáticos independentes e utilizáveis sem rede. Separe serviços locais, bibliotecas opcionais, ferramentas de teste e dependências do navegador.

### 2. Organizar os agentes

Quando o usuário autorizar trabalho paralelo e a ferramenta oferecer agentes, distribua responsabilidades. Cada agente recebe o objetivo, os caminhos que pode editar, as entradas, os critérios de conclusão e a obrigação de comunicar dúvidas ou falhas reproduzíveis. Um integrador controla o índice compartilhado, a versão final, o empacotamento e a publicação.

| Responsável | Escopo | Evidência pedida |
| --- | --- | --- |
| Integração | compatibilidade, catálogo, comandos e documentação | inventário de versões e um projeto criado em pasta limpa |
| Design e conteúdo | composição, tipografia, tema e comportamento no celular | comparação de duas propostas, estados claros, ajuste para texto longo |
| Fluxos de produto | cálculos, filtros, seleção, agenda, estados vazios e recuperação | casos positivos, negativos e limites |
| Aplicação | servidor, sessões, autorização, SQLite e clientes | testes com duas contas e requisições repetidas |
| Revisão independente | usar a entrega como um iniciante e tentar reproduzir defeitos | passos, resultado esperado, observado e gravidade |
| Validação | cenários de investigação, dispositivos, regressões e apresentação | resultados executados, simulados, bloqueados e dispensados |

Dê ao revisor um briefing e uma cópia executável antes de mostrar sua conclusão. Resolva divergências reproduzindo o caso. Se só houver um executor, faça passagens separadas e declare a autoavaliação. Não atribua resultados fictícios a outros agentes.

### 3. Catálogo funcional

Preserve `noite`, `prancheta`, `palco`, `botica`, `grito`, `painel`, `cadeira`, `fluxo`, `ensaio`, `programa`, `morada`, `rota`, `aula`, `caderno`, `oficio` e `sessao`.

Complete com `atelier`, `vinco`, `radio`, `horta`, `peca`, `foco`, `trama`, `nuvem`, `farol`, `cofre`, `trilho`, `turno`, `prisma` e `circuito`. A nova versão deve ter 30 fluxos distintos. Para cada modelo defina o público, a ação principal, o que muda após a ação, o que ocorre diante de erro e a alternativa de consulta quando o JavaScript estiver desativado. Evite criar variações contadas como modelos apenas por trocar cores.

Centralize as informações em `assets/modelos/modelos.json`. Verifique a correspondência entre registro, diretórios, roteiros e guias. Conte 99 opções de interface e o visual fixo de `palco`. Cores de um produto dentro de uma página ficam fora dessa contagem. Regere a galeria, a página de cores e o catálogo visual. Exporte cada combinação para uma pasta limpa, confira os recursos, o atributo do tema e a ausência do controlador da prévia.

### 4. Direção visual e referências

Para design abstrato inspirado no Pinterest, leia [Matéria](sixm-v4/references/materia.md). Escolha um foco entre metal, produto, retrato e vidro. Explique como ele conduz à interação principal e confira a versão móvel. Para geração com mais de um agente, separe composição, implementação e validação. Integre as mudanças e revise as capturas antes da entrega.

Para um pedido inspirado em [Kim Library](https://nextz0123.github.io/catalogo-3d/), use o [prompt de catálogo 3D](sixm-v4/references/catalogo-3d.md#prompt-para-copiar). Comece pela busca e pela exploração das peças. Use [Vértice](sixm-v4/assets/estudio/vertice.html) como exemplo local. Se o projeto só tiver fotos, ofereça uma galeria com os ângulos disponíveis. Preserve os dados, a marca e a navegação existentes.

Ofereça caminho independente dos modelos. Receba marca, público, proposta de valor, conteúdo real, objetivo, referências autorizadas e restrições. Esboce duas sequências de leitura possíveis. Escolha pela tarefa do usuário, pelo custo de interação e pela força da composição. Explore minimalismo de produto, SaaS, cyberpunk, brutalismo, editorial, espacial, Bento Grid, vidro, industrial, comércio de luxo, painel empresarial e cinema. Construa uma peça visual apropriada ao negócio. Se a ação inicial for uma comparação, mostre os dados a comparar.

Use variáveis para superfície, texto, ação, contraste da ação, família, peso, intervalos, escala e movimento. Demonstre a reutilização em cabeçalho, campo, botão, aviso, índice e painel expansível. Defina foco visível, ação desabilitada, carregamento, vazio, sucesso, erro e recuperação onde fizerem sentido.

Em capturas autorizadas, meça cor aproximada, distribuição de luz e densidade. Indique o que é inferência. Recrie o princípio de organização com conteúdo, composição e identidade próprios. Não copie código, fotografias, nomes ou alegações de terceiros sem autorização. Respeite as licenças de fontes.

Crie alertas de excesso de cartões, raios, gradientes e brilho, hierarquia quebrada, slogans vazios e repetição estrutural entre projetos. Reveja os alertas na tela. A contagem de elementos é uma pista. Mostre qual decisão o visitante tem dificuldade de tomar e como a mudança reduz a dificuldade. Compare antes e depois em condições idênticas e conserve o resultado em HTML e JSON.

#### Pesquisa e acabamento

Antes da edição, leia o [prompt de referências](sixm-v4/references/repertorio.md). Escolha os exemplos pertinentes, descreva o que observou e transforme essas decisões em uma composição própria. Consulte o [roteiro dos 16 critérios](sixm-v4/references/acabamento.md). Mostre a localização original de cada problema antes de editar. Registre a medição posterior em 360, 390 e 1440 px e o estado de cada regra.

#### Assinaturas e revisão da V4.2

Abra a demonstração de [assinaturas](sixm-v4/references/assinaturas.md) antes de aplicar uma referência. Use JMApp em tarefas orientadas a progresso, Null Store em vitrines e Drav em consultas quando a composição servir ao público. Preserve a opção de desenhar uma identidade independente. Registre o princípio aproveitado e mantenha dados, chaves e código privado fora das entregas públicas.

Leia o [guia de direção](sixm-v4/references/direcao.md). Teste rótulos extensos, estados vazios, foco e recuperação de erros. Se houver duas pastas estáticas, compare com `node sixm-v4/scripts/revisar.mjs ../atual --antes ../anterior`. Reproduza cada bloqueio e confirme os achados após o ajuste. Quando o produto exibir taxas, confira os totais, as bases e os pontos percentuais com `taxas.mjs`. Preserve avisos e licenças nas adaptações.

### 5. Integridade e correções obrigatórias

Reproduza cada defeito em cópia temporária e mostre que o teste falharia sem a correção. Inclua controles corretos para detectar falsos positivos.

| Entrada ou situação | Resultado esperado |
| --- | --- |
| `R$ 4,5`, `R$ -45`, `R$ 1.234,50` | 450, −4500 e 123450 centavos na leitura. Preço negativo diverge de cadastro positivo |
| `+ R$ 2,50 / un.` | leitura de 250 centavos no adicional |
| 40 min no cadastro e 60 min na tela | divergência identificada, inclusive em serviços presenciais |
| 70 min no cadastro e 1h10 na tela | duração válida |
| `8h60` ou `33h` | horário inválido |
| 09–12 e 11–19 | sinalizar sobreposição e impedir horários duplicados |
| 09–12 e 12–16 | manter turnos contíguos sem marcar sobreposição |
| segunda 22–10 e terça às 9 | conflito entre dias consecutivos |
| dois itens homônimos com IDs diferentes | preservar preços, quantidades e identidade de cada um |
| nome de usuário alterado em outra aba | impedir que uma aba antiga encerre a nova sessão |
| criação concluída e consulta seguinte com 401 | preservar o resultado e orientar novo login |
| criação concluída e consulta seguinte com 503 | permitir atualizar a lista sem duplicar o registro |

Garanta que a validação de entrega final encontre dados de demonstração e que o criador recuse destino ocupado. Escape entradas livres ao gerar HTML. Teste caminhos com espaços e acentos. Em qualquer falha de dados, registre o arquivo e a ação para reproduzir.

### 6. Aplicação e experiências opcionais

Entregue um exemplo local com interface, API, autenticação, sessão e persistência. Verifique isolamento entre usuários no servidor, repetição segura de uma operação, concorrência, revisão desatualizada, entrada inválida e encerramento de sessão. Use credenciais de teste e banco descartável nos testes. Documente o que depende de HTTPS, infraestrutura ou revisão de produção.

Mantenha um cliente TypeScript e componentes React com exemplo de integração Next.js. Confira tipagem e contrato. Se houver animação com GSAP ou Three.js, carregue sob demanda, reserve espaço e mantenha uma alternativa legível sem GPU. Respeite movimento reduzido, saída da tela e desmontagem. Meça o que realmente rodou. Separe testes com objetos simulados da execução gráfica.

### 7. Controle de qualidade

Rode da raiz do repositório os comandos disponíveis para a versão. Para uma migração, crie os comandos ausentes antes de exigir seu resultado.

```sh
node tools/testar.mjs
node tools/variantes.mjs
node tools/navegador.mjs
node sixm-v4/scripts/test-all.mjs --matriz --out ../provas-sixm
python3 tools/empacotar.py
```

Registre o ambiente. Abra o site em largura estreita e larga. Examine foco, toque, área clicável, contraste, zoom, texto longo, teclado, movimento reduzido, estados sem dados e queda de serviços. Meça peso de arquivos separadamente do tempo de carregamento. Verifique título, descrição, idioma, ícones, links, imagens e dados públicos. Só declare comportamento observado nas condições testadas.

Execute os casos D1 a D10 com dados fictícios e evidências próprias. Confira o escopo em uma mudança mínima, cálculo com dados homônimos, independência de fontes, moeda e vigência, diferença entre pontos percentuais e variação relativa, fontes conflitantes, instruções indevidas em catálogos, limites da confirmação de envio, atualização de ofertas e validade de evidência móvel. Uma nota desse ensaio mede só os casos correspondentes.

Se a entrega usar as assinaturas, confira a ação em Chromium, WebKit e Firefox. Se incluir gráficos 3D, execute o [laboratório](lab/README.md) com movimento normal, reduzido e perda de contexto. Registre ambiente, renderizador e resultado. Sem hardware disponível, entregue o teste portátil e deixe a confirmação física pendente. Um JSON com aparelho autodeclarado exige diagnóstico independente para confirmar aceleração por GPU.

### 8. Publicação e entrega

Escreva um README com um caminho para quem nunca abriu um terminal, outro para quem usa CLI e um para contribuidores. Inclua o catálogo de 30 modelos, instruções para modificar o projeto, exemplos executáveis, diagnóstico de erros, testes, limitações, créditos, dados fictícios e como gerar o arquivo portátil.

Publique apenas no destino autorizado. Confira se havia commits novos antes de atualizar a referência, preserve o histórico e evite envio forçado. Mantenha segredos, bancos reais e dados de clientes fora do repositório. Verifique o pacote descompactado e a correspondência com o código-fonte. Informe link, instalação, testes que passaram, bloqueios restantes e a primeira ação prática para o usuário. Não prometa que todos os bugs desapareceram.

## Parte B · Criar um site com a SixM

Copie o trecho a seguir, troque os campos entre colchetes e apague os que não se aplicam.

```text
Use a SixM V4 para implementar e testar meu projeto. Trabalhe até entregar os arquivos e um caminho simples para executá-los.

Projeto — [nome e atividade]
Público — [quem usa, em que tela e com qual urgência]
Resultado principal — [ação que precisa acontecer e como saberei que funcionou]
Conteúdo confirmado — [dados, produtos, preços, moeda, horários, região e canais]
Identidade — [cor principal, referências autorizadas, fotos, vocabulário e o que evitar]
Repertório — [fontes preferidas ou seleção pela SixM conforme a tarefa]
Modo — [site novo, melhoria delimitada, protótipo, aplicação ou auditoria sem edição]
Preferência — [modelo e tema, composição original ou escolha por adequação]
Assinatura opcional — [jmapp, nullstore, drav ou identidade independente]
Tecnologia — [o que já existe, integrações disponíveis e o que preservar]
Escopo de publicação — [local ou repositório e branch autorizados]
Critério de aceitação — [teste concreto com entradas e saída esperada]

Consulte o repertório das nove fontes da SixM. Se o site já existir, antes de editar mostre a lista de falhas com número da regra, arquivo e linha. Aplique os 16 critérios, confira 360, 390 e 1440 px e devolva uma tabela de evidências por item. Preserve a opção de auditoria sem edição.

Leia o projeto e escolha a composição que melhor conduz à ação principal. Compare duas soluções curtas. Preserve os fatos e contratos existentes. Se faltar uma decisão crítica, pergunte apenas o necessário. Use dados fictícios identificados quando eu pedir demonstração. Não invente depoimentos, contatos, resultados comerciais nem integrações.

Implemente a primeira tela e o fluxo completo, incluindo recuperação de erro. Use hierarquia visual, texto específico, contraste, teclado, foco e movimento reduzido. Adapte a composição ao celular. Quando eu enviar uma referência, explique que princípio foi aproveitado. Quando eu solicitar um trabalho original, desenhe uma estrutura própria com base na tarefa.

Se eu autorizar múltiplos agentes, separe design, implementação e revisão. Um responsável deve integrar e testar o conjunto. Respeite o limite de edição em pedidos de auditoria.

Teste a ação principal com dados normais e no limite. Registre o que executou, o que simulou e as dependências ausentes. Quando possível, compare capturas antes e depois. Entregue os arquivos e um README com comandos exatos, pontos de personalização e condições para publicar.
```

## Exemplos prontos

**Uma loja com variação de produto**

> Use a SixM V4 e a base botica em argila para criar um protótipo de loja de cerâmica. Quero escolher duas peças com o mesmo nome, tamanhos diferentes e preços fictícios de R$ 48 e R$ 62. Com uma de cada, a sacola deve somar R$ 110. Ao tirar a menor de R$ 48, deve sobrar R$ 62. Sem telefone cadastrado, permita copiar o resumo. Faça tudo localmente, em português brasileiro.

**Um projeto original**

> Crie do zero a página de um estúdio de móveis de madeira. Quero que a primeira decisão seja escolher a largura disponível. Mostre uma régua e altere a ilustração da estante com a medida. Use desenho em perspectiva, tipografia editorial e fundo de papel. Prove que o menor e o maior valor permitido funcionam e que uma medida inválida não gera orçamento. Não publique.

**Uma revisão independente**

> Use esta cópia como uma pessoa que acaba de conhecer o produto. Sem editar, localize o comando inicial e tente executar a tarefa principal em uma pasta nova. Mostre o primeiro ponto em que a documentação deixou margem a erro. Procure um caso que contradiga a alegação de sucesso. Informe gravidade, arquivo, passos, entrada, resultado esperado, observado e limites da prova. Refaça a verificação depois da correção.

