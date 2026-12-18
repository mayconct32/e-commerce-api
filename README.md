# E-commerce

E-commerce em **FastAPI + SQLAlchemy** com pedidos e pagamentos via **Stripe Checkout**, autenticação JWT e valores sempre calculados no servidor.

## Funcionalidades

- **Usuários**: cadastro, login (OAuth2 password + JWT Bearer), consulta/atualização do próprio perfil, listagem exclusiva de ADMIN. Senhas com hash bcrypt.
- **Produtos**: CRUD administrativo (criar/atualizar/desativar), listagem pública com paginação (`X-Total-Count`), preço em reais convertido para centavos no servidor.
- **Pedidos**: criados apenas com `product_id` + `quantity`; nomes, preços unitários e total são resolvidos no banco (`OrderItem` congela o preço da compra). Consulta restrita ao dono (ou ADMIN).
- **Pagamentos**: link por pedido com idempotência — pedir novamente reutiliza o link pendente em vez de gerar cobrança nova; se a sessão expirou ou foi cancelada/recusada, o pagamento é marcado `FAILED` e um novo link pode ser criado. O Stripe é o único provedor: o cliente informa apenas o pedido (`order_id`), nunca o gateway. Verificação sempre contra o gateway (consulta direta ou webhook assinado), com comparação de valor e moeda BRL. Estados: pedido `PENDING → CONFIRMED`; pagamento `PENDING → PAID` ou `FAILED`.
- **Webhooks**: `POST /api/v1/payments/webhooks/stripe` verifica assinatura (HMAC) antes de processar; cobre pagamento imediato (`checkout.session.completed`), assíncrono (`checkout.session.async_payment_succeeded`/`async_payment_failed`) e expiração (`checkout.session.expired`). Eventos repetidos ou fora de ordem são idempotentes e um pagamento confirmado não é rebaixado.
- **Rate limit**: cada endpoint da API permite até 6 requisições por minuto, por endereço IP; excesso retorna HTTP 429.

## Como executar

```bash
python -m venv .venv

source .venv/bin/activate

pip install fastapi uvicorn "sqlalchemy[asyncio]" aiosqlite asyncpg aiomysql pydantic pydantic-settings stripe pyjwt bcrypt email-validator python-multipart slowapi

cp .env.example .env   

uvicorn main:app --reload
```

Documentação interativa: `http://localhost:8000/docs`.

## Docker

Build e execução:

```bash
docker build -t e-commerce-api .
docker run --rm -p 8000:8000 --env-file .env e-commerce-api
```

A API ficará disponível em `http://localhost:8000`, com a documentação em `http://localhost:8000/docs`.

O `.dockerignore` mantém fora do build context arquivos locais como `.env`, `venv/`, `tests/`, `README.md`, logs, caches e bancos SQLite.

Para persistir o banco SQLite e os logs fora do container:

```bash
docker run --rm -p 8000:8000 \
  --env-file .env \
  -e DATABASE_URL=sqlite:////code/data/dev.db \
  -v "$PWD/data:/code/data" \
  -v "$PWD/logs:/code/logs" \
  e-commerce-api
```

## Variáveis de ambiente

As configurações vêm do ambiente do processo e, em desenvolvimento, do arquivo `.env` na raiz do projeto (carregado independentemente do diretório de onde a aplicação é iniciada). Copie `.env.example` para `.env` e preencha os valores; o `.env` não é versionado.

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `APP_ENV` | sim | `dev` ou `prod`. |
| `BASE_URL` | sim | URL pública base, usada nas URLs de retorno do gateway. |
| `DATABASE_URL` | sim | SQLite, PostgreSQL ou MySQL. A aplicação usa os drivers assíncronos `aiosqlite`, `asyncpg` ou `aiomysql`, respectivamente; URLs sem o sufixo do driver são convertidas automaticamente. |
| `SECRET_KEY` | sim | Chave JWT com pelo menos 32 caracteres (gere com `openssl rand -hex 32`). |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | sim | Validade do token em minutos. |
| `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` | não | Credenciais Stripe (o provedor só é habilitado se a API key estiver presente). |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB` | não | Conexão do cache Redis. Padrões: `localhost`, `6379` e `0`. |
| `REDIS_MAX_CONNECTIONS`, `REDIS_CONNECT_TIMEOUT`, `REDIS_SOCKET_TIMEOUT` | não | Limite do pool e timeouts de conexão/leitura em segundos. Padrões: `10`, `1` e `1`. |

A aplicação falha na inicialização se qualquer variável obrigatória estiver ausente ou vazia. `SECRET_KEY` também precisa ter pelo menos 32 caracteres.

## Logs

A aplicação envia os logs operacionais ao console (por padrão, `stderr`) e mantém a auditoria separada em `logs/audit.log`, na raiz do projeto. A auditoria registra ações relevantes de autenticação, usuários, produtos, pedidos, pagamentos e webhooks, incluindo leituras de dados de usuário e pedidos; consultas públicas de produtos não são auditadas. Os eventos incluem IDs e motivos controlados, nunca senhas, tokens, links ou payloads de pagamento. Cada arquivo é limitado a 10 MB, com até 10 arquivos arquivados (aproximadamente 110 MB no total); os mais antigos são descartados. A pasta `logs/` é ignorada pelo Git. O Uvicorn continua responsável pelos logs de acesso HTTP.

Em produção, o container ou serviço que executa a API deve encaminhar `stdout` e `stderr` ao sistema de logs da infraestrutura.

## Banco de dados

O acesso ao banco usa `AsyncEngine`, `async_sessionmaker` e uma `AsyncSession` por requisição. SQLite é o padrão; PostgreSQL e MySQL também usam seus drivers assíncronos. O schema é criado idempotentemente na inicialização (`Base.metadata.create_all` via `run_sync`); para evolução de schema em produção, adote migrações versionadas (ex.: Alembic).

## Testes

```bash
pip install pytest httpx
python -m pytest -q
```

A suíte usa SQLite em memória e um provedor de pagamento fake (injeção via dependency overrides) — nenhuma chamada real de gateway.
