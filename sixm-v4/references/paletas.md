# Paletas

O catálogo oferece **100 visuais**. São 99 opções de interface para 29 modelos e uma composição fixa de `palco`. As cores do produto em `palco` ficam fora da soma.

Para ver aplicadas, abra `assets/galeria.html` (o site inteiro, pequeno e largo) ou `assets/paletas.html` (todas lado a lado).

## Usar

Escreva o atributo na tag de abertura `<html>`, sem mexer no `<!doctype html>` da linha de cima nem no `lang`:

```html
<!doctype html>
<html lang="pt-BR" data-palette="ocean">
```

- `noite` usa `data-palette`. Fundo, botões, céu, nuvens, peça 3D e cartões acompanham. Também dá para mudar um trecho: `<section data-palette="amber" class="night">`.
- Os outros usam `data-cores`. Sem o atributo, vale a cor padrão.
- Uma paleta por site. Trocar de cor a cada seção parece vários sites colados.

## Tabela

A tabela usa a amostra dos dez primeiros modelos e as variáveis CSS dos vinte adicionais. Para conferir as cores renderizadas, use os testes de navegador. Base diz como fica o topo do site: clara, escura ou de cor cheia. O contraste mínimo para texto comum é 4,5.

<!-- tabela:inicio (gerada por scripts/build-galeria.mjs, não edite à mão) -->
| Modelo | Atributo no `<html>` | Nome | Base | Fundo do topo | Título | Botão | Texto do botão | Destaque | Contraste do título | Contraste do botão |
|---|---|---|---|---|---|---|---|---|---|---|
| `noite` | `data-palette="violet"` | Violeta (padrão) | escura | `#0a0512` | `#f3effa` | `#7023f6` | `#ffffff` | `#ab7aff` | 17,8 | 6,4 |
| `noite` | `data-palette="ocean"` | Oceano | escura | `#050912` | `#eff3fb` | `#0f56e6` | `#ffffff` | `#7de3fc` | 17,9 | 6,0 |
| `noite` | `data-palette="aurora"` | Aurora boreal | escura | `#070512` | `#f1f0fa` | `#472ee5` | `#ffffff` | `#86f3d2` | 17,9 | 7,5 |
| `noite` | `data-palette="sunset"` | Pôr do sol | escura | `#11060a` | `#f9f0f4` | `#d3175c` | `#ffffff` | `#ffb87a` | 17,8 | 5,2 |
| `noite` | `data-palette="rose"` | Rosa | escura | `#11060d` | `#f9f1f6` | `#bf1d83` | `#ffffff` | `#fa809e` | 17,9 | 5,6 |
| `noite` | `data-palette="ruby"` | Rubi | escura | `#110607` | `#f9f0f1` | `#cf1729` | `#ffffff` | `#fc9b7d` | 17,8 | 5,5 |
| `noite` | `data-palette="emerald"` | Esmeralda | escura | `#06110c` | `#f1f9f5` | `#0b7a46` | `#ffffff` | `#8eeb9e` | 17,9 | 5,4 |
| `noite` | `data-palette="lagoon"` | Lagoa | escura | `#051012` | `#eff9fa` | `#077283` | `#ffffff` | `#88f2e0` | 18,0 | 5,6 |
| `noite` | `data-palette="amber"` | Âmbar | escura | `#100b07` | `#f8f5f1` | `#a24f07` | `#ffffff` | `#ffd77a` | 18,0 | 5,7 |
| `noite` | `data-palette="gold"` | Noite dourada | escura | `#0e0c0a` | `#f6f5f3` | `#875c12` | `#ffffff` | `#f3da86` | 17,9 | 5,9 |
| `noite` | `data-palette="graphite"` | Grafite | escura | `#0a0b0d` | `#f4f4f6` | `#555d6d` | `#ffffff` | `#adbdcd` | 17,9 | 6,6 |
| `noite` | `data-palette="neon"` | Neon | escura | `#100413` | `#f9effb` | `#b510d5` | `#ffffff` | `#7aedff` | 17,9 | 5,3 |
| `prancheta` | nenhum | Azul de projeto (padrão) | clara | `#f1f1ee` | `#111216` | `#1b36c4` | `#ffffff` | `#1b36c4` | 16,5 | 8,9 |
| `prancheta` | `data-cores="terra"` | Terra | clara | `#f1efea` | `#1a1511` | `#8a3b12` | `#ffffff` | `#8a3b12` | 15,8 | 7,7 |
| `prancheta` | `data-cores="mata"` | Mata | clara | `#eef1ec` | `#101612` | `#14603a` | `#ffffff` | `#14603a` | 16,1 | 7,6 |
| `botica` | nenhum | Sálvia (padrão) | clara | `#e6e8e0` | `#1d281f` | `#2c4a35` | `#ffffff` | `#2c4a35` | 12,3 | 9,8 |
| `botica` | `data-cores="argila"` | Argila | clara | `#ede5dd` | `#2b1d18` | `#6b3326` | `#ffffff` | `#6b3326` | 13,0 | 9,9 |
| `botica` | `data-cores="azul"` | Azul de louça | clara | `#e3e8ec` | `#17222c` | `#22405c` | `#ffffff` | `#22405c` | 13,1 | 10,7 |
| `grito` | nenhum | Açaí (padrão) | clara | `#ffd60a` | `#1c0530` | `#3b0a66` | `#ffffff` | `#3b0a66` | 13,4 | 14,8 |
| `grito` | `data-cores="morango"` | Morango | clara | `#ffc9d6` | `#33040f` | `#9d0f3b` | `#ffffff` | `#9d0f3b` | 12,5 | 8,2 |
| `grito` | `data-cores="limao"` | Limão | clara | `#c8f169` | `#08210f` | `#0d4d2f` | `#ffffff` | `#0d4d2f` | 13,2 | 9,9 |
| `painel` | nenhum | Verde (padrão) | clara | `#fbfcfc` | `#0f1715` | `#0b6b57` | `#ffffff` | `#0b6b57` | 17,7 | 6,5 |
| `painel` | `data-cores="indigo"` | Índigo | clara | `#fbfbfe` | `#12132b` | `#3a3fbf` | `#ffffff` | `#3a3fbf` | 17,6 | 7,9 |
| `painel` | `data-cores="grafite"` | Grafite escuro | clara | `#fbfbfb` | `#111317` | `#23262d` | `#ffffff` | `#23262d` | 18,0 | 15,1 |
| `cadeira` | nenhum | Letreiro (padrão) | escura | `#0f2340` | `#efece4` | `#b92a1e` | `#ffffff` | `#b92a1e` | 13,3 | 6,2 |
| `cadeira` | `data-cores="couro"` | Couro | escura | `#17130f` | `#f1eade` | `#83520a` | `#ffffff` | `#83520a` | 15,5 | 6,6 |
| `cadeira` | `data-cores="mata"` | Mata | escura | `#11332a` | `#eef0e8` | `#a03a10` | `#ffffff` | `#a03a10` | 11,9 | 6,8 |
| `fluxo` | nenhum | Grafite e lima (padrão) | escura | `#1b1f23` | `#f0f3f4` | `#c4f042` | `#161a08` | `#c4f042` | 14,9 | 13,4 |
| `fluxo` | `data-cores="papel"` | Papel | clara | `#eef1f2` | `#14191c` | `#0b5e58` | `#ffffff` | `#0b5e58` | 15,6 | 7,6 |
| `fluxo` | `data-cores="ardosia"` | Ardósia | escura | `#2a2d38` | `#f2f2f6` | `#f0c987` | `#241a08` | `#f0c987` | 12,3 | 10,9 |
| `ensaio` | nenhum | Cinza médio (padrão) | clara | `#d4d6d3` | `#16181a` | `#16181a` | `#f4f5f3` | `#16181a` | 12,2 | 16,3 |
| `ensaio` | `data-cores="camara"` | Câmara escura | escura | `#200e0d` | `#f8dfd8` | `#ff7a5f` | `#200e0d` | `#ff7a5f` | 14,6 | 7,3 |
| `ensaio` | `data-cores="neblina"` | Neblina | clara | `#eceff4` | `#1f2630` | `#2f4b6b` | `#ffffff` | `#2f4b6b` | 13,2 | 9,0 |
| `programa` | nenhum | Cartaz (padrão) | cor cheia | `#ff5a36` | `#16123a` | `#16123a` | `#ff5a36` | `#ff5a36` | 5,7 | 5,7 |
| `programa` | `data-cores="mangue"` | Mangue | cor cheia | `#0e5343` | `#e4f5d0` | `#e4f5d0` | `#0e5343` | `#0e5343` | 7,8 | 7,8 |
| `programa` | `data-cores="nevoa"` | Névoa | clara | `#c8ccd6` | `#1b1f2b` | `#1b1f2b` | `#c8ccd6` | `#dfe3ee` | 10,2 | 10,2 |
| `morada` | nenhum | Linho (padrão) | clara | `#f6f4ec` | `#242f28` | `#2c503b` | `#ffffff` | `#2c503b` | 12,6 | 9,1 |
| `morada` | `data-cores="barro"` | Barro | clara | `#f7ebdc` | `#34231d` | `#85351f` | `#ffffff` | `#85351f` | 12,7 | 8,3 |
| `morada` | `data-cores="ardosia"` | Ardósia | clara | `#eef1f4` | `#1a2531` | `#254e72` | `#ffffff` | `#254e72` | 13,7 | 8,7 |
| `rota` | nenhum | Floresta (padrão) | escura | `#102f2d` | `#f5f3d9` | `#e5f76c` | `#15312a` | `#e5f76c` | 12,8 | 11,9 |
| `rota` | `data-cores="neblina"` | Neblina | clara | `#e5f1ee` | `#123133` | `#185954` | `#ffffff` | `#185954` | 12,0 | 8,1 |
| `rota` | `data-cores="cobre"` | Cobre | escura | `#391f1a` | `#fcf1df` | `#ffbc7d` | `#311d11` | `#ffbc7d` | 13,6 | 9,7 |
| `aula` | nenhum | Caderno (padrão) | clara | `#f6efdb` | `#292526` | `#243d9d` | `#ffffff` | `#243d9d` | 13,2 | 9,4 |
| `aula` | `data-cores="menta"` | Menta | clara | `#e1f3ea` | `#12372e` | `#075b47` | `#ffffff` | `#075b47` | 11,3 | 8,1 |
| `aula` | `data-cores="ameixa"` | Ameixa | escura | `#292038` | `#fff5f4` | `#f3baef` | `#351734` | `#f3baef` | 14,4 | 9,9 |
| `caderno` | nenhum | Marfim (padrão) | clara | `#fcf7e9` | `#28221f` | `#a02f19` | `#ffffff` | `#a02f19` | 14,7 | 7,2 |
| `caderno` | `data-cores="tinta"` | Tinta | escura | `#151e2f` | `#f2eddd` | `#ffa27d` | `#37180a` | `#ffa27d` | 14,2 | 8,3 |
| `caderno` | `data-cores="folha"` | Folha | clara | `#eff3e8` | `#132c24` | `#25694b` | `#ffffff` | `#25694b` | 13,2 | 6,6 |
| `oficio` | nenhum | Laranja (padrão) | cor cheia | `#f36d39` | `#241e1b` | `#26206b` | `#ffffff` | `#26206b` | 5,5 | 14,0 |
| `oficio` | `data-cores="gelo"` | Gelo | clara | `#c2e0fa` | `#142134` | `#173a64` | `#ffffff` | `#173a64` | 11,8 | 11,5 |
| `oficio` | `data-cores="lima"` | Lima | clara | `#d0e968` | `#18251e` | `#203e26` | `#ffffff` | `#203e26` | 11,8 | 11,8 |
| `sessao` | nenhum | Órbita (padrão) | escura | `#100f19` | `#f8f5fb` | `#ffaf90` | `#25171b` | `#ffaf90` | 17,6 | 9,7 |
| `sessao` | `data-cores="azul"` | Azul | escura | `#0a1e2d` | `#ecfaff` | `#76e2fa` | `#08212d` | `#76e2fa` | 15,9 | 11,1 |
| `sessao` | `data-cores="veludo"` | Veludo | escura | `#301520` | `#ffeef3` | `#ffd15f` | `#301924` | `#ffd15f` | 15,0 | 11,3 |
| `atelier` | nenhum | Freijó (padrão) | clara | `#f4efe5` | `#332a22` | `#844022` | `#ffffff` | `#844022` | 12,3 | 7,7 |
| `atelier` | `data-cores="oliva"` | Oliva | clara | `#eeeeee` | `#213229` | `#304f39` | `#ffffff` | `#304f39` | 11,7 | 9,1 |
| `atelier` | `data-cores="lapis"` | Lápis | clara | `#f0f3f5` | `#202c48` | `#284a87` | `#ffffff` | `#284a87` | 12,4 | 8,7 |
| `atelier` | `data-cores="noite"` | Noite | escura | `#1e2529` | `#f9eddc` | `#e7b489` | `#1f2121` | `#e7b489` | 13,4 | 8,7 |
| `vinco` | nenhum | Carmim (padrão) | clara | `#f7ede9` | `#321b23` | `#921d39` | `#ffffff` | `#921d39` | 13,9 | 8,5 |
| `vinco` | `data-cores="lavanda"` | Lavanda | clara | `#ede9fa` | `#261936` | `#4d3289` | `#ffffff` | `#4d3289` | 13,8 | 9,8 |
| `vinco` | `data-cores="bosque"` | Bosque | clara | `#f0eddd` | `#1f3424` | `#1a513b` | `#ffffff` | `#1a513b` | 11,3 | 9,2 |
| `vinco` | `data-cores="editorial"` | Editorial | clara | `#f7f7f5` | `#1d1c1c` | `#212121` | `#ffffff` | `#212121` | 15,9 | 16,1 |
| `radio` | nenhum | Fósforo (padrão) | escura | `#161b16` | `#e5f0d7` | `#c3f168` | `#14200d` | `#c3f168` | 14,8 | 13,0 |
| `radio` | `data-cores="cobalto"` | Cobalto | escura | `#11172b` | `#f4f8ff` | `#8abfff` | `#091733` | `#8abfff` | 16,7 | 9,3 |
| `radio` | `data-cores="amora"` | Amora | escura | `#241525` | `#fee8f4` | `#f6aadd` | `#230b24` | `#f6aadd` | 14,9 | 10,2 |
| `horta` | nenhum | Folha (padrão) | clara | `#f6f3dd` | `#1e361f` | `#254f2e` | `#ffffff` | `#254f2e` | 11,7 | 9,4 |
| `horta` | `data-cores="figo"` | Figo | clara | `#fbf0e9` | `#44213e` | `#753453` | `#ffffff` | `#753453` | 12,2 | 8,9 |
| `horta` | `data-cores="caju"` | Caju | clara | `#fff4d9` | `#54290f` | `#92360c` | `#ffffff` | `#92360c` | 11,3 | 7,6 |
| `peca` | nenhum | Terracota (padrão) | clara | `#f1e8db` | `#2c211d` | `#843717` | `#ffffff` | `#843717` | 12,9 | 8,3 |
| `peca` | `data-cores="basalto"` | Basalto | escura | `#22201f` | `#f1ebe3` | `#eac6a0` | `#191514` | `#eac6a0` | 13,7 | 11,3 |
| `peca` | `data-cores="oceano"` | Oceano | clara | `#e6eee9` | `#152f35` | `#125761` | `#ffffff` | `#125761` | 11,9 | 8,2 |
| `foco` | nenhum | Prata (padrão) | escura | `#181919` | `#f1f0eb` | `#f5edca` | `#201f19` | `#f5edca` | 15,4 | 14,0 |
| `foco` | `data-cores="safira"` | Safira | escura | `#151932` | `#edf1ff` | `#aab7ff` | `#12162d` | `#aab7ff` | 15,3 | 9,3 |
| `foco` | `data-cores="bronze"` | Bronze | escura | `#231b19` | `#f6e9e2` | `#f3b996` | `#281818` | `#f3b996` | 14,2 | 9,9 |
| `trama` | nenhum | Planta (padrão) | clara | `#edf2fa` | `#182d4d` | `#164aa3` | `#ffffff` | `#164aa3` | 12,3 | 8,3 |
| `trama` | `data-cores="granito"` | Granito | clara | `#f4f3ef` | `#242720` | `#343931` | `#ffffff` | `#343931` | 13,6 | 11,8 |
| `trama` | `data-cores="salvia"` | Sálvia | clara | `#e8f2ed` | `#133931` | `#086053` | `#ffffff` | `#086053` | 11,1 | 7,5 |
| `nuvem` | nenhum | Aurora (padrão) | escura | `#0d1323` | `#eaf2ff` | `#72ead2` | `#0a2b27` | `#72ead2` | 16,4 | 10,4 |
| `nuvem` | `data-cores="bruma"` | Bruma | clara | `#f2f5fc` | `#152342` | `#384fa4` | `#ffffff` | `#384fa4` | 14,2 | 7,4 |
| `nuvem` | `data-cores="brasa"` | Brasa | escura | `#211419` | `#fff1e9` | `#ff9e78` | `#371a0a` | `#ff9e78` | 16,1 | 7,9 |
| `nuvem` | `data-cores="lago"` | Lago | escura | `#062732` | `#ecffff` | `#92dcff` | `#092433` | `#92dcff` | 15,1 | 10,6 |
| `farol` | nenhum | Maré (padrão) | clara | `#f1f7f3` | `#112f2d` | `#006854` | `#ffffff` | `#006854` | 13,2 | 6,8 |
| `farol` | `data-cores="luar"` | Luar | escura | `#10182b` | `#f3f2ff` | `#bbbcff` | `#141737` | `#bbbcff` | 16,0 | 9,7 |
| `farol` | `data-cores="cobalto"` | Cobalto | clara | `#f4f6ff` | `#101f48` | `#144bb6` | `#ffffff` | `#144bb6` | 14,8 | 7,7 |
| `cofre` | nenhum | Oficina (padrão) | clara | `#ece9df` | `#27251c` | `#8f340f` | `#ffffff` | `#8f340f` | 12,6 | 7,9 |
| `cofre` | `data-cores="forja"` | Forja | escura | `#271e18` | `#fff1de` | `#ffa765` | `#301b08` | `#ffa765` | 14,7 | 8,5 |
| `cofre` | `data-cores="frio"` | Frio | clara | `#edf0f5` | `#1f2c42` | `#264c87` | `#ffffff` | `#264c87` | 12,3 | 8,5 |
| `trilho` | nenhum | Veraneio (padrão) | clara | `#fff3da` | `#23253d` | `#a33312` | `#ffffff` | `#a33312` | 13,6 | 6,9 |
| `trilho` | `data-cores="bosque"` | Bosque | clara | `#e6efde` | `#222f21` | `#215839` | `#ffffff` | `#215839` | 11,9 | 8,3 |
| `trilho` | `data-cores="uva"` | Uva | clara | `#f8ecf1` | `#33223c` | `#763065` | `#ffffff` | `#763065` | 12,7 | 8,8 |
| `turno` | nenhum | Goiaba (padrão) | clara | `#faf0e9` | `#43222a` | `#962e46` | `#ffffff` | `#962e46` | 12,5 | 7,6 |
| `turno` | `data-cores="oceano"` | Oceano | clara | `#e8f3f6` | `#152d3e` | `#145771` | `#ffffff` | `#145771` | 12,6 | 8,0 |
| `turno` | `data-cores="terra"` | Terra | clara | `#f0ecdc` | `#2f3020` | `#695123` | `#ffffff` | `#695123` | 11,3 | 7,5 |
| `prisma` | nenhum | Giz (padrão) | clara | `#f6f5f2` | `#181822` | `#4436ab` | `#ffffff` | `#4436ab` | 16,2 | 8,9 |
| `prisma` | `data-cores="musgo"` | Musgo | clara | `#eaf0e6` | `#142e27` | `#265532` | `#ffffff` | `#265532` | 12,5 | 8,6 |
| `prisma` | `data-cores="ameixa"` | Ameixa | escura | `#2d1830` | `#fff4fa` | `#ffbaed` | `#341830` | `#ffbaed` | 15,2 | 10,2 |
| `circuito` | nenhum | Pulso (padrão) | escura | `#131615` | `#f6f9f4` | `#b8f655` | `#142504` | `#b8f655` | 17,1 | 12,6 |
| `circuito` | `data-cores="neve"` | Neve | clara | `#edf1f8` | `#151d33` | `#3342ac` | `#ffffff` | `#3342ac` | 14,8 | 8,3 |
| `circuito` | `data-cores="eclipse"` | Eclipse | escura | `#171326` | `#f5efff` | `#e6a0ff` | `#220c2f` | `#e6a0ff` | 16,1 | 9,3 |
<!-- tabela:fim -->

Os mesmos códigos servem para o logo, as redes e o material impresso do negócio.

## Escolher

| O negócio quer passar | Comece por |
|---|---|
| Tecnologia, novidade | `noite` em `violet` ou `aurora`; `fluxo` padrão |
| Confiança, sobriedade | `noite` em `ocean` ou `graphite`; `painel` em `grafite`; `ensaio` em `neblina` |
| Natureza, cuidado | `botica` padrão; `prancheta` em `mata`; `noite` em `emerald` |
| Calor, comida, festa | `grito` em qualquer uma; `noite` em `sunset` ou `ruby`; `programa` padrão |
| Tradição, ofício | `cadeira` em `couro`; `prancheta` em `terra`; `botica` em `argila` |
| Silêncio, para a foto falar | `ensaio` padrão ou `camara`; `noite` em `graphite` |

## Cor da marca

1. Descubra a cor principal do logo e onde ela tem contraste: 4,5 com o texto que vai por cima.
2. No `noite`, use o matiz dela em `--h` e o da segunda cor em `--h2`, copiando uma linha de `palettes.css` com nome novo.
3. Nos outros, copie uma linha `[data-cores="..."]` do começo do `<style>`, dê um nome novo e troque `--accent` primeiro. Onde houver `--on-accent`, ajuste junto: é o texto em cima do destaque.
4. Marca em preto e branco: `graphite` ou `gold` no `noite`, `grafite` no `painel`, padrão no `ensaio`.
5. Rode `scripts/check.mjs`. Ele mede o texto pintado e reprova o que ficar abaixo do mínimo.

## Criar uma paleta no noite

| Variável | O que muda | Faixa que funciona |
|---|---|---|
| `--h` | matiz principal (0 a 360) | 0 vermelho, 30 laranja, 150 verde, 190 turquesa, 220 azul, 262 violeta, 320 rosa |
| `--h2` | matiz da luz e dos detalhes | igual a `--h` (sóbrio) ou a 30 a 60 graus (vivo) |
| `--sat` | força da cor dos botões | 12% (cinza) a 95% |
| `--glow-sat` | força da luz | 24% a 100% |
| `--tint` | quanto o fundo puxa para a cor | 12% (quase preto) a 60% |
| `--l` / `--l-deep` | claridade do botão | violeta aguenta 55%/44%; azul 48%/38%; verde, turquesa, âmbar e dourado pedem 34%/27% ou menos |

Boas combinações: violeta com verde-menta (`aurora`), framboesa com laranja (`sunset`), azul com ciano (`ocean`). Evite `--h` e `--h2` em lados opostos com saturação alta nos dois (vermelho com verde): vibram e cansam.
