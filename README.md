# E-commerce API

API HTTP de e-commerce com autenticação JWT, catálogo de produtos, pedidos e pagamentos pelo Stripe Checkout. Os valores ficam em centavos no banco e voltam em reais na borda HTTP. Preço, total, dono do pedido e estado do pagamento são sempre decididos no servidor; nada disso é aceito do corpo da requisição.

O código está dividido em routers, schemas, services, repositories e models. Regra de negócio fica nos services, SQL fica nos repositories. O cache é escrito à mão nos services que leem catálogo, usuários e pedidos, e a conversa com o gateway fica atrás do protocolo `PaymentLinkProvider`, o que permite trocar o Stripe por um fake nos testes.

## Sumário

- [Visão geral](#visão-geral)
- [Como rodar](#como-rodar)
- [Componentes essenciais](#componentes-essenciais)
- [Arquitetura em resumo](#arquitetura-em-resumo)
- [API](#api)
- [Cache](#cache)
- [Autenticação e permissões](#autenticação-e-permissões)
- [Configuração](#configuração)
- [Testes](#testes)
- [Limitações conhecidas](#limitações-conhecidas)
- [Documentação detalhada](#documentação-detalhada)

## Visão geral

O projeto roda em Python `>=3.13,<4.0` e usa FastAPI `>=0.122,<1.0` com Uvicorn, Pydantic v2 e `pydantic-settings`. A persistência é feita com SQLAlchemy 2 assíncrono; `app/database.py` aceita SQLite (`aiosqlite`), PostgreSQL (`asyncpg`) e MySQL (`aiomysql`), ajustando o driver da URL quando necessário. O cache usa `redis.asyncio` (`redis>=8.2.1,<9.0.0`). A cobrança passa pelo Stripe Checkout, único provedor exposto pela API. Os testes usam `pytest` com `TestClient`/`httpx`, um fake do provedor e um fake de cache.

O domínio tem usuários e autenticação (cadastro público com papel `user`, login Bearer, renovação de token, perfil e listagem administrativa), catálogo de produtos com preço em centavos e desativação lógica, pedidos com preço unitário congelado em `order_items`, e pagamentos com criação ou reutilização de Checkout Sessions, verificação sob demanda e webhook assinado. Por cima disso ficam CORS, rate limit por rota, cache Redis com TTL, logs, auditoria em arquivo e erros de domínio mapeados para status HTTP.

## Como rodar

### Na máquina local

Você precisa de Python 3.13 ou 3.14 e Poetry. Copie o exemplo de ambiente e suba a API:

```bash
poetry install
cp .env.example .env
# ajuste DATABASE_URL, SECRET_KEY e as credenciais antes de compartilhar o ambiente
poetry run uvicorn main:app --reload
```

`main.py` só reexporta `app.main:app`, então tanto `main:app` quanto `app.main:app` funcionam. A API fica em `http://localhost:8000`, com Swagger em `/docs` e OpenAPI em `/openapi.json`.

O servidor Redis é opcional em tempo de execução. As seis variáveis `REDIS_*` são obrigatórias no `Settings` atual, mesmo que o Redis não esteja no ar; o `.env.example` já traz valores locais para todas elas. Sem Redis acessível, o cache falha com log de aviso e as leituras vão ao banco. Para ter cache de verdade durante o desenvolvimento:

```bash
docker run --rm -d --name ecommerce-redis -p 6379:6379 redis:7-alpine
```

O `.env.example` aponta `REDIS_HOST=localhost` e `REDIS_PORT=6379`. Para o Stripe, preencha `STRIPE_API_KEY` e `STRIPE_WEBHOOK_SECRET`. Sem `STRIPE_API_KEY`, `build_payment_provider()` devolve `None`; as rotas que precisam do provedor respondem 502. Com a chave mas sem o segredo do webhook, a verificação de assinatura falha e o webhook responde 403.

A suíte roda com `poetry run pytest -q`; os fakes e o que está coberto estão em [Testes](#testes).

### Docker

O `Dockerfile` parte de `python:3.14-slim`, instala Poetry `2.2.1`, roda `poetry install --no-root` e copia para a imagem `pyproject.toml`, `poetry.lock` e `app/`. O processo sobe com `uvicorn app.main:app --host 0.0.0.0 --port 8000`. O `.dockerignore` deixa de fora, entre outros, `.env`, `.git`, ambientes virtuais, caches, logs, arquivos SQLite, `tests/` e `README.md`.

```bash
docker build -t e-commerce-api .
docker run --rm -p 8000:8000 --env-file .env e-commerce-api
```

`logs/` e arquivos SQLite são criados em tempo de execução e não estão na imagem. Para persistir os dois fora do container:

```bash
mkdir -p data logs
docker run --rm -p 8000:8000 \
  --env-file .env \
  -e DATABASE_URL=sqlite:////code/data/dev.db \
  -e REDIS_HOST=host.docker.internal \
  -v "$PWD/data:/code/data" \
  -v "$PWD/logs:/code/logs" \
  e-commerce-api
```

Dentro do container, `localhost` é o próprio container. Em Linux, `host.docker.internal` pode precisar de configuração extra; na prática é mais previsível criar uma rede Docker com um Redis nomeado e apontar `REDIS_HOST` para esse nome. Sem Redis acessível a API continua de pé, só perde o cache.

## Componentes essenciais

A requisição chega pela borda HTTP e segue para os services de domínio. Cada service fala com o banco pelos repositories, consulta ou limpa o cache de produtos, usuários e pedidos e aciona o provedor de pagamento quando a operação envolve o Stripe. Configuração, erros, logs e auditoria são usados pelas camadas, sem virar módulo de domínio.

```mermaid
flowchart TB
    Client["Cliente HTTP"]

    subgraph Edge["Borda HTTP: FastAPI /api/v1"]
        CORS["CORSMiddleware"]
        RateLimit["@rate_limit por rota"]
        RoutesUsers["Users: cadastro, login, perfil, admin"]
        RoutesProducts["Products: catálogo e admin"]
        RoutesOrders["Orders: criação e consulta"]
        RoutesPayments["Payments: link e verify"]
        RoutesWebhooks["Webhooks: Stripe assinado"]
    end

    subgraph Access["Acesso"]
        Auth["Autenticação: OAuth2, JWT, bcrypt, papel"]
    end

    subgraph Domain["Services de domínio"]
        UserSvc["UserService"]
        ProductSvc["ProductService"]
        OrderSvc["OrderService"]
        PayBase["PaymentService: base e estados"]
        PayLink["PaymentLinkService"]
        PayVerify["PaymentVerificationService"]
        PayHook["PaymentWebhookService"]
        Invalidate["invalidate_order_cache"]
    end

    subgraph Persistence["Persistência"]
        Repos["Repositories SQLAlchemy"]
        Models["Models: User, Product, Order, Payment"]
        DB[("SQLite, PostgreSQL ou MySQL")]
    end

    subgraph CacheLayer["Cache"]
        CacheRepo["CacheRepository / RedisRepository"]
        Redis[("Redis")]
    end

    subgraph Gateway["Pagamento"]
        Provider["PaymentLinkProvider"]
        Stripe["StripePaymentLink"]
    end

    subgraph CrossCutting["Apoio"]
        Settings["Settings e .env"]
        Errors["DomainError e error handlers"]
        Audit["logging e log_audit"]
    end

    Client --> CORS
    CORS --> RateLimit
    RateLimit --> RoutesUsers
    RateLimit --> RoutesProducts
    RateLimit --> RoutesOrders
    RateLimit --> RoutesPayments
    RateLimit --> RoutesWebhooks

    RoutesUsers --> Auth
    RoutesProducts --> Auth
    RoutesOrders --> Auth
    RoutesPayments --> Auth
    RoutesWebhooks --> PayHook
    RoutesWebhooks --> Provider

    RoutesUsers --> UserSvc
    RoutesProducts --> ProductSvc
    RoutesOrders --> OrderSvc
    RoutesPayments --> PayLink
    RoutesPayments --> PayVerify
    Auth --> UserSvc

    PayLink --> PayBase
    PayVerify --> PayBase
    PayHook --> PayBase
    PayBase --> Invalidate
    Invalidate --> CacheRepo

    UserSvc --> Repos
    ProductSvc --> Repos
    OrderSvc --> Repos
    PayBase --> Repos
    Repos --> Models
    Models --> DB

    UserSvc --> CacheRepo
    ProductSvc --> CacheRepo
    OrderSvc --> CacheRepo
    CacheRepo --> Redis

    PayLink --> Provider
    PayVerify --> Provider
    Provider --> Stripe
    Stripe -.->|webhook assinado| RoutesWebhooks

    UserSvc -.-> Audit
    ProductSvc -.-> Audit
    OrderSvc -.-> Audit
    PayBase -.-> Audit
    Settings -.-> RoutesUsers
    Errors -.-> Edge
```

| Componente | Onde está | O que faz |
| --- | --- | --- |
| Borda HTTP e contratos | `app/main.py`, `app/routers/`, `app/schemas/` | Monta routers sob `/api/v1`, valida entrada e saída com Pydantic, define status HTTP, `response_model`, paginação e `X-Total-Count`. Não guarda regra de negócio nem SQL. |
| Autenticação e autorização | `OAuth2PasswordBearer`, `get_current_user`, `get_current_admin`, `app/security.py`, `UserService` | Emite e valida JWT HS256, faz bcrypt, busca o usuário no banco a cada requisição autenticada e aplica os papéis `user`/`admin`. O token carrega só `sub` e `exp`; o papel vem do banco. Autorização de recurso fica nos services. |
| Usuários | `UserService`, `UserRepository`, `app/models/user.py` | Cadastro público como `user`, login, renovação de token, leitura e atualização de perfil, listagem administrativa, e-mail único e invalidação de cache de usuário/listagem. |
| Catálogo de produtos | `ProductService`, `ProductRepository`, `app/models/product.py` | Listagem pública de ativos, consulta por id (inclusive inativo), criação, alteração e desativação lógica por `admin`. Preço em centavos no banco, reais na API. Cache nas leituras e invalidação nas escritas. |
| Pedidos | `OrderService`, `OrderRepository`, `app/models/order.py` | Criação com preço e total calculados a partir dos produtos do banco, quantidades repetidas somadas por produto, snapshot de preço em `OrderItem`, consulta restrita ao dono ou admin e cache de item/listagem. |
| Pagamentos | `PaymentService`, `PaymentLinkService`, `PaymentVerificationService`, `PaymentRepository`, `app/models/payment.py` | Cria ou reutiliza Checkout Session, consulta e reconcilia o gateway, controla `PENDING`/`PAID`/`FAILED` e atualiza pagamento e pedido no mesmo commit ao confirmar. |
| Webhooks | Rota `POST /api/v1/payments/webhooks/stripe`, `PaymentWebhookService` | Lê o corpo cru, valida a assinatura pelo provedor em threadpool e processa eventos do Stripe. Assinatura inválida dá 403; provedor não configurado dá 502. |
| Integração com o gateway | `PaymentLinkProvider` e `StripePaymentLink` em `app/payment_providers/` | O protocolo isola o SDK síncrono do Stripe. O adaptador normaliza criação de sessão, detalhes do pagamento e validação de assinatura, e converte falhas do SDK em `PaymentGatewayError`. |
| Persistência | `app/database.py`, `app/models/`, `app/repositories/` | Engine assíncrono criado no import, `AsyncSession` por requisição, models com constraints e repositories com consultas, commits e refresh. O banco guarda o estado oficial dos dados. |
| Cache | `app/cache.py`, `app/repositories/cache.py`, protocolo `CacheRepository` | Guarda DTOs em JSON no Redis, com TTL explícito por chave. Falha do Redis não derruba a API; vira cache indisponível. Invalidação por chave e por padrão. |
| Proteção de entrada | `CORSMiddleware`, `@rate_limit` (`slowapi`) | CORS com origens da configuração e limite de 6 requisições por minuto por IP remoto em cada rota. |
| Erros | `app/exceptions.py`, `app/error_handlers.py`, `HTTPException` nos webhooks | Converte `DomainError` em `{"detail": "..."}` com status definido por tipo. Erros de gateway não expõem detalhes internos na resposta. |
| Logs e auditoria | `logging` e `app/audit.py` | Logs de operação no console e trilha de auditoria em `logs/audit.log`, com rotação local, para ações sensíveis e administrativas. |
| Configuração e ciclo de vida | `app/config.py`, `app/main.py`, `app/database.py`, `app/cache.py` | `Settings` carregado do ambiente, criação de tabelas ausentes no startup, abertura/fechamento de banco e Redis no `lifespan` e registro de routers, middleware e handlers. |

## Arquitetura em resumo

A aplicação é um monólito modular com um processo ASGI e um único `FastAPI`. Uma requisição passa por CORS, rate limit e validação Pydantic; nas rotas protegidas, `get_current_user` valida o JWT e busca o usuário no banco. O router chama o service, que concentra regra de negócio, autorização de recurso, cache e commits explícitos. O service usa repositories SQLAlchemy, `CacheRepository` e, em pagamentos, `PaymentLinkProvider`.

O Redis é descartável; o banco e o Stripe guardam o estado que importa. Não há contêiner de injeção de dependências, fila, worker em background, outbox nem barramento de eventos. O webhook é processado dentro da própria requisição HTTP.

Se precisar do detalhamento:

- [Arquitetura e operação interna](docs/arquitetura.md): montagem, injeção de dependências, ciclo de vida, requisição passo a passo, threadpool, transações, cache, erros, logs, testes, deploy, escolhas e mapa de arquivos.
- [Domínio e fluxos](docs/dominio-e-fluxos.md): tabelas, invariantes, exemplos, criação de links, regras de `verify` e tratamento de webhooks.

## API

Todas as rotas ficam sob `/api/v1`, respondem JSON e passam pelo rate limit de 6 requisições por minuto por IP remoto. O OpenAPI fica em `/openapi.json` e a interface interativa em `/docs`.

| Método | Rota | Acesso | O que faz |
| --- | --- | --- | --- |
| `POST` | `/api/v1/users` | público | Cadastra usuário com papel `user`; e-mail repetido dá 409. |
| `POST` | `/api/v1/users/auth/token` | público | Login OAuth2 via form (`username`/`password`); devolve `access_token` e `token_type: bearer`. |
| `POST` | `/api/v1/users/auth/refresh-token` | Bearer | Emite um novo JWT para o usuário autenticado, desde que ele ainda exista. |
| `GET` | `/api/v1/users/me` | Bearer | Dados públicos do usuário autenticado. |
| `GET` | `/api/v1/users/{user_id}` | dono ou admin | Consulta um perfil; usuário comum só o próprio. |
| `PATCH` | `/api/v1/users/{user_id}` | dono ou admin | Atualiza `full_name` e/ou `email`; e-mail em uso dá 409. |
| `GET` | `/api/v1/users` | admin | Lista usuários com `skip`/`limit`. |
| `POST` | `/api/v1/auth/token` | público, legado | Mesmo login, oculto no OpenAPI. |
| `GET` | `/api/v1/products` | público | Lista produtos ativos com `skip`/`limit` e header `X-Total-Count`. |
| `GET` | `/api/v1/products/{product_id}` | público | Consulta produto por id, inclusive se estiver inativo. |
| `POST` | `/api/v1/products` | admin | Cria produto e devolve 201. |
| `PATCH` | `/api/v1/products/{product_id}` | admin | Atualiza parcialmente nome, descrição, preço e `is_active`. |
| `DELETE` | `/api/v1/products/{product_id}` | admin | Desativa logicamente o produto e devolve o registro com `is_active: false`. |
| `POST` | `/api/v1/orders` | Bearer | Cria pedido para o usuário autenticado a partir de `product_id` e `quantity`. |
| `GET` | `/api/v1/orders` | Bearer | Lista apenas os pedidos do usuário autenticado. |
| `GET` | `/api/v1/orders/{order_id}` | dono ou admin | Consulta um pedido específico. |
| `POST` | `/api/v1/payments/create-link` | Bearer (dono ou admin do pedido) | Cria ou reutiliza um link pendente; devolve `order_id`, `amount`, `currency`, `payment_link` e `provider_payment_link_id`. |
| `POST` | `/api/v1/payments/verify` | Bearer (dono ou admin do pedido) | Consulta o gateway e reconcilia o pagamento do pedido. |
| `GET` | `/api/v1/payments/success` | público | Callback de retorno do Checkout; apenas devolve uma mensagem, não confirma pagamento. |
| `GET` | `/api/v1/payments/failed` | público | Callback de retorno de falha; apenas devolve uma mensagem, não altera estado. |
| `POST` | `/api/v1/payments/webhooks/stripe` | assinatura Stripe | Valida o webhook e processa eventos de pagamento e checkout. |

Erros de domínio usam sempre `{"detail": "..."}`. Os status são:

- 400 para `InvalidOperationError`, como regra de negócio recusada;
- 401 para `AuthenticationError`, com `WWW-Authenticate: Bearer`;
- 403 para `AccessDeniedError` e para assinatura inválida de webhook;
- 404 para `NotFoundError`;
- 409 para `ConflictError`, como e-mail já cadastrado;
- 422 para validação Pydantic de body, query, path ou form;
- 429 quando o slowapi bloqueia o IP (`detail: "6 per 1 minute"`);
- 502 para `PaymentProviderUnavailableError` ou provedor de pagamento não configurado.

Exceções não tratadas ficam com o servidor ASGI como 500. Não existe handler global para 500, rota de health check, métricas ou versionamento além de `/api/v1`.

## Cache

O cache fica nos services e guarda apenas DTOs Pydantic serializados com `model_dump(mode="json")`, nunca instâncias ORM. Na leitura, o service pede a chave ao `CacheRepository`, valida o payload com `model_validate` e cai para o banco se a chave não existir ou o formato estiver errado. Payload inválido é apagado do Redis antes da consulta ao banco. `RedisRepository.insert` serializa com `json.dumps(default=str)`; `get` tenta `json.loads` e devolve o texto original se não for JSON, que os services rejeitam na validação.

| Service | Chave | TTL | Conteúdo |
| --- | --- | --- | --- |
| `ProductService` | `products:item:{product_id}` | 300s | `ProductRead` |
| `ProductService` | `products:list:{offset}:{limit}` | 60s | `{items: ProductRead[], total: int}` |
| `UserService` | `users:item:{user_id}` | 120s | `UserRead` |
| `UserService` | `users:list:{offset}:{limit}` | 60s | `UserRead[]` |
| `OrderService` | `orders:item:{order_id}` | 60s | `OrderRead` |
| `OrderService` | `orders:list:{user_id}:{offset}:{limit}` | 30s | `OrderRead[]` |

Em todas as chaves de listagem, `offset` é o `skip` recebido na query string e `limit` é o limite da página. A paginação faz parte da chave; páginas diferentes não compartilham cache.

A invalidação acontece depois do commit no banco:

| Operação | Chaves removidas |
| --- | --- |
| Criar produto | `products:list:*` |
| Atualizar ou desativar produto | `products:item:{id}` e `products:list:*` |
| Cadastrar usuário | `users:list:*` |
| Atualizar usuário | `users:item:{id}` e `users:list:*` |
| Criar pedido | `orders:list:{user_id}:*` |
| Confirmar pagamento | `orders:item:{order_id}` e `orders:list:{user_id}:*` |

Alguns detalhes mudam o comportamento observável:

- `RedisRepository.delete_pattern` usa `SCAN` com `batch_size=100` e remove cada lote com `UNLINK`; não existe `KEYS`.
- `RedisError` é capturado em `insert`, `get`, `delete` e `delete_pattern`, registrado em log de aviso e tratado como cache indisponível. `get` devolve `None` e o service consulta o banco; operações de escrita ou remoção retornam 0 quando falham. Outros erros de programação não são escondidos.
- Um miss não é erro. É o fluxo normal para buscar no banco, montar o DTO, gravar com TTL e responder.
- Se a invalidação falhar porque o Redis está fora, uma chave antiga pode servir dado velho até o TTL expirar. Não há fila de invalidação nem coordenação entre banco e Redis.
- Existe a janela conhecida de cache explícito: uma leitura concorrente pode buscar o valor antigo no banco e gravá-lo depois de uma escrita já ter invalidado a chave. Os TTLs curtos limitam o tempo de exposição.
- O cache de pedido guarda `user_id` no DTO. Mesmo em cache hit, `OrderService.get` verifica dono/admin antes de devolver.
- Autenticação (`require_user`) e os fluxos de pagamento não leem cache. `PaymentService` recebe o cache só para invalidar pedidos quando `_mark_order_paid` muda o estado do pedido.
- Não há cache negativo para 404, métricas de hit ratio, proteção contra stampede nem versionamento de chave.

## Autenticação e permissões

Senhas são guardadas como hash bcrypt com salt. A senha em texto puro existe só na requisição de cadastro ou login e não é escrita em log. O hash e a verificação rodam em threadpool.

O JWT usa HS256 com a `SECRET_KEY` do ambiente e carrega `sub` (id do usuário) e `exp`. O token não tem papel nem dados de perfil: `get_current_user` chama `UserService.require_user`, que decodifica o token e busca o usuário no banco. Por isso, apagar um usuário ou mudar o papel dele tem efeito imediato nas requisições seguintes, ao custo de uma consulta ao banco por requisição autenticada. O endpoint `/api/v1/users/auth/refresh-token` emite outro JWT para um usuário já autenticado; não há refresh token separado, rotação nem blacklist.

Permissões por recurso:

- usuário comum lê e altera só o próprio perfil; `admin` pode ler e alterar qualquer perfil e listar todos;
- escrita de produto (criar, alterar, desativar) exige `admin`; leitura de catálogo é pública;
- listagem de usuários exige `admin`, checado no service antes de consultar;
- pedido é visível para o dono ou para `admin`;
- `create-link` e `verify` exigem pedido existente e acesso de dono/admin; `verify` ainda valida que a sessão consultada pertence ao pedido local e, se pertencer a outro usuário, responde 403;
- o cliente não escolhe provedor, valor, moeda nem status. `CreatePaymentLinkRequest` e `VerifyPaymentRequest` usam `extra="forbid"`; campos desconhecidos nesses dois payloads dão 422.

CORS aceita as origens da lista JSON em `ORIGINS`, permite credenciais, os métodos `GET`, `PUT`, `POST`, `DELETE` e `PATCH` e os headers `Authorization` e `Content-Type`, e expõe `X-Total-Count`. O rate limit é aplicado por decorador `@rate_limit` em cada rota, com chave baseada no IP remoto e armazenamento em memória do slowapi. Atrás de proxy reverso, o IP remoto pode ser o do proxy; com várias instâncias, o limite fica separado por processo.

Mensagens de domínio são controladas e não trazem stack trace nem corpo de resposta do Stripe. Os logs operacionais não incluem credenciais, URL de pagamento nem payload completo do gateway; a trilha de auditoria registra ação, ator e IDs/motivos controlados.

## Configuração

As configurações são carregadas por `Settings` (`pydantic-settings`) do ambiente e, como fallback, do `.env` na raiz do projeto. `env_ignore_empty=True` faz variáveis vazias serem tratadas como ausentes. Variável obrigatória ausente ou vazia impede a inicialização. `ORIGINS` precisa ser um JSON válido de lista de strings, por exemplo `["http://localhost", "http://localhost:8080"]`.

| Variável | Obrigatória | Para que serve |
| --- | --- | --- |
| `APP_ENV` | sim | Literal `dev` ou `prod`. Hoje é só validação de configuração, sem branch de comportamento no código. |
| `BASE_URL` | sim | URL pública da API, usada para montar as URLs de sucesso e falha do Checkout Stripe. |
| `DATABASE_URL` | sim | URL do banco; drivers assíncronos são normalizados por `app/database.py`. |
| `ORIGINS` | sim | Lista JSON de origens permitidas no CORS. |
| `SECRET_KEY` | sim | Chave de assinatura do JWT HS256. O código exige valor não vazio, mas não valida tamanho; use pelo menos 32 bytes aleatórios. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | sim | Validade do JWT em minutos. |
| `STRIPE_API_KEY` | não | Habilita `StripePaymentLink`. Sem ela, `build_payment_provider()` retorna `None`. |
| `STRIPE_WEBHOOK_SECRET` | não | Segredo usado para validar `stripe-signature`. Se faltar, a validação do webhook falha e a rota responde 403. |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB` | sim | Endereço, porta e base do Redis. O `.env.example` usa `localhost`, `6379` e `0`. |
| `REDIS_MAX_CONNECTIONS`, `REDIS_CONNECT_TIMEOUT`, `REDIS_SOCKET_TIMEOUT` | sim | Tamanho do pool e timeouts de conexão/leitura em segundos; o exemplo usa `10`, `1` e `1`. |

As seis variáveis `REDIS_*` são obrigatórias para o processo subir, mesmo que o servidor Redis não esteja rodando. O que é tolerante à indisponibilidade é o cliente em execução, não o carregamento da configuração.

### Banco e ciclo de vida

`app/database.py` cria o engine assíncrono no import da aplicação, com `pool_pre_ping=True`. As URLs comuns de SQLite, PostgreSQL e MySQL são convertidas para `sqlite+aiosqlite`, `postgresql+asyncpg` ou `mysql+aiomysql`; driver não suportado levanta `ValueError` já no import. Cada requisição recebe uma `AsyncSession` por `get_db`; os repositories fazem `commit` e `refresh` quando precisam persistir.

No `lifespan`, `database_lifespan` executa `Base.metadata.create_all` antes de entregar o controle e chama `engine.dispose()` no encerramento. Depois o `redis_lifespan` constrói o cliente e o publica em `app.state.redis`; no shutdown o Redis é fechado antes de o engine ser descartado. O cliente Redis não faz ping no startup.

Não há Alembic nem outra ferramenta de migração neste repositório. `create_all` cria tabelas ausentes, mas não altera colunas, constraints ou índices de tabelas que já existem. Para evoluir schema em produção é preciso adicionar migrações versionadas.

O `OrderRepository.lock_for_payment` executa um `UPDATE` no-op no pedido e relê a linha com `populate_existing=True` para usar o lock de escrita do banco durante a checagem de pagamento pendente. Esse lock é local e não cobre toda a chamada ao Stripe: o service libera a transação antes de criar uma nova Checkout Session e não usa idempotency key do gateway. Os detalhes e a consequência para concorrência estão em [Transações, commits e concorrência](docs/arquitetura.md#transações-commits-e-concorrência) e nas [limitações](#limitações-conhecidas).

### Logs e auditoria

Os loggers operacionais usam `logging.basicConfig(level=logging.INFO)` com formato textual no console; o Uvicorn mantém os próprios logs de acesso.

A auditoria usa o logger `app.audit`, com `RotatingFileHandler` em `logs/audit.log`, máximo de 10 MiB por arquivo e 10 backups (cerca de 110 MiB no total). O handler é instalado no import de `app.main` se o logger ainda não tiver handlers, com `propagate=False`; o diretório `logs/` é criado nesse momento. As entradas são pares `chave=valor`, com ação, autor e IDs/motivos controlados. Não entram senha, token, URL de pagamento nem o payload completo do gateway.

São auditados, entre outros eventos: login e falha de login, cadastro e atualização de usuário, leitura e listagem de perfil, operações administrativas de produto, criação, leitura e listagem de pedido, criação, rejeição, verificação e falha de pagamento, além de eventos recebidos ou rejeitados do webhook. Consultas públicas de produto não são auditadas.

O arquivo é local ao processo/container. Com mais de um worker no mesmo host, vários handlers podem escrever e rotacionar o mesmo arquivo sem coordenação; para produção, envie stdout/stderr e a trilha para uma infraestrutura de logs centralizada.

## Testes

```bash
poetry run pytest -q
```

A suíte tem 89 testes de integração HTTP com `TestClient`. Cada teste ganha um `app` novo via `create_app()`, um SQLite em arquivo temporário (`tmp_path`) e engine com `NullPool`; o teste substitui `app.database.engine` antes de abrir o `TestClient`, para que o lifespan crie as tabelas no banco temporário. `get_db` é sobrescrito para usar sessões desse engine.

Os fakes ficam em `tests/conftest.py`:

- `get_payment_provider` é sobrescrito para devolver `FakeProvider`, que mantém estado por link e simula criação, pagamento, expiração, cancelamento, processamento, erro de consulta e assinatura inválida;
- `get_cache_repository` devolve `FakeCacheRepository`, um dicionário em memória com `insert`, `get`, `delete` e `delete_pattern` usando `fnmatch`; não simula TTL;
- o autouse fixture desliga o `limiter.enabled` do slowapi; testes de rate limit usam o fixture `rate_limit`, que religa o limitador e o reseta no final.

A cobertura inclui autenticação e autorização, isolamento entre usuários, atualização de perfil e conflito de e-mail (inclusive um `IntegrityError` simulado via monkeypatch), preço e total no servidor, soma de produtos repetidos, snapshot de preço, cache hit e invalidação de cache, expiração/cancelamento de links, pagamento assíncrono, replay e idempotência de `verify`/webhook, divergência de valor e moeda, assinatura inválida, rate limit e pagamentos legados de outro provedor.

Ficam fora da suíte: Redis real, expiração real de TTL, PostgreSQL/MySQL, chamadas reais ao Stripe, latência/retry do gateway nem concorrência entre requisições de escrita.

## Limitações conhecidas

- Falta migração de schema. `Base.metadata.create_all` só cria tabelas que não existem e não evolui tabelas antigas.
- O rate limit guarda estado em memória no processo e usa o IP remoto. Atrás de proxy reverso ou com múltiplas réplicas é preciso configurar IP confiável e armazenamento compartilhado ou mover o limite para a borda.
- O cache é manual e não oferece garantias fortes: não tem métricas, proteção contra stampede, fila de invalidação nem transação comum com o banco. Se o Redis estiver fora, invalidações são perdidas e restam os TTLs.
- A criação de link tem lock local no pedido, mas ele é liberado antes da chamada que cria uma Checkout Session no Stripe. Duas requisições concorrentes para o mesmo pedido sem link pendente podem passar pela checagem e abrir sessões distintas. A constraint única impede repetir o mesmo `provider_payment_link_id`; não substitui lock distribuído nem idempotency key do Stripe.
- No caminho de `create-link` que encontra um pagamento pendente já pago no gateway, o estado é confirmado sem repetir a checagem de valor e moeda. Essa checagem existe em `verify` e no webhook.
- Logs e auditoria ficam em arquivo local. Não há agregação centralizada, métricas, tracing, health/readiness check nem coordenação de escrita de auditoria entre múltiplos processos no mesmo host.
- O webhook é processado dentro da requisição HTTP. Não há worker de background, retry próprio, circuit breaker ou timeout da aplicação para o Stripe.
- O Docker roda como usuário padrão (root) e não tem `HEALTHCHECK`; para produção faltam usuário sem privilégio, health check e pipeline de CI.
- `APP_ENV` aceita `dev` ou `prod`, mas hoje não altera nenhum comportamento interno.

## Documentação detalhada

- [Arquitetura e operação interna](docs/arquitetura.md): montagem das dependências, ciclo de vida dos objetos, passo a passo de uma requisição, threadpool, transações e concorrência, cache, erros, logs, CORS, testabilidade, processo de deploy, escolhas e mapa de arquivos.
- [Domínio e fluxos](docs/dominio-e-fluxos.md): modelo relacional, invariantes de usuários, produtos, pedidos e pagamentos, exemplos, criação de links, regras de `verify` e eventos de webhook.
