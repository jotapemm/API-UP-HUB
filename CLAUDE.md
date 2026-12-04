# UP API HUB — como trabalhar neste projeto

Este arquivo existe para que uma sessão nova chegue com o mesmo jeito de
trabalhar que construímos aqui. Leia antes de mexer em qualquer coisa.

---

## Quem está do outro lado

João Pedro (JP) — está aprendendo enquanto constrói. Já sabe mais do que
pensa: escreveu sozinho o backend de autenticação, o canvas de pontos do
login, a gaveta em React e a triagem de chamados. Trava às vezes e já teve
um episódio de desânimo forte ("eu estudo estudo e no final não sei de
nada"). Quando isso acontecer, **não responda com perguntas socráticas** —
dê um apoio concreto: liste a evidência do que ele já fez, entregue o
código corrigido mostrando que a diferença era pequena, e quebre o próximo
passo em pedaços menores.

Fala português do Brasil, informal. Responda no mesmo registro.

## O modo de trabalho

**A divisão combinada em 01/10/2026:**

- **Assunto novo → juntos.** Você explica, passa o código, ele digita, e
  então você **mede o resultado**.
- **Repetição do que ele já domina → você faz.** Rota com guarda de sessão,
  vista por estado, formulário com três avisos, classe que o CSS anima.
  Refazer à mão o que já foi aprendido só gasta tempo dele.

Na dúvida sobre em qual lado algo cai, pergunte. E mesmo no que você fizer
sozinho, explique o que for novo antes de entregar.

O backlog atual, com essa marcação item a item, está em `SPRINT.md`.

**Ações mecânicas são suas:** git, consultas ao banco, subir/derrubar
servidor de teste, medições, builds quando pedido.

**Medir, nunca supor.** Esta é a regra que mais rendeu na sessão inteira.
Antes de afirmar que algo está quebrado, prove: `getComputedStyle`,
`getBoundingClientRect`, consultas diretas ao Postgres, `performance.now()`,
contagem de listeners, `netstat`. Mostre o número. Quando o teste der um
resultado estranho, **desconfie primeiro do teste** — isso aconteceu várias
vezes e sempre foi o teste. A causa mais frequente, medida em
01 e 02/10/2026: **painel do navegador escondido não gera quadro**, e sem
quadro `requestAnimationFrame` congela, transição de CSS não avança e o
canvas não repinta — o número fica parado e parece bug no código. Tirar um
screenshot força um quadro e destrava a medição.

**Prova exige antes e depois.** Uma medição só vale se existe comparação.

**Erre em voz alta.** Quando você estiver errado, diga diretamente, corrija,
e siga. Aconteceu várias vezes nesta sessão (o reinício automático do
Agendador, o cabeçalho do log que o redirecionamento apagava, a mensagem
apontando um arquivo que não existia). Registrar o erro no documento onde
ele mora é melhor que explicar de novo depois.

**Teste o caminho ruim.** Senha curta, campo vazio, servidor fora, duplo
Enter, sessão de outro usuário, SQL injection no parâmetro de ordenação.
Metade dos bugs encontrados aqui só apareceram assim.

**Limpe o que sujar.** Sessões e usuários criados para teste são apagados
no fim; dados do JP são restaurados ao estado original. Sempre.

---

## O que é o projeto

Hub interno da UP Recuperação Tributária: uma porta única para as
automações fiscais da empresa — hoje **onze** entradas no catálogo: API UP,
CONF, CTRL CRED, SHEETS, ICMS, FISCAL, BANCÁRIO, PDF, STATUS, EVENTOS e
QUESTOR HUB — com login, busca, chamados, triagem e chat.

**O QUESTOR HUB é a única entrada de outra natureza.** As outras dez
apontam para uma porta na máquina do JP (ou na Vercel). Ela aponta para
`http://127.0.0.1:8790/` — o computador **de quem clica** — porque o
Questor Hub roda instalado no PC de cada operador e escuta só em
`127.0.0.1` de propósito (está no README dele). Então "sem resposta" nela
não quer dizer serviço fora: quer dizer que aquela pessoa ainda não
instalou.

Instalado na máquina do JP em 03/12/2026, a partir de
`Z:\QUESTOR HUB\instalador` — a pasta que a descrição do card manda os
colegas usarem, e não o `dist` do repositório, para o `origem.txt` (e o
botão "Atualizar agora") ficar igual ao deles. Medido antes e depois:
porta 8790 fechada → `127.0.0.1:8790` **200**, e `DESKTOP-JFN7ELS:8790`
continua **000**, como o README promete. O instalador põe atalho na pasta
Inicializar do Windows: é a única peça do catálogo, fora o hub, que sobe
sozinha.

Para rodar o `instalar.bat` por script: `cmd.exe /c` com o **caminho
completo** entre aspas. Com o nome relativo (`/c instalar.bat` e
`-WorkingDirectory` na pasta) o cmd respondeu "não é reconhecido", embora
`cd` provasse que ele acordava na pasta certa e não houvesse AutoRun —
não sei explicar, só sei que o caminho completo funcionou na primeira.
E `Start-Process -FilePath <bat>` direto é o que trava (ver as
automações abaixo).
Usuários: ~30 operadores de escritório (fiscal, DP, contabilidade).

Automação só entra no catálogo se tiver **interface web**, porque o card do
hub é um link. As que são biblioteca ou linha de comando ficam de fora de
propósito (ver a varredura de 09/11/2026 no fim deste arquivo).

### Stack e lugares

| peça | onde |
|---|---|
| backend | FastAPI, `src/web/app.py` + `src/web/rotas/*.py` |
| banco | PostgreSQL `up_hub`, acesso via `psycopg` em `src/db.py` |
| login/cadastro | `src/web/static/entrar.html` — **vanilla, não migra** |
| app shell | React + TS + Vite em `frontend/`, build em `src/web/static/app/` |
| serviço | tarefa agendada chamando `iniciar-hub.ps1` (ver `INSTALAR-SERVICO.md`) |
| esquema | `src/esquema.sql` — descreve as 12 tabelas, recria o banco do zero |
| backup | `backup-banco.ps1`, tarefa "UP API HUB - backup do banco", 12:30 e 18:00 |
| porta | 8090 (dev do Vite: 5173, com proxy no `vite.config.ts`) |

### Tabelas

Doze: `setores`, `usuarios`, `sessoes`, `automacoes`, `chamados`,
`favoritos`, `uso`, `uso_eventos`, `conversas`, `participantes`,
`mensagens`, `contatos`.

(Esta linha dizia "Onze" e a tabela de cima dizia "8" — as duas estavam
velhas. Conferido em 03/12/2026 contra o banco: doze.)

**O esquema está em `src/esquema.sql`**, com um comentário por tabela
explicando por que cada uma é do jeito que é. Não é sistema de migração:
alterar tabela é `ALTER` na mão, e depois atualizar o arquivo. A
conferência é mecânica e dá para rodar sempre que mexer — criar um banco
vazio com o arquivo e comparar o `pg_dump --schema-only` dos dois tem que
dar diferença zero. Medido assim em 08/10/2026, 151 linhas, zero.

`uso` e `uso_eventos` estão **em produção desde 13/10/2026**. O JP obteve
a concordância do time e mandou ligar; antes disso a rota existia e
nenhuma automação chamava.

Quem grava hoje: **API-UP** (`POST /api/processar`) e **CONF**
(`POST /api/conferir`). A **CTRL CRED** tem o código, mas reporta ""
enquanto `UP_API_SECRET` não existir — sem SSO ela não tem sessão, logo
não tem e-mail. É o estado esperado, está comentado lá, e não é defeito.

Duas coisas que valem lembrar antes de mexer:

- o reporte sai do **endpoint**, não do worker. Quem roda o ciclo é
  subprocesso ou thread de fundo, onde não existe requisição nem sessão —
  o e-mail só existe no ponto de entrada. E **enfileirar já é usar**: o
  calendário mede uso, não sucesso
- o `evento_id` nasce **uma vez por execução aceita**, nunca na hora de
  reportar. Na API-UP é o `job["id"]` que ela já criava; nas outras duas é
  um `uuid4` gerado depois da trava de concorrência, então duplo clique
  conta uma vez só

Medido em 13/10/2026, ponta a ponta: o `evento_id` que caiu na tabela era
exatamente o `job_id` devolvido pela API-UP. E os logs das automações não
ganharam **uma linha sequer** sobre o hub — o JP pediu explicitamente que
fosse por baixo dos panos.

(A antecessora `acessos` foi derrubada em 06/10/2026: tinha nascido com
`PRIMARY KEY (usuario_id, automacao_id)`, sem o dia, e com essa chave
cabia uma linha por pessoa/automação na vida.)

### Chat — o que está de pé e o que falta (15/10/2026)

`conversas`, `participantes` e `mensagens` existem, e
`src/web/rotas/conversas.py` tem as rotas de pergunta-e-resposta **e o
empurrão ao vivo por SSE**. O backend do chat está completo; falta a
tela.

Decisões que não se leem no código:

- **`lido_ate` no participante**, em vez de uma tabela "fulano leu a
  mensagem X". Aquela seria uma linha por mensagem POR PESSOA; num grupo
  de dez, cada mensagem viraria dez linhas. Aqui é uma coluna, e não
  lidas = contar `id > lido_ate`
- **ordem pelo `id`, nunca pelo `criada_em`** — duas mensagens no mesmo
  milissegundo empatam no relógio, o IDENTITY não empata
- **404 para conversa que não é sua**, e não 403. Desvio consciente da
  convenção: 403 confirmaria que aquela conversa existe. Testado nas três
  rotas (ler, escrever, marcar lido)
- **conversa direta não duplica** graças a `pg_advisory_xact_lock(menor,
  maior)` do par. Sem ele, os dois lados abrindo ao mesmo tempo criariam
  duas conversas paralelas que nunca se encontram. Testado com 20
  chamadas simultâneas dos dois lados: 1 conversa
- **`LEFT JOIN LATERAL`** é o que dá a última mensagem de cada conversa
  numa consulta só. LATERAL é a licença para a subconsulta no `FROM`
  enxergar o `c.id` da linha de fora. Sem ela seriam ~600 idas ao banco
  por abertura de tela
- **`executemany` é do CURSOR, não da conexão** no psycopg3.
  `con.executemany(...)` estoura com `AttributeError`

### O SSE do chat (15/10/2026)

`GET /api/conversas/stream`, uma conexão por pessoa logada. Cinco coisas
que decidem o desenho:

- **o stream é por PESSOA, não por conversa.** Por conversa, abrir 5
  conversas seriam 5 conexões, e o navegador limita ~6 por origem em
  HTTP/1.1. Pior: o contador de não lidas só atualizaria nas conversas
  abertas. Assim o `POST` avisa **os participantes** daquela conversa —
  uma consulta a mais, e resolve os dois problemas
- **`def`, não `async def`.** O FastAPI roda função síncrona num pool de
  threads, e aí `fila.get(timeout=...)` pode bloquear à vontade. Com
  `async def` seria preciso `asyncio.Queue` e `await`, e todo o resto do
  hub é síncrono
- **a fila é o que deixa a thread dormir.** `fila.get(timeout=20)` não
  queima CPU perguntando "chegou?"; dorme até chegar ou estourar, e o
  estouro é o gancho do batimento
- **quem registra, desregistra — `try/finally`.** Mesma lição do `parar()`
  da trama, e aqui mais cara: fila esquecida no `_ouvintes` nunca mais é
  lida e todo `POST` seguinte escreve nela. Vazamento puro
- **avisar DEPOIS do commit.** O `_avisar(...)` fica FORA do
  `with conexao()`. De dentro, um rollback depois deixaria os colegas com
  mensagem que não existe no banco

O registro (`_ouvintes`) mora na **memória do processo**, e é por isso que
o hub precisa continuar com **um worker só**. Com `uvicorn --workers 2`
cada worker teria o seu dicionário e metade das pessoas não receberia
nada. A saída, nesse dia, é `LISTEN/NOTIFY` do Postgres, já instalado.

Medido em 15/10/2026: duas conexões abertas, mensagem na conversa direta
chega nas DUAS; mensagem em grupo de um só chega para UM (o controle de
acesso vale no fanout, não só na leitura); 2 batimentos em 46s com
`ESPERA=20`; e o registro volta a `{}` quando as abas fecham — a chave do
usuário some em vez de ficar `set` vazio.

### A tela do chat (19/10/2026)

Vista `conversas` em `frontend/src/Conversas.tsx`, alimentada pelo hook
`frontend/src/useChat.ts`. Mais `GET /api/pessoas`, que não existia e sem
a qual não há como escolher com quem falar.

Três coisas que decidem o desenho:

- **o `EventSource` vive no `App`, não na vista.** Na vista ele só
  existiria com o chat aberto, e o contador de não lidas — que foi a
  razão de o stream ser por pessoa — nunca subiria em outra tela. Medido:
  com o chat FECHADO e três mensagens chegando, o badge da gaveta foi a 3
- **a forma de função em todo `setState` dentro do `onmessage`.** O
  handler é criado UMA vez: as variáveis que ele enxerga são as do
  primeiro render, para sempre. `setConversas([...conversas, x])` usaria
  a lista de quando a conexão abriu, e cada mensagem apagaria o que
  chegou depois. Com `antes => ...` o React entrega a lista atual
- **`onopen` recarrega a lista.** O `EventSource` reconecta sozinho (por
  isso não há código de retentativa), mas cair significa que pode ter
  passado mensagem no intervalo

A mensagem enviada chega duas vezes — pela resposta do `POST` e pelo
stream. Os dois caminhos filtram por `id` antes de inserir.

Medido em 19/10/2026: mensagem enviada do navegador aparece; mensagem
mandada pelo outro usuário (via curl) aparece **sem recarregar**; o badge
zera ao abrir a conversa; e **seis idas e vindas entre vistas mantiveram
2 conexões na 8090**, ou seja, não acumula.

**Falta:** criar grupo pela tela (a rota aceita, a tela não oferece) — o
"+ Criar grupo" da gaveta segue desabilitado.

### Contatos, barra fixa e "Outros serviços" (03/12/2026)

Pedido do JP: barra lateral fixa estilo GitHub, dois atalhos no
cabeçalho, estados vazios com ícone, contatos com o suporte já salvo
para todos. Decisões que não se leem no código:

- **O suporte não mora na tabela `contatos`.** `GET /api/contatos`
  devolve duas listas: `suporte` (calculada agora, por `papel =
  'suporte'`) e `meus` (a agenda). Gravado, toda conta nova nasceria sem
  a linha e alguém teria que lembrar de inserir. Medido: conta criada
  na hora já vê o JP em "Suporte"
- **A agenda é mão única**, como salvar número no celular: A adiciona B
  e B não fica sabendo. Mesmo molde do `favoritos` (PUT idempotente,
  DELETE idempotente, 422 para si mesmo, 404 para inexistente OU
  desativado)
- **`automacoes.tipo` ('automacao' | 'servico')** tira o Questor HUB do
  setor TI e o põe em "Outros serviços". É dado: o próximo serviço entra
  com um UPDATE. O que é código é o `INSTALADORES` no `App.tsx` — o
  caminho do instalador, porque hoje só UM serviço tem instalador
- **Serviço não abre direto, abre uma página do hub** com "Abrir"
  (`127.0.0.1:8790`) e o caminho do instalador com botão de copiar.
  **Não existe site de download de propósito:** o instalador grava em
  `origem.txt` a pasta de onde rodou, e o "Atualizar agora" busca dali.
  Rodado de um zip baixado, a atualização morreria em silêncio
- **`linkDe(a)` no `App.tsx`** junta os atributos de link de automação.
  São cinco lugares que listam automação (gaveta, barra fixa, busca,
  recentes, cards do Perfil); com o desvio do serviço, cada um teria que
  repetir o `if`
- **A busca do cabeçalho é um botão**, não um segundo campo: leva à
  caixa do Início (atalho `/`, como no GitHub). O `input` que morava ali
  não tinha `value` nem `onChange` — dava para digitar e nada acontecia
- **Não detectar se o Questor está instalado.** Uma requisição da página
  do hub para `127.0.0.1` faz o Chrome recente pedir permissão de "rede
  local" a cada colega
- A barra fixa some abaixo de 1000px; lá o ☰ resolve. Os dois leem a
  mesma lista. A gaveta continua escurecendo o fundo; a barra fixa não
- **A barra fixa só existe no Início** (pedido do JP, mesmo dia). Nas
  outras vistas ela nem é montada, e o palco usa a largura toda —
  Perfil, Configurações e Conversas têm colunas próprias
- **Barra fixa e gaveta têm a MESMA largura (320px)**, porque
  `--trilho-w` é `var(--sidebar-w)`. O ☰ abre por cima da barra fixa e,
  iguais, a gaveta a cobre exatamente. Eram 264 e 288
- **A barra fixa é sólida (`--panel`), e vidro ali não funciona.** Eu
  troquei por `--vidro` + `blur(5px)` para igualar ao topbar e chamei de
  "moldura de vidro" — mas blur só aparece com algo ATRÁS para desfocar.
  No login é a trama; no Início o fundo é `rgb(0,0,0)` e a trama só
  existe no Perfil. Blur de preto é preto: na prática a barra só
  escureceu. Medi o valor do CSS, não o efeito na tela. Desfeito no
  mesmo dia, decisão do JP (opção A: sólida, e só no Início)
- **O `.btn-luz` mora no `base.css`**, não no `App.css`: o login usa o
  mesmo efeito desde 03/12. Quem escreve `--mx`/`--my` é o `BotaoLuz.tsx`
  no hub e o `entrar.js` no login; o CSS é um só. Antes disso o login
  nunca teve a luz — o componente e o CSS eram só do React. **Efeito
  colateral:** o hub agora depende de um arquivo de nome fixo para a
  luz, então quem tiver o `base.css` velho no cache vê o botão só
  ficando verde (ver o cache nas armadilhas)

Medido em 03/12/2026, com contas de teste (apagadas): a 1440×900 a
barra tem 320px e o palco começa no 320; gaveta aberta termina no mesmo
pixel 320 que a barra; nas outras seis vistas a barra não existe no DOM
e o palco tem 1440; nenhuma vista faz o documento rolar; o escurecido fica em
opacidade 0; duplo clique em "Adicionar" gravou UMA linha; duas
mensagens mandadas por curl viraram o badge "2" no cabeçalho **sem
recarregar**; a 375px o cabeçalho cabe em 375 (antes do conserto pedia
418 e empurrava o avatar para fora).

---

## Armadilhas desta máquina (todas custaram tempo real)

**"Mudei e não refletiu" tem três causas. Cheque nesta ordem:**

1. **O build falhou em silêncio.** `npm run build` roda `tsc -b` antes do
   `vite build`. Se o TS falha, o Vite nunca roda e a pasta de saída fica
   intacta — o site continua servindo a versão antiga, sem erro algum.
2. **Cache do navegador nos arquivos vanilla.** `entrar.js`, `app.js`,
   `base.css` têm nome fixo. Sintoma: stack trace apontando uma linha que
   já não existe. Ctrl+Shift+R.
3. **Cache do `app/index.html`.** O hash protege os bundles, mas o HTML que
   aponta para eles tem nome fixo e também cacheia.

**Por que o 2 e o 3 acontecem — medido em 03/12/2026.** O hub não manda
`Cache-Control` em resposta nenhuma (conferido com `curl -I`). Sem ele o
navegador chuta a validade da cópia: **10% da idade do arquivo**, contada
pelo `Last-Modified`. O `base.css` ficou de 05/10 a 03/12 sem mudar, logo
quem o baixou ganhou ~6 dias de cópia que o navegador usa **sem perguntar
ao servidor**. Medido no painel: `tema.js`, `entrar.css` e `app.js` com
`transferSize` 0. Foi assim que o JP não viu a luz do login, com o
servidor já entregando o arquivo novo.

**Consertado no mesmo dia** — a classe `Estatico` no `app.py` (escrita
pelo JP) herda o `StaticFiles` e põe `Cache-Control: no-cache` em todo
arquivo servido: o navegador guarda, mas pergunta toda vez se mudou.
Medido antes e depois do reinício: cabeçalho ausente → `no-cache` nos
estáticos; `base.css` com a etag → **304 com 0 bytes** de corpo (contra
19.087); API e 404 intactos; e no navegador os seis arquivos do login
passaram de 0 bytes (cópia às cegas) para 300 (a pergunta e o 304).

O cabeçalho **não alcança cópia guardada antes dele existir**: o
navegador nem pergunta, então nem vê o cabeçalho novo. Medido: logo
depois do reinício, `tema.js`, `entrar.css` e `app.js` ainda vinham com
0 bytes. Essas cópias saem com Ctrl+Shift+R ou vencendo sozinhas (dias).
No painel de navegador do Claude o atalho Ctrl+Shift+R **não recarrega**
(o tipo de navegação continuou `navigate`); lá o equivalente é
`fetch(url, {cache: 'reload'})` em cada arquivo.


**O `base.css` é LINKADO, nunca importado.** Ele já foi `import` dentro do
`main.tsx`, e isso criava duas cópias: o arquivo servido em `/css/base.css`
e outra assada dentro do bundle — mudar o arquivo não refletia no hub sem
build. Pior: o minificador do Vite (Lightning CSS) **reescrevia**
`light-dark()` num polyfill de `var()` cujo gatilho é
`@media (prefers-color-scheme)`, ou seja, a preferência do **sistema**. O
seletor de tema mexe em `color-scheme`, que o polyfill ignora — o login
funcionava e o hub não. As duas telas agora linkam o mesmo arquivo cru.
Medido em 01/10/2026.

**Caminho absoluto no `index.html` não se comporta igual nas duas pontas.**
Em DEV o Vite prefixa o `base` neles: `/js/tema.js` vira `/app/js/tema.js` e
dá 404. No build ele deixa como está. O `vite.config.ts` tem duas regras de
proxy (`/app/js` e `/app/css`) só para desfazer esse prefixo em dev.

**O hub não pode morrer por causa de script fora do bundle.** O `tema.js`
não é módulo e não entra no bundle; um 404 nele derrubava a aplicação
inteira em tela branca, porque `window.UPTema.ler()` estourava dentro de um
`useState`. Por isso `UPTema` é declarado **opcional** no `Window` e todo
uso leva `?.` — com o arquivo ausente o hub sobe sem seletor de tema, em vez
de não subir. Testado removendo o arquivo.

**`light-dark()` só funciona no `base.css`.** O `App.css` passa pelo
minificador do Vite, que converte `light-dark(a, b)` num polyfill
`var(--lightningcss-light, a) var(--lightningcss-dark, b)`. Essas variáveis
seriam definidas num `:root` gerado junto — mas o `base.css`, que as traria,
saiu do bundle. Resultado: declaração inválida e a propriedade cai no valor
inicial, **sem erro nenhum** (um `background` vira `transparent`). Dentro do
`App.css` o caminho é o `[data-tema]`. Medido em 06/10/2026, no calendário.

**`color-scheme` só resolve COR.** `light-dark()` serve `<color>` e mais
nada. Filtro, troca de imagem, estilo de borda — nada disso enxerga o tema.
Para esses casos o `tema.js` escreve um `data-tema` no `<html>`, e o CSS
se pendura nele. Esse atributo é a única razão de o `tema.js` precisar de
um listener de `matchMedia` — as cores não precisam.

**Linha de grid é `auto`, e `auto` cresce com o conteúdo.** O `.app` tem
`height: 100vh`, mas sem `grid-template-rows` a linha dele crescia até
caber a coluna mais alta: o `.main` media 935px numa tela de 900, o
documento ganhava rolagem, e focar um campo rolava a página levando o
cabeçalho junto. O conserto é `grid-template-rows: minmax(0, 1fr)` no
`.app` e no `.miolo` — "a altura que sobrar, nunca mais". Medido em
03/12/2026: 935 → 900, e cada coluna passou a rolar por dentro. Só
apareceu quando a barra fixa entrou; antes o palco tinha `min-height: 0`
direto no `.main` e mascarava.

**`http://DESKTOP-JFN7ELS` não é contexto seguro.** Só HTTPS e
`localhost`/`127.0.0.1` são, e fora deles o navegador nem cria
`navigator.clipboard` (entre outras APIs). Testar em `127.0.0.1` esconde
isso. Copiar para a área de transferência tenta três coisas em ordem:
API moderna → `execCommand('copy')` → texto selecionado + "aperte
Ctrl+C". O painel de navegador do Claude NEGA a API moderna ("Write
permission denied") mesmo em `127.0.0.1` — foi essa recusa que mostrou
que o código pulava direto para a terceira.

**No painel de navegador do Claude, a tecla `slash` chega VAZIA**
(`e.key === ''`). Para testar o atalho `/`, mande o caractere `/`.
Medido em 03/12/2026 com um ouvinte de teclado: parecia o atalho
quebrado e era o teste.

**O projeto mora num disco de rede** (`\\192.168.0.50\dados`, mapeado em
`Z:`). Consequências medidas: build de 15s virou 2min, o hub leva ~2min
para subir (imports pela rede), travas órfãs do git aparecem, e o disco
já encheu uma vez e derrubou tudo.

Em 03/12/2026 o `Z:` **sumiu no meio de uma sessão**: gravação com
`EUNKNOWN` no `stat`, e a sessão recusou rodar qualquer comando por ter
a pasta de trabalho no share. Voltou com 144 GB livres — não foi disco
cheio. A causa não foi medida.

Este arquivo dizia que **mover para `C:` era a pendência de maior
retorno**. Estava errado, e a medição de 07/10/2026 é o motivo:

```
banco:  C:/Program Files/PostgreSQL/17/data   (8,5 MB)
código: github.com/jotapemm/API-UP-HUB        (em dia)
```

O banco **nunca esteve no disco de rede** e o código **do hub** já tem
GitHub. Para o hub, mover compra velocidade de build e sossego com o git;
não compra sobrevivência. E tem custo real que a recomendação ignorava: as
pastas do projeto são visíveis aos colegas de onde estão, e tirar de lá
transforma o hub em responsabilidade de uma pessoa só.

Fica como **opcional**, decisão do JP, para quando o build incomodar.
O que a medição revelou de verdade era outra coisa: 8,5 MB de dados
insubstituíveis sem nenhuma cópia. Daí o `backup-banco.ps1`.

**Correção de 09/11/2026, e o erro é meu.** A frase que ficou aqui dizia
"no `Z:` não mora nada insubstituível". Eu medi o **hub** e generalizei
para o share inteiro. Varrendo os treze repositórios contra as pastas com
código, três projetos não têm repositório nenhum:

```
API PDF                  (porta 8800, entrada do catálogo desde 09/11)
API STATUS/API-STATUS    (porta 8110, entrada do catálogo)
API DE NF/UP-CONSULTANF  (CLI, fora do catálogo)
```

Mais o **QUESTOR HUB**, que tem `.git` inicializado, **zero commits** e
nenhum remote.

Duas dessas são entradas do catálogo — o hub depende de código que existe
num lugar só, num disco que já encheu e derrubou tudo uma vez. O
`backup-banco.ps1` não cobre: ele copia o banco, não código. Para essas,
mover para `C:` deixa de ser otimização de build e passa a importar; mas
o conserto de verdade é repositório, não lugar.

**Rota nova exige reiniciar o servidor.** O uvicorn lê o Python na subida.
Sintoma característico: **405 Method Not Allowed** (não 404), porque o
`mount("/")` apanha tudo e só aceita GET.

**Com a tarefa agendada ativa, não suba o hub à mão** — os dois brigam pela
porta 8090. Use `schtasks /end` + `/run`.

---

## Convenções que já estão de pé

**Banco:** `GENERATED ALWAYS AS IDENTITY`, `TEXT` (nunca `VARCHAR(n)`),
`TIMESTAMPTZ` (nunca `TIMESTAMP`), status como `TEXT` + `CHECK` (não enum,
porque remover valor de enum é doloroso), soft delete com booleano em tabelas
de *coisas* e nada disso em tabelas de *fatos*.
Valores que a máquina compara vão sem acento (`em_andamento`); a tela
traduz.

**`LEFT JOIN` é o padrão sempre que a coluna do join aceita nulo.** E o
filtro vai na condição do JOIN, não no `WHERE` — no `WHERE` ele transforma
o LEFT em INNER silenciosamente e some com linhas inteiras.

**Identidade vem da sessão, nunca do corpo.** Nenhuma rota aceita
`usuario_id`; o que não tem campo não tem como ser forjado. Vale também
para a única rota chamada por máquina (`POST /api/uso`): ela recebe
e-mail, não id, e a data sai do `current_date` do servidor.

**Rota chamada por máquina tem três regras próprias** (`POST /api/uso` é
a única até agora, 08/10/2026):

- a credencial é segredo compartilhado do `.env`, num cabeçalho. Não leva
  hash: hash protege senha de *pessoa*, porque pessoa reusa senha. O
  `.env` já é a fronteira de confiança, é onde a senha do banco mora
- comparação com `hmac.compare_digest`, nunca `==`. O `==` para no
  primeiro caractere diferente, e o tempo que ele gasta conta quantos
  você acertou. **E `compare_digest` com `str` só aceita ASCII** — um
  acento no cabeçalho vira `TypeError`, ou seja, 500. Daí o `.encode()`
  nos dois lados. Testado: com acento dá 401, não 500
- falha **fechada**. Sem o segredo no `.env`, a rota devolve 503 para
  todo mundo, inclusive para quem apresenta chave. Testado escondendo a
  variável e reiniciando: o hub sobe normal, só a rota recusa

**Códigos HTTP com significado único:**
- `401` = não sei quem você é → a tela manda pro login
- `403` = sei quem você é e você não pode
- `422` = o corpo que você mandou não serve (inclui "senha atual incorreta")

**`PUT` quando o formulário manda tudo; `PATCH` só com `model_fields_set`.**
Em JSON, "mandei null" e "não mandei" chegam iguais como `None`.

**Parâmetro que vira estrutura de SQL** (coluna, direção) nunca é
interpolado: vira chave de um dicionário fechado escrito no código. `%s`
só serve para valores.

**Frontend:** estado troca classe, o CSS anima. Nomes de classe sem acento.
Tudo que esconde visualmente (`opacity`, `transform`, `grid-template-rows:
0fr`) continua no Tab — use `inert` junto, sempre. O `base.css` é
compartilhado (hub + entrar.html); o `App.css` é só do React.

**Não prometa porta que não abre.** Item de menu que leva a `#`, mensagem
que anuncia tela inexistente, dica que descreve função que não existe —
tudo isso foi cortado de propósito ao longo da sessão.

---

## Linguagem visual

Tokens no `:root` do `base.css`. Fundo preto, verde `--brand: #00C48C`.
A logo PNG é **prateada** — o verde da marca é só CSS.

Regras assumidas:
- **Um elemento verde em movimento por tela.** O wordmark fica parado; quem
  brilha é o nome do usuário (classe `.brilho`, 6,5s linear).
- Vermelho = "você fez algo que não deu certo". Âmbar = "algo está errado e
  não foi você". Verde = marca e sucesso.
- Animação de abrir tem floreio; a de fechar sai da frente (mais rápida).
- `prefers-reduced-motion` desliga de verdade — e timer de JavaScript não
  obedece CSS, precisa checar `matchMedia` por conta.

---

## Pendências anotadas

**O corpo do hub está pronto.** O que sobra é de fora dele, ou é feature
nova. Em ordem de retorno:

- **Contas do hub para o time.** Medido em 09/10/2026: dos 9 e-mails
  cadastrados nas automações, **1** tem conta no hub. O reporte está
  ligado e funcionando desde 13/10, mas só pinta quadradinho de quem tem
  conta com **o mesmo e-mail** nos dois lados. Hoje isso é só o JP —
  então o gargalo do calendário deixou de ser técnico e virou cadastro.
- **Ligar o SSO (`UP_API_SECRET`)** — destrava o reporte da CTRL CRED,
  que hoje não tem sessão e por isso não reporta. Tem que ser **o mesmo
  valor nas três**, ele substitui o `session_secret.key` de cada uma, e
  todo mundo desloga de novo.
- **Dois projetos sem repositório**: `API STATUS/API-STATUS` e
  `API DE NF/UP-CONSULTANF`, mais o `QUESTOR HUB` com zero commits (era
  três em 09/11/2026; a `API PDF` saiu da lista — ver abaixo). **A STATUS
  é entrada do catálogo.** Não existe para onde commitar uma correção
  nela, e o backup não cobre código. É a pendência mais barata de
  resolver da lista: `git init` + repo no GitHub, como as outras já têm.

  **A `API PDF` foi para a Vercel em 04/12/2026** — repositório
  `github.com/jotapemm/API-PDF`, com `vercel.json`. A entrada `pdf` do
  catálogo (id 10) trocou `http://DESKTOP-JFN7ELS:8800` por
  `https://api-pdf-ten.vercel.app/`. Medido antes: a 8800 dava **000**
  (a local estava caída de novo) e a Vercel **200**, com o mesmo
  `<title>Imobilizado — UP PDF</title>` do `index.html` local. Depois:
  `/api/automacoes` devolve o link novo, e barra fixa e gaveta abrem a
  Vercel em aba nova. Com isso a PDF **deixa de depender desta máquina**
  — sai da lista de automações que caem (abaixo).
- **Tela de suporte** — uso por setor / por automação. O JP pediu
  explicitamente ("qual setor está menos capacitado"), e não existe. A
  tabela `uso` já tem o índice `(automacao_id, dia)` para essa pergunta.
  É a maior feature ainda não construída do hub.
- **As automações não são serviço — a pendência que mais reaparece.** As
  locais sobem por `.bat` em janela de console; nenhuma é tarefa agendada.
  Fecha a janela, cai. Reinicia a máquina, não volta. Só o hub tem gatilho
  de boot.

  O histórico medido, que é o argumento:

  | data | achadas fora do ar |
  |---|---|
  | 13/10/2026 | CONF, CTRL CRED (com 194h de uptime — não foi reinício) |
  | 23/10/2026 | fiscal, icms, status |
  | 27/10/2026 | fiscal, icms, status |
  | 09/11/2026 | fiscal, icms, status, **sheets** |
  | 18/11/2026 | fiscal, icms, status, sheets, **pdf** — e **o próprio hub** |
  | 03/12/2026 | fiscal, icms, status, pdf (o hub **voltou sozinho** no boot de 24/11) |
  | 04/12/2026 | a `pdf` saiu do problema: foi para a Vercel |

  Treze dias depois de eu subir as três em 27/10, as três estavam caídas
  de novo. Nove dias depois de subir as cinco em 09/11, as cinco estavam
  caídas de novo — desta vez com causa conhecida: o reinício de 14/11.
  Subir à mão não é conserto, é pausa.

  **E em 18/11 a lista passou a incluir o hub.** A tarefa agendada com
  gatilho de boot, que era o argumento ("só o hub tem"), falhou no
  primeiro reinício real — por um motivo que atinge igualmente qualquer
  tarefa que aponte para um script no share (ver a pendência do hub mais
  abaixo). Então copiar o desenho atual do hub para as outras nove
  copiaria o defeito junto: o lançador tem que estar em `C:`.

  Duas coisas aprendidas em 09/11/2026 ao subir as cinco:

  **Lentidão não é defeito.** Pelo disco de rede a `status` levou **199s**
  para abrir a porta, e a `pdf` 71s. Antes de concluir que uma automação
  está quebrada, espere 4 minutos: `Test-NetConnection` em laço até abrir,
  com `HasExited` no processo como saída para o caso de morte real.

  **`Start-Process -FilePath <bat>` pode ser cancelado pelo Windows** ("A
  operação foi cancelada pelo usuário", sem usuário nenhum envolvido).
  Aconteceu só com o `iniciar.bat` da STATUS, estando os outros quatro no
  mesmo share. Contornado chamando o `venv\Scripts\python.exe main.py`
  direto, com `-RedirectStandardError` — e foi o stderr redirecionado que
  provou que o uvicorn subia limpo.
- `config.js` da raiz (site da Vercel): `API_STATUS_URL` aponta para a
  porta **8010**, que é a da CONF. O banco do hub diz `8110`. Confirmado
  em 13/10/2026 — o comentário dentro do próprio arquivo já marca o
  conflito com um ⚠.
- **O hub não sobrevive a um reinício da máquina — medido em 18/11/2026,
  e a causa está provada.** O gatilho de boot funciona; quem falha é a
  leitura do script.

  A máquina reiniciou em 14/11 08:42. A tarefa disparou em 08:44:12 (o
  `Delay` é `PT1M`, bateu certinho) e terminou com `-196608`. O
  `historico.log` **não ganhou uma linha sequer** daquele dia — nem a
  primeira, que é a `Anotar "subindo"`.

  Qual falha dá qual código, medido em 18/11 rodando `powershell.exe
  -File` contra cada caso:

  | situação | exit code |
  |---|---|
  | UNC inacessível (arquivo não existe) | **-196608** |
  | host de rede inexistente | **-196608** |
  | script legível que estoura por dentro | `1` |
  | **a tarefa no boot de 14/11** | **-196608** |

  `-196608` é o PowerShell dizendo que **não conseguiu ler o arquivo**.
  Um minuto depois do boot, `\\192.168.0.50\dados` ainda não respondia.

  **Nenhum conserto dentro do `iniciar-hub.ps1` resolve isso**, e essa é
  a parte que engana: o supervisor é bom (escada de espera, janela de 10
  min, log por subida) e não chegou a rodar. O script mora no share que
  falta. O conserto tem que estar **fora** dele — um lançador em `C:`
  que espera o share aparecer e só então chama o script do `Z:`.

  É intermitente, o que explica por que passou despercebido: o boot de
  13/11 02:05 subiu normal e o hub ficou de pé até o reinício seguinte.
  E de novo em 24/11: boot 08:01:09, tarefa 08:02:23, resultado `0x41301`
  (rodando) — desta vez o share respondeu a tempo. Dois de três boots
  medidos deram certo; o lançador continua necessário pelo terceiro.

  **Estado em 03/12/2026:** `C:\UP-HUB` existe e está vazia — o
  `lancar-hub.ps1` foi entregue em 18/11 para o JP digitar e ainda não
  foi. A tarefa segue apontando direto para o script do share.

  **`Start-Process -FilePath <bat>` pode travar, não só ser cancelado.**
  Em 03/12 o da `fiscal` ficou parado sem retornar (aviso de segurança do
  Windows esperando clique, provavelmente — é o mesmo arquivo de rede).
  E parar o PowerShell travado **derrubou junto a `pdf`**, que tinha sido
  lançada por ele: o filho morre com a árvore. O caminho que nunca falhou
  é chamar `venv\Scripts\python.exe main.py` direto, com `-WindowStyle
  Hidden` e stderr redirecionado.
- `secure=True` no cookie quando entrar o túnel Cloudflare
- Mover o repositório para `C:` — **opcional**, não urgente (ver acima)
- **Criar grupo pela tela do chat** — a rota `POST /api/conversas` já
  aceita `nome` + `membros`, a tela só oferece conversa direta, e o
  "+ Criar grupo" da gaveta segue desabilitado de propósito
- **Setor vazio na gaveta** — decisão do JP. A gaveta (☰) lista todo
  setor e mostra "Em breve" nos vazios; a barra fixa esconde os vazios.
  Com o Questor indo para "Outros serviços" (03/12/2026), o TI ficou
  vazio e passou a aparecer como "Em breve" na gaveta, junto com
  Contabilidade e Financeiro
- Desabilitar o adaptador do VirtualBox (`DESKTOP-JFN7ELS` resolve para
  dois endereços; ~0,23s contra 0,02s por requisição)

Fechada em 09/11/2026:

- ~~A API PDF não estava no catálogo~~ — entrou como décima entrada
  (`pdf`, Fiscal, `ordem 4`, `http://DESKTOP-JFN7ELS:8800`). **As dez
  entradas abrem**, e esta é a primeira vez que o catálogo inteiro
  responde sem um único 000.

  **Varredura das 27 pastas do share contra as 9 entradas do catálogo.**
  Doze candidatas, e só UMA entrou. O critério foi `src/web` + porta +
  `uvicorn.run|FastAPI(|Flask(`:

  | pasta | o que é | entrou? |
  |---|---|---|
  | **API PDF** | FastAPI, porta 8800, `static/index.html` | **sim** |
  | QUESTOR HUB | o próprio README diz "Versão 0.1.1, esqueleto", e roda na máquina de cada usuário | não |
  | QUESTOR CORE | biblioteca ("cada automação instala o motor") | não |
  | API AVISOS | e-CAC + playwright, **zero** ocorrências de uvicorn/FastAPI/Flask | não |
  | API-ECD-CALC, UP-CONSULTANF | linha de comando, sem servidor | não |
  | API-BANK-ENTRY | já era o `bancario` (Vercel) | já estava |
  | CONFERENCIA-CONTAS, ECD-CONTAS, ICMS-ST, IRPJ-CSLL, PLANILHA IMPORTAÇÃO DP | **0 arquivos `.py`** — pastas de dados | não |

  **Automação sem interface web não vira entrada de catálogo**, porque o
  card é um link e CLI não tem link. Adicionar as outras onze seria
  prometer onze portas que não abrem. Para elas o caminho é outro — um
  botão que dispara, como o "Processar Agora" das que têm tela.

  Três coisas achadas no caminho:

  **O typo no nome da máquina é indistinguível de serviço fora.** O
  `INSERT` entrou com `DESKTOP-J7N7ELS` (o `F` virou `7`). Medido nos
  dois: `J7N7ELS` → **000** depois de 2,7s de espera seca; `JFN7ELS` →
  **200** em 0,33s. Mesma família do `https://` da `fiscal` em 27/10 — o
  card fica igual aos dois casos, e só a medição separa.

  **A API PDF escutava em `127.0.0.1`.** Com o endereço de volta nenhum
  colega alcança: o card abriria para quem está na máquina e para mais
  ninguém. Trocado para `0.0.0.0`, igual às outras. Medido depois:
  `DESKTOP-JFN7ELS:8800` → 200.

  **O `iniciar.bat` dela abria `localhost:8765` e o `app.py` dizia
  `PORTA = 8800`.** O lançador e o código discordavam, então o navegador
  abria numa porta vazia. Corrigido para 8800 nos dois.

  O caminho ruim dela já estava inteiro tratado, apesar de "feita às
  pressas": `.txt` → 400 com mensagem, PDF corrompido → 422 com o motivo
  do pypdf, sem arquivo → 422, `formato=exe` barrado pelo `pattern` do
  `Query`. Nenhum 500. O caminho BOM (extração real) não foi medido: não
  há PDF de exemplo na pasta, só o CSV já importado.

Fechadas em 07/10/2026:

- ~~Faxina de sessões vencidas~~ — virou parte do `backup-banco.ps1`, que
  limpa antes de copiar. 12 vencidas de 14 na primeira passada, e `DELETE 0`
  na segunda, provando que é idempotente
- ~~Esquema fora do banco~~ — `src/esquema.sql`, conferido com diferença zero
- ~~Dados sem backup~~ — dois destinos, com restauração testada: contagem
  igual nas 8 tabelas e os 12.904 bytes da foto sobrevivendo ao `bytea`
- ~~A rota que grava uso~~ — escrita em 08/10/2026 e testada no caminho
  ruim inteiro, **mas não ligada a nenhuma automação** (ver acima)

Fechadas em 27/10/2026:

- ~~`fiscal`, `icms` e `status` fora do ar~~ — subidas pelos `iniciar.bat`
  de cada uma. **As nove entradas do catálogo abrem**, contra 4 de 9 no
  começo do dia.

  Duas armadilhas achadas no caminho, as duas valem para as outras
  automações:

  **O `iniciar.bat` trata "a pasta venv existe" como "as dependências
  estão instaladas".** A `fiscal` tinha venv sem `fastapi`, e o bat nunca
  ia consertar sozinho, porque o `if not exist venv` dava falso. Sintoma:
  `ModuleNotFoundError` dentro do `uvicorn.run`, e a porta nunca abre.
  Conserto: `venv\Scripts\python -m pip install -r requirements.txt` na
  mão, no venv que já existe.

  **Esquema errado no catálogo é indistinguível de serviço fora.** A
  `fiscal` estava como `https://` e serve `http://` — não tem pasta
  `ssl`. Mesmo com o serviço no ar, o link dava "sem resposta". Medido
  nos dois esquemas na mesma porta: `https` → 000, `http` → 200.
  Corrigido para `http`. As únicas que de fato servem HTTPS são a
  `apiup` (tem `ssl/cert.pem`) e as duas da Vercel.

Fechada em 27/10/2026:

- ~~Catálogo apontando para `192.168.0.117`~~ — cinco automações (`conf`,
  `ctrl`, `fiscal`, `icms`, `status`) apontavam para um IP que **não
  responde em nada**. Trocado para `DESKTOP-JFN7ELS`, preservando esquema
  e porta de cada uma. Medido antes e depois: **4 de 9 portas abriam,
  agora 6 de 9**; `conf` e `ctrl` voltaram sem tocar no serviço, porque o
  serviço sempre esteve no ar e era o endereço que estava errado.

  **IP fixo no catálogo é o bug, não o `.117`.** Medido em três datas:
  `.149` (13/10), `.141` (23/10), `.153` (27/10) — DHCP no Wi-Fi. O nome
  acompanha sozinho; por isso `apiup` e `sheets`, que já usavam o nome,
  nunca quebraram. O próprio `cloudflare/DEPLOY.md` já dizia isso antes
  de o problema aparecer: "o IP local da máquina pode mudar à vontade que
  nada quebra".

  Fica anotado um efeito colateral: `DESKTOP-JFN7ELS` resolve para DOIS
  endereços, o da rede e o `192.168.56.1` do adaptador do VirtualBox.
  Não quebrou nada no teste, mas custa ~0,23s por requisição contra
  0,02s pelo IP. Desabilitar aquele adaptador limparia isso.

Fechadas em 09 e 13/10/2026 (fora deste repositório):

- ~~O token de sessão das automações não dizia QUEM~~ — era
  `<ts>.<nonce>.<assinatura>` nas três. O nome passou para dentro do
  payload assinado, em base64url (nome de usuário aceita ponto, e ponto é
  o separador do token). `_token_valido` virou `_quem`. As três
  commitadas e reiniciadas em 09/10/2026; todo mundo deslogou uma vez
- ~~O cliente do reporte~~ — `clientes/reporte_hub.py` neste repositório é
  a cópia canônica; a API-UP tem a dela em `src/utils/reporte_hub.py` e as
  três variáveis no `.env`. Importar não faz nada: medido, 0 threads e
  nenhuma saída
