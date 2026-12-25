# E-commerce

Monorepo com o backend em FastAPI e o frontend temático em React + Vite.

| Pasta | Conteúdo | Documentação |
| --- | --- | --- |
| `backend/` | API FastAPI (produtos, pedidos, pagamentos Stripe, cache Redis) | [`backend/README.md`](backend/README.md), [`backend/docs/`](backend/docs/) |
| `frontend/` | Loja “Empório do Mercador” (React 19, TypeScript, CSS próprio) | [`frontend/README.md`](frontend/README.md) |

## Como rodar (local)

### Backend — porta 8000

Requisitos: Python 3.13+ e [Poetry](https://python-poetry.org/).

```bash
cd backend
poetry install
cp .env.example .env   # preencha SECRET_KEY, STRIPE_API_KEY e demais valores
poetry run uvicorn app.main:app --reload
```

A documentação interativa fica em `http://localhost:8000/docs`.

### Frontend — porta 5173

Requisitos: Node.js 20+ e npm.

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL já aponta para http://localhost:8000
npm run dev
```

A loja abre em `http://localhost:5173`. O `.env.example` do backend já inclui essa origem em `ORIGINS`; como alternativa, `VITE_API_URL=/` usa o proxy do Vite e dispensa CORS. Detalhes em [`frontend/README.md`](frontend/README.md).

### Docker

```bash
cd backend
docker compose up -d   # API + Redis
```

## Testes

```bash
cd backend && poetry run pytest      # suíte de integração HTTP
cd frontend && npm test              # Vitest + Testing Library
```

## Limitações conhecidas

- Sem ferramenta de migração: `create_all` no startup não altera tabelas existentes.
- Rate limit de 6 requisições/minuto por IP em cada rota; o frontend mitiga com deduplicação e cache curto, mas uso intenso pode atingir o limite.
- Busca, ordenação e carrinho são recursos do frontend: a API não oferece esses endpoints.
