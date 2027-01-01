# Como montar um site bonito

Bonito é o que deixa claro, em poucos segundos, o que se oferece e o que fazer em seguida. O efeito chama; a organização convence.

## Sumário

Um objetivo · Seções por tipo de negócio · Textos · Identidade · Letras · Espaços · Cores · Imagens · Celular · Velocidade · Ser encontrado · Botão de WhatsApp · Brasil e Portugal · Revisão final

## Um objetivo

Escolha a ação principal: chamar no WhatsApp, comprar, agendar, pedir orçamento, baixar. Ela aparece no topo, no menu e no fim, sempre com as mesmas palavras. Outras ações ficam com um botão discreto.

## Seções por tipo de negócio

Comece pela lista e tire o que não tiver conteúdo real.

| Negócio | Na ordem | Ação principal | Modelo |
|---|---|---|---|
| Barbearia, salão | agenda no topo, preços, onde e quando | solicitar horário | `cadeira` |
| Clínica, saúde | agenda, atendimentos, equipe, convênios | solicitar consulta | `cadeira`, sem o poste e com letra calma |
| Restaurante, lanchonete | topo, montar ou cardápio, horário e endereço | montar o pedido | `grito` |
| Loja | topo, produtos, como usar ou entregar, contato | colocar na sacola | `botica` |
| Produto único | produto, por dentro, cores, ficha | fazer pedido | `palco` |
| Aplicativo, sistema | topo, demonstração, recursos, planos, dúvidas | pedir acesso | `painel` |
| Automação, integração | regra que se testa, exemplos, como começa | testar e chamar | `fluxo` |
| Arquitetura, obra | topo, projetos, como trabalha, contato | ver os projetos | `prancheta` |
| Fotografia, arte, design | capa, obras, sobre, contato | ver as obras | `ensaio` |
| Festival, congresso, curso | datas, programação, lista, ingressos, como chegar | ver a programação | `programa` |
| Profissional liberal, agência, serviço digital | topo, o que faz, como funciona, contato | pedir orçamento | `noite` |

Em saúde e direito há regras próprias de publicidade do conselho de cada profissão: peça ao dono para conferir antes de publicar preços, resultados ou depoimentos.

## Textos

- Título: o que a pessoa ganha, em até 8 palavras. "Corte e barba sem fila" diz mais que "Bem-vindo ao nosso site".
- Linha de apoio: para quem, onde, desde quando (só se for verdade).
- Botão: o que acontece ao clicar. "Solicitar horário", se alguém ainda vai confirmar; "Agendar", só se a reserva fica feita. Nunca "Enviar".
- O mesmo nome do começo ao fim: quem clica em "Fazer pedido" lê depois "Pedido pronto", não "Compra concluída".
- Parágrafos de até 3 linhas. Frases curtas, voz ativa, sem jargão.

## Identidade

O modelo é o ponto de partida. O site tem de parecer do negócio, não do modelo.

1. **Marca.** Com logo, use o arquivo original em SVG ou PNG transparente, com altura de 28 a 40 px no menu e `alt` com o nome. Sem logo, o nome bem escrito na letra do título basta: não invente um símbolo e o apresente como marca.
2. **Ícone.** Troque `icone.svg`: a inicial ou o traço mais simples da marca, legível em 16 px. Teste sobre aba clara e escura. Um ícone vazio parece site inacabado.
3. **Cores.** Parta de uma paleta próxima da marca e ajuste (`paletas.md`). Ajuste também `theme-color`.
4. **Uma decisão só dele.** O elemento memorável do modelo vira algo do ofício: o poste vira a cadeira da clínica ou sai, o copo vira o prato. Trocar só a cor deixa dois clientes com o mesmo site.
5. **Imagem de compartilhamento.** 1200×630, com o nome e a promessa em letra grande, longe das bordas: alguns aplicativos cortam. Faça com uma captura do topo do próprio site ou com as letras e cores dele.

Teste: reduza a captura do topo para 200 px de largura, ao lado do modelo original, e depois em cinza. Se não der para distinguir sem ler o nome, falta identidade.

## Letras

- Duas famílias no máximo: uma para títulos, uma para texto. Cada modelo já traz as suas.
- Corpo de 16px ou mais; título do topo no tamanho da voz do modelo, sempre com `clamp()`: contido em `painel` e `botica`, enorme em `grito`, `cadeira` e `programa`. A palavra mais comprida tem de caber em 320 px.
- Linha de leitura com até 75 caracteres (`max-width: 36rem`).
- Confira se a letra tem os acentos do português e a licença permite uso em site.
- Onde houver `@font-face` "Reserva", acerte o `size-adjust` ao trocar a letra do título: divida a largura do título na letra nova pela largura em Arial. Sem isso o texto pula quando a fonte chega.
- Títulos com `text-wrap: balance`, para não sobrar uma palavra sozinha.
- Não escreva frases inteiras em maiúsculas.

## Espaços

- Trabalhe com múltiplos de 4px ou 8px.
- Entre seções, `clamp(4rem, 9vw, 7rem)`. Espaço sobrando é o que faz parecer caro.
- O que é do mesmo assunto fica perto; o que muda de assunto, longe.
- Largura máxima do conteúdo: 72rem.

## Cores

- Uma cor de destaque. Cerca de 60% fundo, 30% superfícies e texto, 10% destaque.
- A cor de destaque é para o que se clica. Se tudo brilha, nada é botão.
- Contraste mínimo de 4,5 para texto. O `check.mjs` mede os textos pintados na tela; sobre fotos e degradês, confira olhando.
- Aviso que muda depois de uma ação (total, falta de escolha, pedido pronto) vai num elemento com `role="status"` que já está na página, vazio. Se ele aparece junto com o texto, muitos leitores de tela não leem.
- Não dependa só da cor para avisar algo: junte texto ou ícone.

Veja `paletas.md`.

## Imagens

- Fotos reais do negócio valem mais que banco de imagens.
- Só use imagem que o dono tirou, comprou ou que tem licença livre. Não copie logo, foto ou texto de outro site.
- Salve em WebP, na largura em que aparecem (até 1600px). Mire em menos de 200 KB cada.
- Sempre `alt`, `width` e `height`. Abaixo da primeira tela, `loading="lazy"`.

```html
<img src="corte.webp" alt="Corte degradê feito na cadeira 1" width="800" height="1000" loading="lazy">
```

## Celular

Conte com muita visita pelo celular. Desenhe primeiro nele.

- Uma coluna, botão principal visível sem rolar.
- Alvos de toque com 44px ou mais, afastados entre si.
- Nada que só funcione com o mouse por cima.
- Confira também deitado (844×390): cabeçalho fixo e janelas podem tomar a tela toda.
- Teclado aberto: o campo e o botão continuam alcançáveis.
- A página nunca rola para o lado.

## Velocidade

- Sem bibliotecas grandes para efeitos que o CSS faz.
- Fontes dentro da pasta do site, com `font-display: swap`.
- Scripts com `defer`.
- Canvas e 3D param fora da tela.
- "Ficou mais rápido" só depois de medir antes e depois, no mesmo aparelho, rede e cache.

## Ser encontrado

```html
<title>Barbearia Exemplo, em Cidade | Corte e barba</title>
<meta name="description" content="Uma frase com o serviço, o bairro e como marcar.">
<meta property="og:title" content="Barbearia Exemplo">
<meta property="og:description" content="Corte e barba com hora marcada.">
<meta property="og:image" content="https://seu-endereco/capa.webp">
<link rel="icon" href="icone.svg" type="image/svg+xml">
```

`og:image` (1200×630) é a figura que aparece quando o link é enviado no WhatsApp; precisa do endereço completo.

## Botão de WhatsApp

```
https://wa.me/55DDDNUMERO?text=Ol%C3%A1!%20Quero%20solicitar%20um%20hor%C3%A1rio.
```

Só dígitos, com o código do país (55 no Brasil, 351 em Portugal). O número fica visível para qualquer visitante: confirme com o dono qual usar e aplique com `scripts/contato.mjs`.

O link abre a conversa com o texto pronto; a pessoa ainda precisa enviar e alguém precisa responder. Por isso a página diz "pedido", não "confirmado". Mensagem muito longa pode ser cortada: resuma os itens. Não peça documento, cartão, senha ou dado de saúde por ali.

## Brasil e Portugal

| | Brasil | Portugal |
|---|---|---|
| `lang` | `pt-BR` | `pt-PT` |
| `data-moeda` | `BRL` | `EUR` |
| `data-fuso` | `America/Sao_Paulo` ou o do estado | `Europe/Lisbon` |
| Vocabulário | celular, tela, contato, cadastro, sacola, equipe | telemóvel, ecrã, contacto, registo, saco, equipa |
| Construção | "Meu nome é", "não cabe mais", "estamos fazendo" | "O meu nome é", "já não cabe", "estamos a fazer" |

Metade do que a visita lê está no `<script>`: avisos, erros, nomes de botão e a mensagem do pedido. Ao mudar de variante ou de idioma, leia também essas frases. Com `lang="pt-PT"`, o verificador aponta as palavras do Brasil mais comuns, mas não substitui a leitura.

Mudar a moeda muda só o formato. O preço em euros quem dá é o negócio: não converta.

## Revisão final

- [ ] Em 5 segundos dá para saber o que é e o que fazer?
- [ ] Nada de texto, número, depoimento ou foto inventado?
- [ ] Todo link e botão leva a algum lugar certo?
- [ ] O que a página promete é o que ela faz (pedido, reserva, pagamento, demonstração)?
- [ ] Marca, ícone e cores são do negócio, e o topo não se confunde com o modelo?
- [ ] `check.mjs --final` passou, as capturas foram vistas e a interação principal foi clicada?
- [ ] Alguém abriu num celular de verdade? Tela simulada não substitui.
