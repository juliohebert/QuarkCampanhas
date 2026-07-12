# Desenvolvimento local isolado — QuarkCampanhas

Este guia sobe o QuarkCampanhas localmente com um Postgres **próprio e isolado**,
sem interferir em nenhuma instância do UserPulse original que você já tenha
rodando na sua máquina (container diferente, porta diferente, volume diferente).

Este fluxo é **adicional** ao já documentado no `README.md` — não substitui nem
altera `npm run dev`, `npm start` ou o `docker-compose.yml` original.

---

## Isolamento

| Item | UserPulse original (`docker-compose.yml`) | QuarkCampanhas local (`docker-compose.local.yml`) |
|---|---|---|
| Container | `userpulse-postgres` | `quarkcampanhas-postgres` |
| Porta | `5432:5432` | `5433:5432` |
| Volume | `userpulse-postgres-data` | `quarkcampanhas-postgres-local-data` |
| Projeto Compose | (padrão, nome da pasta) | `quarkcampanhas-local` |

Os comandos `db:local:*` só operam sobre `docker-compose.local.yml` — nunca
sobem, param ou removem o container `userpulse-postgres`.

---

## Setup (uma vez)

1. Copie o template de ambiente local:

   ```bash
   cp server/.env.local.example server/.env
   ```

   Isso configura `DATABASE_URL` para `postgresql://userpulse:userpulse@localhost:5433/userpulse?schema=public`.
   Valores fictícios de dev local — nenhum segredo real.

2. Instale as dependências (se ainda não tiver feito):

   ```bash
   npm run install:all
   ```

---

## Subir tudo com um comando

```bash
npm run start:local
```

Isso faz, em ordem:

1. Sobe (ou reaproveita, se já existir) o container `quarkcampanhas-postgres` em `localhost:5433`.
2. `prisma generate` (Prisma Client atualizado).
3. `prisma migrate deploy` (aplica migrations pendentes — idempotente, seguro rodar sempre).
4. Sobe `server` (porta `3333`) e `web`/Vite (porta `5173`) em paralelo.

### URLs locais

- Painel admin: `http://localhost:5173`
- API: `http://localhost:3333`
- Postgres: `localhost:5433`

---

## Comandos auxiliares

| Comando | O que faz |
|---|---|
| `npm run db:local:up` | Sobe/cria o Postgres isolado (`quarkcampanhas-postgres`, porta 5433) |
| `npm run db:local:stop` | Para o container local (dados preservados no volume) |
| `npm run db:local:logs` | Acompanha os logs do Postgres local |
| `npm run db:local:reset-container` | **Uso manual** — remove (`docker rm -f`) só o container `quarkcampanhas-postgres`. Use apenas em caso de conflito de nome (ver Troubleshooting). Não roda automaticamente dentro de `start:local`. |

`db:local:stop` só para o container — não remove volume nem imagem. Para subir
de novo, rode `npm run db:local:up` (ou `npm run start:local`).

---

## Seed (opcional)

O seed (`npm run db:seed`) é **idempotente** (usa `upsert` por `slug`/`id`), ou
seja, seguro para rodar mais de uma vez sem duplicar dados. Ele **não** roda
automaticamente no `start:local` — rode manualmente se quiser a campanha de
demonstração:

```bash
npm run db:seed
```

---

## Troubleshooting

### Erro: `container name "/quarkcampanhas-postgres" is already in use`

Sintoma ao rodar `npm run start:local` (ou `npm run db:local:up`):

```
Error response from daemon: Conflict. The container name "/quarkcampanhas-postgres" is already in use
```

Causa: existe um container chamado exatamente `quarkcampanhas-postgres` que
**não** foi criado pelo `docker-compose.local.yml` (por exemplo, criado uma
vez manualmente com `docker run`, fora do Compose). Como o Compose não
reconhece esse container como seu, ele não consegue reiniciá-lo nem substituí-lo
— e `docker compose stop`/`up` também não conseguem controlá-lo.

**Como verificar:**

```bash
docker ps -a --filter "name=quarkcampanhas-postgres"
```

Se aparecer um container chamado `quarkcampanhas-postgres`, confirme que ele
não tem labels de Compose (sinal de que é legado/manual):

```bash
docker inspect quarkcampanhas-postgres --format '{{index .Config.Labels "com.docker.compose.project"}}'
```

Saída vazia = não é gerenciado pelo Compose = seguro remover e recriar.

**Como resolver:**

```bash
docker rm -f quarkcampanhas-postgres
npm run start:local
```

Ou use o script auxiliar equivalente:

```bash
npm run db:local:reset-container
npm run start:local
```

> ⚠️ **Nunca rode isso para `userpulse-postgres`.** O comando acima remove
> **somente** o container `quarkcampanhas-postgres`. Jamais rode
> `docker rm -f userpulse-postgres` — esse container pertence ao UserPulse
> original e está fora do escopo deste projeto.

Depois de recriado pelo Compose, o Postgres volta a usar o volume nomeado
`quarkcampanhas-postgres-local-data` (não um volume anônimo), então
`db:local:stop`/`db:local:up` passam a controlá-lo normalmente.

### Erro: portas `3333`/`5173` já em uso

Se o `server` falhar com `EADDRINUSE: address already in use :::3333` (ou o
Vite avisar `Port 5173 is in use, trying another one...`), verifique se não é
uma instância do **UserPulse original** já rodando na mesma máquina (mesmas
portas padrão). Não é um problema do QuarkCampanhas — é conflito de porta
entre os dois projetos.

```bash
netstat -ano | grep -E ":3333|:5173" | grep LISTENING
```

Identifique o processo com o PID encontrado (Windows/PowerShell):

```powershell
Get-CimInstance Win32_Process -Filter "ProcessId=<PID>" | Select-Object ProcessId,Name,CommandLine
```

Se o `CommandLine` apontar para a pasta do UserPulse original, você precisa
decidir: parar aquela instância (fora do escopo deste repo) ou não rodar os
dois projetos ao mesmo tempo nessas portas. Este repositório não altera nem
para processos do UserPulse original automaticamente.

### `node_modules` ausente

Se `npm run start:local` falhar por dependência não encontrada, confirme se
`node_modules` existe na raiz, em `server/` e em `web/`:

```bash
npm run install:all
```

`install:all` instala as dependências de `server/` e `web/`. Se a **raiz**
também estiver sem `node_modules` (necessário para o `concurrently` usado por
`start:local`/`dev`), rode também:

```bash
npm install
```

Nenhum desses comandos adiciona dependências novas — apenas instala o que já
está declarado nos `package.json` existentes.

---

## Conectar no DBeaver

1. Nova conexão → **PostgreSQL**.
2. Host: `localhost`
3. Port: `5433`
4. Database: `userpulse`
5. Username: `userpulse`
6. Password: `userpulse`
7. Teste a conexão e salve.

---

## Notas

- Não usar a porta `5432` neste fluxo — ela é do Postgres original (se você
  também rodar `npm run dev`/`docker compose up` do jeito antigo, ou tiver o
  UserPulse original rodando ao mesmo tempo).
- `npm start` (produção/Render) e `npm run db:migrate` (Build Command do
  Render) não são afetados por nada deste guia.
- `web/public/widget.js`, schema/migrations e `WIDGET_VERSION` não são
  tocados por este fluxo.
