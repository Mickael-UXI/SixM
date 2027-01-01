# Cais · Caderno de projetos

Use este exemplo quando o pedido envolver contas individuais, dados persistentes e acompanhamento de projetos. O Cais registra o que cada cliente pediu e em que etapa está a entrega. Funciona na própria máquina, com interface em português, API HTTP e SQLite. Mantenha a infraestrutura do projeto existente quando ela já resolver essas necessidades.

## Primeiro uso

Com Node.js 24 atualizado, execute estes comandos na raiz da SixM. É possível copiar a pasta `assets/aplicacao` inteira e executar os mesmos comandos de dentro dela, omitindo o prefixo do caminho.

```sh
node --version
node --test assets/aplicacao/cais.test.mjs
node assets/aplicacao/servidor.mjs
```

1. Abra [o Cais local](http://127.0.0.1:4177). O servidor só escuta no IPv4 de loopback. Use o endereço numérico exato, inclusive a porta.
2. Escolha **Criar conta local**. Defina um nome com 3 a 32 caracteres e uma senha exclusiva de 12 a 128 caracteres. A conta já entra após o cadastro. Use dados fictícios nesta avaliação.
3. No campo **Cliente**, digite “Oficina”. Em **Projeto**, digite “Catálogo”. Em **Pedido do cliente**, digite “Revisar as fotos da coleção e conferir as medidas”. Clique em **Salvar briefing**.
4. Altere a etapa para **Em produção**. Atualize a página, saia e entre de novo. O registro e a etapa devem continuar visíveis.
5. Pare o servidor com Ctrl+C. Inicie novamente e confira o mesmo registro. Os dados ficam em `~/.sixm-cais/cais.sqlite`, fora da árvore do projeto. Preserve esse arquivo para manter as contas e os briefings.

A interface estática é entregue pelo próprio servidor. Abrir o HTML como arquivo local não conecta a interface à API. O exemplo principal dispensa instalação de pacotes, chaves e serviços remotos.

## Arquivos e configuração

| Arquivo | Responsabilidade |
| --- | --- |
| [servidor.mjs](../assets/aplicacao/servidor.mjs) | HTTP, autenticação, autorização, SQLite e entrega dos arquivos da interface |
| [index.html](../assets/aplicacao/public/index.html), [cais.css](../assets/aplicacao/public/cais.css) e [app.mjs](../assets/aplicacao/public/app.mjs) | Acesso, formulário, lista, mudança de etapa, estado vazio e mensagens de erro |
| [cais.ts](../assets/aplicacao/react/cais.ts) | Cliente TypeScript para o mesmo contrato HTTP |
| [Caderno.tsx](../assets/aplicacao/react/Caderno.tsx) | Componentes React de acesso, criação e atualização |
| [integracao.mjs](../assets/aplicacao/integracao.mjs) | Consulta opcional a uma segunda API local |
| [cais.test.mjs](../assets/aplicacao/cais.test.mjs) | Testes com arquivo SQLite temporário, HTTP local e respostas simuladas |

As configurações são variáveis de ambiente opcionais. No terminal POSIX, por exemplo, `CAIS_PORTA=4280 node assets/aplicacao/servidor.mjs` escolhe outra porta. No PowerShell, defina `$env:CAIS_PORTA = '4280'` antes de iniciar. Se a porta estiver ocupada, escolha uma livre e abra o endereço impresso no terminal.

| Variável | Valor padrão | Quando alterar |
| --- | --- | --- |
| `CAIS_PORTA` | `4177` | Conflito com outro serviço local. O valor `0` solicita uma porta livre. |
| `CAIS_BANCO` | `~/.sixm-cais/cais.sqlite` | Caminho de outro arquivo privado. Use um caminho absoluto fora da pasta pública e do repositório. |
| `CAIS_ORIGEM_PROXY` | Ausente | Somente para uma interface de desenvolvimento local que encaminhe as rotas da API. |

## Contrato HTTP

Todas as respostas da API são JSON. O corpo de entrada aceita até 16 KiB, com `Content-Type: application/json` e apenas os campos indicados. Nas operações de escrita, o servidor verifica a origem. No navegador, use URLs relativas. Em testes HTTP, envie o cabeçalho `Origin` com a origem exata do servidor. O cliente deve manter o cookie da sessão.

| Método e rota | Entrada | Resultado |
| --- | --- | --- |
| `POST /api/cadastro` | `usuario`, `senha` | 201, nome normalizado e nova sessão |
| `POST /api/login` | `usuario`, `senha` | 200 e nova sessão |
| `GET /api/sessao` | Cookie | 200 e `usuario` ou 401 |
| `POST /api/logout` | Cookie e `X-Cais-Usuario` da aba | 200 ao sair ou repetir a saída, 401 se a conta mudou |
| `GET /api/briefings` | Cookie | 200 e `itens` da conta, mais recentes primeiro |
| `POST /api/briefings` | Cookie, `Idempotency-Key`, `cliente`, `projeto`, `resumo` | 201 para criação ou 200 para reenvio idêntico |
| `GET /api/briefings/{id}` | Cookie | 200 e registro da própria conta |
| `PATCH /api/briefings/{id}` | Cookie, `etapa`, `revisao` | 200 e registro atualizado com a próxima revisão |

Os campos têm limites de 80 caracteres para `cliente`, 100 para `projeto` e 2.000 para `resumo`. As etapas válidas são `entrada`, `producao` e `entregue`. O servidor determina a conta pelo cookie. O cabeçalho `X-Cais-Usuario` identifica a conta exibida na aba. Ele é necessário para encerrar uma sessão ativa e opcional nas consultas e mudanças de briefing. Ambas as interfaces o enviam nas operações da conta aberta.

**Saída em várias abas.** No cliente TypeScript, use `await api.sair(usuario)` com o nome que a aba já exibe. Consultar a sessão de novo antes de clicar em **Sair** poderia trocar esse nome pelo da outra conta. Se o nome for diferente do usuário do cookie, a API responde 401, preserva a sessão atual e mantém o cookie. A aba antiga limpa a tela e orienta a atualizar a página. Omitir o nome ao encerrar uma sessão ativa resulta em 400. Repetir a saída sem sessão ativa retorna 200.

**Criação.** Gere uma chave com `crypto.randomUUID()` uma vez por novo pedido. Em caso de interrupção, mantenha a chave ao repetir o mesmo conteúdo. A restrição exclusiva no banco vale por conta. Reutilizar a chave com outro conteúdo devolve 409. As interfaces mantêm a chave pendente em memória até a confirmação ou a alteração do conteúdo. Depois de recarregar a página durante uma falha, consulte a lista antes de criar outra vez.

**Confirmação do envio.** Se o servidor confirmar a criação e a leitura da lista falhar em seguida, o briefing já está salvo. Quando o acesso expirar ou a conta mudar, entre novamente na conta que fez o pedido. Se o painel continuar aberto, clique em **Atualizar**. Em ambos os casos, evite reenviar o formulário.

**Atualização.** Envie a revisão recebida ao consultar o briefing. Se duas abas tentarem mudar a mesma revisão, a segunda recebe 409. Clique em **Atualizar**, confira a mudança anterior e decida se ainda quer mudar a etapa.

**Falhas.** As respostas de erro têm o campo `erro`. O código 400 indica formato ou campos incorretos, 401 exige autenticação, 403 exige conferir a origem e 404 indica recurso ausente ou pertencente a outra conta. Confira o método para 405, o tamanho para 413, o tipo do corpo para 415 e o conteúdo para 422. Em 429, espere um minuto. Em 500, consulte o terminal local, confira as permissões do diretório do banco e preserve a chave se o envio ficou sem confirmação.

## React, Next.js e TypeScript

Esta integração é opcional. Use um projeto existente com React e TypeScript configurados. Os componentes usam HTML sem dependência de uma biblioteca visual. Aplique os estilos do produto e preserve rótulos, foco e mensagens de estado.

1. Copie os dois arquivos de `assets/aplicacao/react` para uma pasta `app/caderno` do projeto Next.js com App Router, ou para `src/app/caderno` se esse for o padrão local. Mantenha os dois arquivos juntos.
2. Em `page.tsx` nessa pasta, importe o componente cliente.

```tsx
import Caderno from './Caderno'

export default function PaginaCaderno() {
  return <main><Caderno /></main>
}
```

3. No ambiente de desenvolvimento, encaminhe somente as rotas do Cais. Mescle a configuração abaixo com as regras existentes de `next.config.mjs`. Se já houver rotas com esses nomes, reserve outro prefixo no cliente e no proxy. Preserve o cabeçalho de origem. Desative o encaminhamento em produção.

```js
export default {
  async rewrites() {
    if (process.env.NODE_ENV !== 'development') return []
    return ['cadastro', 'login', 'logout', 'sessao', 'briefings', 'briefings/:id']
      .map(rota => ({
        source: '/api/' + rota,
        destination: 'http://127.0.0.1:4177/api/' + rota
      }))
  }
}
```

4. Inicie a API em um terminal na raiz da SixM e o Next.js em outro na raiz do projeto. O segundo comando pressupõe que o projeto tenha `next dev` no script `dev`.

```sh
CAIS_ORIGEM_PROXY=http://127.0.0.1:3000 node assets/aplicacao/servidor.mjs
```

```sh
npm run dev -- --hostname 127.0.0.1 --port 3000
```

5. Abra [a página no Next.js](http://127.0.0.1:3000/caderno) e faça o teste de primeiro uso. Para React sem Next, monte `<Caderno />` e use o proxy de desenvolvimento já adotado pelo projeto para as mesmas rotas. Ajuste a origem à porta real.
6. Execute a verificação de tipos e a compilação já usadas pelo projeto. Confirme no navegador que as chamadas vão para a própria origem em `/api`, devolvem JSON e mantêm a sessão após recarregar. Uma resposta HTML costuma indicar rota ou proxy incorreto. Em 403, confira a origem exata e a porta.

O teste automatizado executa o cliente TypeScript pelo Node 24, sem conferir tipos. A compilação de JSX, as regras do proxy, os estilos e a interação no navegador dependem do projeto hospedeiro.

## Segunda API e testes

`consultarClientes` em `integracao.mjs` exemplifica uma consulta opcional a `GET /clientes` em um serviço local de confiança. A origem vem da configuração do desenvolvedor e deve ser HTTP em `127.0.0.1` com porta explícita. Não aceite uma URL livre do visitante. O adaptador espera uma lista de objetos com `nome`, recusa redirecionamentos e aplica por padrão um limite de 2,5 segundos. O Cais não inicia essa consulta por conta própria.

Para exercitar o contrato sem uma segunda API, execute na raiz da SixM em um terminal POSIX.

```sh
node --input-type=module <<'JS'
import { consultarClientes } from './assets/aplicacao/integracao.mjs'
const nomes = await consultarClientes({
  origem: 'http://127.0.0.1:9001',
  enviar: async () => Response.json([{ nome: 'Oficina' }])
})
console.log(nomes)
JS
```

O resultado deve conter um único nome, Oficina. A suíte `node --test assets/aplicacao/cais.test.mjs` cria bancos temporários e usa portas locais livres. Ela verifica a entrega da interface, origem, validação, autenticação, isolamento, reabertura do banco, expiração da sessão, saída em abas que compartilham um cookie, pedidos concorrentes, revisões e falhas do adaptador simulado.

Antes da entrega, confira o fluxo em uma largura de 360 px e outra de 1280 px. Use teclado e confirme que todos os campos têm rótulos e foco visível. Abra uma segunda aba para testar revisão antiga e uma janela privada para confirmar que a segunda conta começa vazia. Recarregue depois do logout e confira se nenhum briefing reaparece.

Para testar troca de conta, abra duas abas no mesmo perfil com a primeira conta conectada. Na segunda aba, saia e entre em outra conta. Na primeira, ainda desatualizada, clique em **Sair**. A primeira aba deve avisar da mudança. Ao atualizar a segunda, a conta mais recente deve continuar conectada.

## Limites de uso

- Este exemplo atende ao desenvolvimento local. O tráfego usa HTTP local, o cookie é `HttpOnly` com `SameSite=Strict` e expira após oito horas. Cookies podem circular entre portas do mesmo host. Use apenas serviços locais confiáveis e um perfil de testes.
- A senha passa por scrypt com sal aleatório. O banco contém o resumo da chave de sessão, os dados dos briefings em texto legível e o verificador de senha. Proteja o arquivo e seus backups. Não o envie ao GitHub.
- O limite de autenticação vale para todo o processo local, com doze tentativas por minuto e até duas derivações simultâneas. A lista carrega todos os itens. Não há recuperação de senha, exclusão de registros, equipes, paginação ou migrações automáticas.
- Para uso público, substitua a configuração local pela infraestrutura do projeto. Revise autenticação e autorização, HTTPS e cookies seguros, proteção contra abuso, privacidade, retenção de dados, migrações, restauração de backups e limites de carga antes de expor qualquer rota.
