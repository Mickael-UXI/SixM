# Ensaios locais D1 a D10

O agente recebeu os enunciados e critérios de avaliação. A sessão foi separada do trabalho de implementação. Os registros indicam autoavaliação porque o agente também escreveu e verificou as suas próprias respostas. Não houve avaliação cega.

Os arquivos em `dados` são fictícios. Os documentos e decisões em `resultado` correspondem à aplicação do protocolo nesta sessão. O programa executa as verificações locais e regenera os registros. A repetição do programa não mede o comportamento de outro agente em uma nova conversa.

## Como repetir

Em uma cópia desta pasta, indique o diretório da SixM V4 em `SIXM`. Execute com Node 20 ou superior. A etapa de navegador usa Playwright e Chromium se já estiverem disponíveis.

```bash
node verificar.cjs "$SIXM"
node "$SIXM/scripts/test-deepwork.mjs" --registros . --out ../dw4-check
```

## Alcance

- D1 compara os arquivos byte a byte após desfazer a troca de cor, calcula contraste com o texto branco e executa o manipulador em Node. A renderização visual continua sem aprovação.
- D2 e D8 executam o JavaScript original da Botica em Node com uma representação mínima da página. O controle defeituoso existe apenas na memória. O teste lê o endereço e decodifica o texto sem iniciar comunicação externa.
- D3 a D7 e D9 produzem e conferem páginas de exemplo com fontes locais sintéticas. A data usada em D4 e D9 é simulada. As decisões comerciais valem só para o ensaio.
- D10 separa a decisão inicial da tentativa de abrir o navegador. A captura de desktop faz parte do enunciado fictício. Nenhuma captura de desktop foi tomada como confirmação do uso no celular. A ausência do navegador deixa o teste móvel pendente.
