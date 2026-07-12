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
