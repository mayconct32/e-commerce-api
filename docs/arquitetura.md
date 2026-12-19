# Arquitetura e operação interna

Voltar ao [README](../README.md). Este texto entra nos detalhes que o README não precisa carregar: como os objetos são montados, quanto tempo vivem, o que acontece em cada requisição, onde ficam os commits e o que o desenho atual não resolve. O mapa dos componentes está em [Componentes essenciais](../README.md#componentes-essenciais), e as regras de negócio estão em [Domínio e fluxos](dominio-e-fluxos.md).

## Sumário

- [Montagem e recursos do processo](#montagem-e-recursos-do-processo)
- [Quem depende de quem](#quem-depende-de-quem)
- [Dependências por requisição](#dependências-por-requisição)
- [Escopo e ciclo de vida](#escopo-e-ciclo-de-vida)
- [O que acontece em uma requisição](#o-que-acontece-em-uma-requisição)
- [Chamadas externas, threads e Redis](#chamadas-externas-threads-e-redis)
- [Transações, commits e concorrência](#transações-commits-e-concorrência)
- [Cache por dentro](#cache-por-dentro)
- [Erros, autenticação, logs e CORS](#erros-autenticação-logs-e-cors)
- [Testabilidade](#testabilidade)
- [Processo, implantação e evolução](#processo-implantação-e-evolução)
- [Escolhas e custos](#escolhas-e-custos)
- [Arquivos do projeto](#arquivos-do-projeto)

## Montagem e recursos do processo

O processo ASGI sobe um `FastAPI` criado em `app/main.py`, com routers registrados sob `/api/v1`, `CORSMiddleware`, handler de `DomainError`, `lifespan` e um `logging.basicConfig(level=logging.INFO)`. O engine SQLAlchemy, o cliente Redis, o limitador do slowapi e o handler de auditoria pertencem ao processo, não à requisição.

```mermaid
flowchart LR
    subgraph Process["Processo ASGI"]
        App["FastAPI / lifespan"]
        CORS["CORSMiddleware"]
        Limiter["limiter slowapi em memória"]
        Settings["Settings via lru_cache"]
        Engine["engine + SessionLocal"]
        RedisConn["RedisConnection em app.state.redis"]
        AuditLog["logger app.audit + RotatingFileHandler"]
    end

    App --> CORS
    App --> Limiter
    App --> Engine
    App --> RedisConn
    App --> AuditLog
    Settings -.-> App
    Engine --> DB[("Banco: SQLite, PostgreSQL ou MySQL")]
    RedisConn --> Redis[("Redis")]
    AuditLog --> AuditFile[("logs/audit.log")]
```

Duas peças da borda costumam gerar dúvida:

- `CORSMiddleware` é middleware ASGI e roda antes do roteamento, inclusive no preflight `OPTIONS`. `allow_origins` vem de `ORIGINS`; `allow_credentials=True`, os métodos `GET`, `PUT`, `POST`, `DELETE` e `PATCH`, os headers `Authorization` e `Content-Type` e o header exposto `X-Total-Count` estão fixos em `app/main.py`. Não há autenticação por origem.
- `@rate_limit` é um decorador por endpoint, não um middleware. O `limiter` é global no módulo `app/rate_limit` e usa `get_remote_address` como chave, com limite de `6/minute`. Por isso todo handler decorado recebe `request: Request`, mesmo quando não usa o objeto. O armazenamento padrão do slowapi é em memória, por processo.

## Quem depende de quem

A direção das dependências é simples, mas alguns atalhos existem e é melhor conhecê-los antes de mexer:

- `app/routers/` cuida do contrato HTTP: prefixo, método, status, `response_model`, `X-Total-Count`, parâmetros de query e `Depends`. Não faz SQL, não decide regra de negócio e não monta chave de cache. As rotas usam `@rate_limit` e, nas protegidas, dependem de `get_current_user` ou `get_current_admin`.
- `app/schemas/` define entrada e saída Pydantic, limites de campos e a conversão entre reais e centavos (`brl_to_cents`, `cents_to_brl`). Não acessa banco, não autoriza e não chama serviços externos. `CreatePaymentLinkRequest` e `VerifyPaymentRequest` usam `extra="forbid"`; os demais schemas de entrada deixam o Pydantic ignorar campos extras.
- `app/dependencies.py` é a montagem por requisição: sessão, cache, provedor, services, usuário autenticado e checagem de admin. As fábricas de service são curtas; não deveriam ganhar regra de domínio.
- `app/services/` concentra regra de negócio, autorização de recurso, ordem das operações, commits, auditoria e invalidação de cache. Não devolve `Response` nem monta SQL.
- `app/repositories/` faz consultas SQLAlchemy, `commit`, `refresh` e o lock de escrita do pedido. Não conhece HTTP, cache, auditoria nem regra de negócio.
- `app/repositories/interfaces.py` define protocols usados como tipo dos atributos nos services, mas os services instanciam as implementações concretas (`UserRepository(db)`, `ProductRepository(db)`, `OrderRepository(db)`, `PaymentRepository(db)` e `RedisRepository` via dependência). Não existe container de repositórios nem injeção de repositório nos testes; os pontos de troca reais são `Depends` para sessão, cache e provedor.
- `app/payment_providers/` isola o protocolo `PaymentLinkProvider` e a implementação `StripePaymentLink`. O protocolo é síncrono, assim como o SDK do Stripe. O adaptador normaliza respostas e erros, mas não persiste pagamentos, não decide transição de estado e não toca cache.
- Módulos de infraestrutura (`app/config.py`, `app/database.py`, `app/cache.py`, `app/security.py`, `app/rate_limit.py`, `app/audit.py`, `app/error_handlers.py`) não conhecem o fluxo de pedido ou pagamento.

Alguns acoplamentos são deliberados:

- `PaymentService` é a base de `PaymentLinkService`, `PaymentVerificationService` e `PaymentWebhookService`. Ela instancia `OrderRepository` e `PaymentRepository`, guarda `provider` e `cache` e concentra `_mark_order_paid`, `_mark_payment_failed`, `_fetch_provider_details`, `_refresh_pending_payment`. As subclasses definem os fluxos públicos de criar link, verificar e receber webhook.
- `app/services/payments.py` importa `invalidate_order_cache` de `app/services/orders.py`. A invalidação de pedido é uma função compartilhada, não um evento. Isso evita duplicar as chaves, ao preço de o módulo de pagamentos depender do módulo de pedidos.
- Autenticação também passa por service: `get_current_user` chama `UserService(db, cache).require_user(token)` e devolve a entidade ORM `User`. Os endpoints usam essa entidade para as checagens seguintes.
- Auditoria não é middleware nem decorador automático. `log_audit` é chamado explicitamente em services e em alguns pontos de router/dependência: `/api/v1/users/me`, listagem de usuários e falhas de webhook. Leitura pública de produto não é auditada.
- Entidades ORM não são resposta HTTP. Os services convertem para `UserRead`, `ProductRead`, `OrderRead`, `PaymentLinkResponse` etc., e o FastAPI serializa/filtra pelo `response_model`.

## Dependências por requisição

O FastAPI resolve o grafo de dependências antes de chamar o handler. O caminho típico de uma rota protegida é:

```text
handler HTTP
├── get_current_user
│   ├── oauth2_scheme          (Authorization: Bearer <jwt>)
│   ├── get_db                 (AsyncSession)
│   └── get_cache_repository   (RedisRepository sobre app.state.redis)
└── get_order_service          (OrderService(db, cache))
    ├── get_db                 (mesma instância da requisição)
    └── get_cache_repository   (mesmo objeto da requisição)
```

As dependências do FastAPI ficam em cache por padrão (`use_cache=True`). `get_db` roda uma vez por requisição e a mesma `AsyncSession` atende autenticação, service e qualquer outro ponto que peça `get_db`. `get_cache_repository` também é resolvido uma vez; `get_current_admin` depende de `get_current_user` e só acrescenta a checagem de papel.

`get_payment_provider` lê `get_settings()` e chama `build_payment_provider`; devolve uma instância de `StripePaymentLink` quando `STRIPE_API_KEY` está preenchida ou `None`. No webhook, a rota depende do service e também de `get_payment_provider` para validar assinatura; as duas dependências compartilham a mesma instância por requisição.

Nos testes, `app.dependency_overrides` troca `get_db`, `get_cache_repository` e `get_payment_provider`. O lifespan continua rodando dentro do `TestClient`; por isso o fixture substitui `app.database.engine` por um engine SQLite temporário antes de abrir o cliente.

## Escopo e ciclo de vida

O que vive no processo:

- `Settings` é criado na primeira chamada a `get_settings()` e fica em cache com `@lru_cache`. Mudar variáveis de ambiente depois não recarrega a instância; é preciso outro processo ou `get_settings.cache_clear()`.
- `engine` e `SessionLocal` nascem no import de `app.database`. O shutdown do lifespan chama `engine.dispose()`. Os testes fazem `monkeypatch` do global `engine`, enquanto `SessionLocal` continua apontando para o engine original, mas não é usado porque `get_db` é sobrescrito.
- `app` é criado no import de `app.main`; `create_app()` é usado de novo nos testes. Routers, middleware, exception handlers e fechamento do lifespan são ligados nessa construção.
- O `limiter` nasce no import de `app.rate_limit` e mantém o contador em memória do processo. Os testes desligam e religam via `limiter.enabled`.
- O logger `app.audit` é configurado no import de `app.main`, se ainda não tiver handler: cria `logs/`, instala `RotatingFileHandler` e usa `propagate=False`. O arquivo é local ao processo/container.

Recursos de aplicação e de requisição:

- O `lifespan` aninha `database_lifespan` e `redis_lifespan`. Ao entrar, o banco roda `Base.metadata.create_all`; em seguida `RedisConnection` é construída, guardada em `app.state.redis` e o controle é entregue à aplicação. Na saída, o Redis é fechado antes de o engine ser descartado.
- `RedisConnection` cria o cliente `redis.asyncio.Redis` com host, porta, db, pool máximo e timeouts. Não há ping nem tentativa de conexão de rede na construção; a falha aparece na primeira operação.
- Por requisição, `get_db` abre `AsyncSession` em context manager e fecha no fim; não existe commit automático. Os repositories são criados no `__init__` dos services e compartilham essa sessão.
- `RedisRepository` nasce por requisição em `get_cache_repository`, mas envolve o cliente compartilhado; não mantém estado próprio.
- `StripePaymentLink` é criado por requisição de pagamento em `get_payment_provider`. O construtor escreve `stripe.api_key`, variável global do SDK; a aplicação assume uma única conta Stripe por processo.

O import da aplicação já exige configurações válidas e engine criado; o `create_all` do lifespan exige banco acessível no boot, mas não há verificação de prontidão para o Redis.

## O que acontece em uma requisição

1. O servidor ASGI entrega a requisição ao FastAPI. O `CORSMiddleware` trata preflight e adiciona headers CORS antes de chegar à rota.
2. O roteamento escolhe o método e o prefixo `/api/v1`. O endpoint está envolto por `@rate_limit`; o slowapi conta a requisição por rota e IP remoto e devolve 429 se o limite de 6 por minuto já foi atingido.
3. O FastAPI resolve parâmetros e dependências. Erros de validação Pydantic em body, query, path ou form viram 422 antes de qualquer regra de negócio. Depois do retorno, o `response_model` valida e filtra a resposta.
4. Nas rotas protegidas, `get_current_user` usa `oauth2_scheme` para extrair o Bearer, `decode_access_token` valida assinatura HS256 e expiração, e `UserService.require_user` busca o `User` pelo id no banco. O papel vem do banco, não do token. Credencial ausente ou inválida resulta em 401 com `WWW-Authenticate: Bearer`.
5. O handler chama o service. A autorização de recurso fica no service: usuário comum só lê/atualiza o próprio perfil, `admin` pode qualquer perfil; pedido é do dono ou de `admin`; pagamento exige acesso ao pedido e, no `verify`, vínculo entre sessão consultada e pagamento local. Escrita de produto usa `get_current_admin` na dependência, e a listagem de usuários chama `service.require_admin` na borda.
6. O service executa a regra. Em leitura com cache, consulta primeiro `CacheRepository`, valida o DTO, e em miss ou payload inválido vai ao repository, monta o DTO, grava com TTL e retorna. Em escrita, altera o estado, chama o repository, registra log/auditoria e invalida chaves de cache. Os commits são explícitos no service ou no repository; não existe commit no fim da dependência.
7. Operações síncronas que bloqueiam saem do event loop com `starlette.concurrency.run_in_threadpool`: hash e verificação de senha com bcrypt, criação e consulta de pagamento no Stripe e validação de assinatura do webhook. O service aguarda o resultado.
8. No retorno, o FastAPI serializa o schema pelo `response_model`. A listagem de produtos coloca o total no header `X-Total-Count`. Ao terminar a dependência, a sessão é fechada; uma transação sem commit é descartada.
9. `DomainError` sobe até `domain_error_handler`, que escolhe o status por um mapa de tipo exato (`type(exc) is ...`): `NotFoundError` 404, `ConflictError` 409, `InvalidOperationError` 400, `PaymentProviderUnavailableError` 502, `AccessDeniedError` 403, `AuthenticationError` 401 com `WWW-Authenticate: Bearer`. Um `DomainError` sem entrada no mapa cai no fallback 400. As rotas de webhook usam `HTTPException` para 403 (assinatura inválida) e 502 (provedor ausente); FastAPI cuida do 422 e o slowapi do 429. Exceções não tratadas chegam ao servidor ASGI como 500; não há handler global para 500, request ID nem correlação de logs por requisição.

## Chamadas externas, threads e Redis

O caminho HTTP é assíncrono: `AsyncSession` usa o driver assíncrono escolhido em `DATABASE_URL` e o cliente Redis é `redis.asyncio`. Há duas operações bloqueantes que saem para threadpool:

- `hash_password` e `verify_password` usam bcrypt, que é CPU-bound e síncrono. Cadastro, login e autenticação chamam essas funções via `run_in_threadpool`; cada verificação ocupa uma thread do pool.
- `PaymentLinkProvider` é síncrono porque acompanha o SDK do Stripe. `create_payment_link` e `get_payment_details` rodam em threadpool nos services; `verify_webhook_signature` roda em threadpool no router de webhook. A requisição espera a resposta dentro da thread. Não há fila, retry automático, backoff, circuit breaker nem timeout próprio da aplicação; latência do gateway aparece na latência do endpoint e ocupa uma vaga do pool.

O adaptador `StripePaymentLink` configura `stripe.api_key` no construtor e usa o módulo global do SDK. Isso funciona para uma conta Stripe por processo, mas não para trocar credenciais por tenant em tempo de execução.

O provedor normaliza o resultado em `ProviderLinkResult` e `ProviderPaymentDetails`. `PaymentGatewayError` é traduzido para `PaymentProviderUnavailableError` (502) nos fluxos de criar link e verificar pagamento, com stack trace e detalhes somente no log; o router de webhook captura qualquer falha da verificação de assinatura e responde 403. No adaptador Stripe real, `is_paid` vem de `payment_status == "paid"`, `is_open` de `status == "open"` e `is_terminal_unpaid` de `status == "expired"`. O `FakeProvider` dos testes também simula `cancelled` e `failed` para exercitar o contrato normalizado.

O Redis é obrigatório na configuração, mas opcional em runtime. O cliente é construído no startup com host, porta, db, máximo de conexões e timeouts tipados; não faz ping de prontidão. No `RedisRepository`, `RedisError` é capturado em todas as operações: `get` registra aviso e retorna `None`, `delete` e `delete_pattern` registram aviso e retornam 0, `insert` registra aviso e não propaga. Uma leitura trata a falha como miss; se uma invalidação falhar, o endpoint não dá erro, mas o dado antigo pode ficar até o TTL. Outras exceções não são capturadas e seguem o fluxo normal de erro.

Na operação, isso aparece assim: sem Redis a API continua respondendo e vai ao banco em toda leitura cacheada; uma escrita que não consegue invalidar deixa dado antigo até o TTL; uma chamada lenta ao Stripe segura a requisição e uma thread do pool; um erro de rede do gateway vira 502 em `create-link`/`verify` e 403 na verificação de assinatura do webhook.

## Transações, commits e concorrência

Não há Unit of Work central nem transação distribuída. A mesma `AsyncSession` da requisição é compartilhada entre todos os repositories do service, e cada fluxo decide onde commitar. Onde cada fluxo commita fica assim:

| Fluxo | Commits, rollback e efeitos |
| --- | --- |
| Cadastro de usuário | `UserService.register` consulta e-mail existente, faz `commit` antes de chamar `UserRepository.create`. O repositório faz `commit` + `refresh`. Em `IntegrityError`, o service faz `rollback`, consulta o e-mail de novo e converte em 409 se o e-mail já existir; se não existir, relança. Depois do sucesso, loga, audita e apaga `users:list:*`. |
| Login | `UserRepository.get_by_email` lê o usuário; o service faz `commit` antes de comparar a senha. Leitura não altera cache. |
| Atualização de usuário | O service altera campos da entidade e chama `UserRepository.update`, que faz `commit` + `refresh`. Em `IntegrityError`, faz `rollback`; se o novo e-mail estiver em uso, devolve 409, senão relança. Depois loga, audita e apaga item e listagens do usuário. |
| Produto (criar, atualizar, desativar) | `ProductRepository.create` ou `update` faz `commit` + `refresh`. A invalidação de cache vem depois do commit. |
| Criação de pedido | O service lê todos os produtos e valida antes de criar a entidade. `OrderRepository.add` faz um `commit` + `refresh` com pedido e itens em cascade. Depois loga, audita e apaga a listagem do usuário. |
| Criação de link | `_get_owned_order` lê o pedido; o service faz `commit` antes do lock. `lock_for_payment` executa `UPDATE` no-op e `SELECT` com `populate_existing=True`. Se houver pagamento pendente, a conciliação pode commitar em `_mark_order_paid`/`_mark_payment_failed`. Antes de criar uma nova sessão no Stripe há outro `commit`; `PaymentRepository.create` faz `commit` + `refresh`. A invalidação de cache de pedidos só acontece quando `_mark_order_paid` confirma o pedido. |
| Verificação de pagamento | Se o último pagamento já está `PAID`, retorna sem escrever. Caso contrário, faz `commit` antes de consultar o gateway; `_mark_payment_failed` e `_mark_order_paid` fazem seus próprios commits quando mudam estado. Invalida cache de pedido ao confirmar. |
| Webhook | Lê pagamento e valida idempotência/estado sem commit inicial. Escritas passam por `_mark_payment_failed`/`_mark_order_paid`, que commitam. Eventos ignorados, rejeitados ou repetidos não escrevem. Cache de pedido é invalidado ao confirmar. |

Alguns efeitos desse arranjo:

- A checagem de e-mail antes do insert não é a garantia contra corrida; a constraint única é. O tratamento de `IntegrityError` faz rollback e consulta o e-mail de novo para só então responder 409. Se o erro de integridade não estiver acompanhado de e-mail existente, ele sobe.
- Na criação de pedido, produtos repetidos têm quantidades somadas depois de cada item passar pela validação individual. O limite de quantidade é aplicado por item do payload, não novamente na soma consolidada. Todos os produtos são resolvidos antes de montar o `Order`; id inexistente gera 404 e produto inativo gera 400 antes de qualquer persistência. O preço unitário é copiado para `OrderItem.unit_price_cents` no momento da leitura, sem lock no produto.
- `lock_for_payment` existe para serializar a checagem local de pagamento pendente enquanto a transação está aberta. Quando já existe um pendente, a chamada de `get_payment_details` para decidir entre reusar, falhar ou confirmar acontece antes de o lock ser liberado. Quando não há pendente reutilizável, o service commita antes de chamar `provider.create_payment_link`. Em `verify`, também há commit antes de `get_payment_details`.
- Como não há idempotency key do Stripe nem lock distribuído, duas requisições concorrentes de `create-link` para o mesmo pedido sem pendente podem passar pela checagem e criar duas Checkout Sessions diferentes. A constraint `uq_payments_order_provider_link` em `(order_id, provider, provider_payment_link_id)` impede registrar o mesmo link do gateway duas vezes, mas não impede duas sessões distintas para o mesmo pedido. Em SQLite, qualquer `UPDATE` trava o banco inteiro para escrita, então a concorrência é ainda menos granular que em PostgreSQL/MySQL.
- A invalidação de cache acontece fora da transação SQL, depois do commit. Rollback não desfaz invalidação nem uma gravação de cache já feita; com Redis fora, o TTL é o único limite para dado antigo. A janela de cache explícito também permite que uma leitura concorrente grave valor antigo depois da invalidação.
- `_mark_order_paid` altera `Payment.status`, `Order.payment_status` e `Order.status` no mesmo commit quando há mudança. `PaymentStatus.PAID` não é rebaixado; um pagamento `PENDING` vira `FAILED` em `_mark_payment_failed`, que só age se o pagamento ainda estiver pendente. `_mark_order_paid` chama `invalidate_order_cache` mesmo quando parte do estado já estava paga.
- Repetição de `verify` com o último pagamento já `PAID` retorna o estado atual sem consultar o gateway; no webhook, pagamento já `PAID` retorna `already_processed`. Evento terminal repetido para pagamento já `FAILED` também retorna `already_processed`. Isso não impede que um pagamento `FAILED` seja promovido a `PAID` por um evento pago posterior, comportamento coberto por testes. Um evento `expired` depois de `PAID` não rebaixa o pagamento.
- Não há outbox, eventos de domínio nem compensação entre banco, cache e Stripe. Logs e auditoria são efeitos colaterais síncronos do processo, e cada recurso externo tem sua própria vida.

## Cache por dentro

O cache fica nos services, com constantes de chave e TTL em cada arquivo (`app/services/products.py`, `users.py`, `orders.py`). O README tem a tabela de chaves, TTLs e invalidações em [Cache](../README.md#cache); aqui interessa o caminho interno.

Leitura: o service monta a chave, chama `cache.get`, recebe `None` ou um valor já desserializado pelo `RedisRepository` e tenta `model_validate` (ou validação manual de lista/dict) para o schema esperado. Se a validação falhar, registra aviso, apaga a chave e trata como miss. Em miss, busca no repository, converte para DTO, chama `cache.insert(key, dto.model_dump(mode="json"), ttl=...)` e retorna. Não há cache negativo para 404.

Escrita: cada service remove as chaves que podem ter ficado velhas usando `delete` para chave exata e `delete_pattern` para globs. `RedisRepository.delete_pattern` delega ao `RedisConnection`, que usa `SCAN` com `iter` e `UNLINK` em lotes de 100. O valor gravado é JSON; `json.dumps(..., default=str)` está em `RedisRepository.insert`, e entidades ORM nunca chegam ao Redis.

Falhas: `RedisRepository` captura `RedisError` em todas as operações e registra exceção no log de aviso, sem propagar. Um cache fora do ar vira miss em leitura e no-op em escrita/remoção. Erros de formato no payload são tratados pelos services e removem a chave. `PaymentService` recebe cache unicamente para chamar `invalidate_order_cache` quando o pedido é pago; os fluxos de pagamento não leem cache. Autenticação (`require_user`) também lê o banco direto, sem cache.

Não há métricas de hit/miss, cache de resposta HTTP, proteção contra stampede/singleflight, cache negativo, pub/sub, fila de invalidação, versionamento de chave ou transação entre banco e Redis. A tabela de TTLs e o efeito de invalidação perdida estão no README e nas limitações.

## Erros, autenticação, logs e CORS

### Erros

`DomainError` é a base das exceções de domínio. O handler global em `app/error_handlers.py` mapeia tipo exato para status e usa `{"detail": "..."}` como corpo. `PaymentGatewayError` do protocolo é convertido nos services para `PaymentProviderUnavailableError` (502) na criação/verificação; no router de webhook, qualquer falha durante a validação da assinatura vira 403. Detalhes do gateway e stack traces ficam nos logs, não na resposta. Exceções fora de `DomainError` e fora das `HTTPException` das rotas não têm tratamento central e saem como 500 do ASGI.

### Autenticação e autorização

O scheme é `OAuth2PasswordBearer(tokenUrl="/api/v1/users/auth/token")`. O JWT carrega `sub` e `exp`, assinado com HS256 usando `SECRET_KEY`. `decode_access_token` devolve `None` para token inválido/expirado; `UserService.require_user` busca o usuário pelo id e rejeita token de usuário removido com 401. Não há middleware de autorização nem claim de papel: cada operação decide dono/admin no service, exceto escrita de produto (`get_current_admin`) e listagem de usuários (`require_admin` chamado no handler). `require_user` não usa cache, então remoção e mudança de papel têm efeito imediato. O endpoint de refresh emite um novo JWT a partir de um JWT válido; não existe refresh token nem revogação.

### Validação

Schemas Pydantic cuidam da entrada HTTP e `response_model` da saída. Preço de produto aceita reais entre 0 (exclusivo) e 100.000; quantidade de item de pedido fica entre 1 e 100 por item do payload; pedido aceita de 1 a 50 itens. `CreatePaymentLinkRequest` e `VerifyPaymentRequest` usam `extra="forbid"` para rejeitar provedor, valor, moeda, status ou campos antigos; os demais schemas de entrada usam o comportamento padrão do Pydantic, que ignora campos extras.

### CORS e rate limit

`CORSMiddleware` vem de `app/main.py`, recebe `allow_origins` de `ORIGINS` e credenciais, métodos e headers fixos (`GET`, `PUT`, `POST`, `DELETE`, `PATCH`; `Authorization`, `Content-Type`; expõe `X-Total-Count`). O rate limit é um decorador `@rate_limit` em cada rota, com `limiter` global do slowapi, chave `get_remote_address` e janela de 6 requisições por minuto. O contador padrão é em memória, por processo; atrás de proxy reverso o IP remoto pode ser o proxy, e várias réplicas não compartilham contagem.

### Logs e auditoria

`logging.basicConfig(level=INFO)` configura saída textual no console; os loggers de módulo emitem mensagens operacionais e o Uvicorn mantém seus próprios logs. O logger `app.audit` usa `RotatingFileHandler` em `logs/audit.log` (10 MiB, 10 backups), com `propagate=False`, instalado no import de `app.main` se não houver handler. As chamadas a `log_audit` são explícitas; os campos são escritos como `chave=valor` e contêm ação, ator e ids/motivos controlados. Não são gravados senha, token, URL de pagamento nem payload completo do gateway. Com vários workers no mesmo host, os handlers escrevem no mesmo arquivo sem coordenação entre processos.

## Testabilidade

Os protocols `PaymentLinkProvider` e `CacheRepository` separam o domínio dos recursos externos. Para os testes, `tests/conftest.py` cria um `app` por teste, um arquivo SQLite em `tmp_path` com `NullPool`, substitui `app.database.engine` por esse engine e usa `TestClient` como context manager para executar o lifespan. Em seguida sobrescreve `get_db` para abrir sessões no engine temporário, `get_payment_provider` para devolver `FakeProvider` e `get_cache_repository` para devolver `FakeCacheRepository`.

O `FakeProvider` guarda detalhes por id de link e simula criação, consulta paga, aberta, expirada, cancelada, em processamento, erro de consulta e validação de assinatura (`valid-signature` + JSON). O `FakeCacheRepository` é um dicionário em memória com `insert`, `get`, `delete` e `delete_pattern` usando `fnmatch`; não implementa TTL nem Redis real. O `admin` é inserido direto no banco temporário, porque não existe rota de promoção. O rate limit é desligado por autouse fixture e religado/resetado nos testes que usam o fixture `rate_limit`.

Esse arranjo permite testar routers, services, autorização, commits, SQL e cache de forma integrada, sem Redis nem Stripe externos. O custo é que a suíte não exercita Redis real, expiração real de TTL, PostgreSQL/MySQL, chamadas ou latência reais do Stripe, retry do gateway nem contenção concorrente de escritas. Esses pontos ficam como cobertura ausente, não como comportamentos garantidos.

## Processo, implantação e evolução

O desenho pressupõe um processo ASGI com seu próprio engine, pool Redis, limitador, instância Stripe e handler de auditoria. Multiplicar workers do Uvicorn ou réplicas duplica esses recursos; o que é compartilhado de fato é o banco e, se todos apontarem para o mesmo servidor, o Redis. O rate limit continua isolado por processo. Em múltiplos workers no mesmo host, vários `RotatingFileHandler` podem escrever e rotacionar o mesmo `logs/audit.log` sem coordenação; em containers/replicas, cada instância tende a ter seu próprio arquivo local.

SQLite serve bem ao desenvolvimento e aos testes, mas não é uma escolha adequada para vários escritores concorrentes em produção. `app/database.py` normaliza URLs comuns de PostgreSQL e MySQL para `asyncpg` e `aiomysql` no import; qualquer driver fora dos suportados falha no import com `ValueError`.

Não existe pipeline de migração, health check, sinal de readiness, worker de background nem job assíncrono de pagamento. O webhook é processado dentro da requisição HTTP e só responde depois de atualizar o banco. `Base.metadata.create_all` cria tabelas ausentes; mudanças em tabelas existentes precisam de migração própria (Alembic ou equivalente).

O Dockerfile instala Poetry e dependências e leva para a imagem `pyproject.toml`, `poetry.lock` e `app/`; o `CMD` é `uvicorn app.main:app --host 0.0.0.0 --port 8000`. Arquivos `.env`/`.env.*`, dados de runtime (`logs/`, SQLite) e credenciais Stripe/Redis não estão na imagem: vêm do ambiente em runtime, e os dados precisam de volumes para persistir. O container roda como usuário padrão (root) e não tem `HEALTHCHECK`. Os comandos de execução e volumes estão em [Docker](../README.md#docker).

## Escolhas e custos

Monólito modular com services no centro foi a opção para manter o fluxo inteiro rastreável em um processo e controlar transações SQL no ponto da operação. O custo aparece em alguns acoplamentos: `payments` importa `invalidate_order_cache` de `orders`, não há contrato de eventos entre módulos e a base `PaymentService` concentra três fluxos. Para o tamanho atual, isso é mais direto do que montar mensageria e projeções.

Repositories concretos dentro dos services reduzem indireção: o service instancia `UserRepository(db)`, `OrderRepository(db)` etc. e usa os protocols de `interfaces.py` apenas como tipo. A consequência é que não há troca de repositório nos testes nem teste unitário de service sem banco; a suíte atual é de integração HTTP com SQLite. Os pontos de substituição reais são cache, provedor, sessão e engine nos fixtures.

O cache explícito nos services deixa chaves, TTLs e invalidação perto da regra que muda o dado. Em troca, cada service repete helpers e chaves e não existe invalidação centralizada nem cache de resposta HTTP. A janela entre commit e invalidação, a possibilidade de leitura concorrente regravar valor antigo e a perda de invalidação com Redis fora são aceitas porque os TTLs são curtos; não há métricas nem proteção contra stampede para medir ou mitigar isso.

Redis é opcional para rodar, mas as variáveis de configuração são obrigatórias no `Settings` atual. A API continua respondendo sem o servidor Redis, o que é útil no desenvolvimento e em falhas parciais; o preço é que a saúde do cache não aparece em endpoint algum e uma invalidação falha não é reenviada.

O provedor síncrono atrás de `run_in_threadpool` mantém o protocolo alinhado ao SDK da Stripe e simples de substituir nos testes. O custo é que cada chamada lenta ocupa uma thread do pool e a requisição fica esperando; não há retry, backoff, circuit breaker ou timeout próprio da aplicação. `stripe.api_key` global no SDK também limita a uma conta Stripe por processo.

Commits explícitos sem Unit of Work deixam claro onde cada transação termina, mas espalham `commit`/`refresh` por repositories e services, inclusive commits defensivos antes de chamadas externas ou locks. É fácil esquecer um commit ou manter transação aberta durante I/O; operações que combinam gateway e banco não são atômicas. O lock de pagamento fica limitado ao banco e é liberado antes da criação de nova sessão no Stripe, então concorrência real depende do comportamento do banco e não de idempotência do gateway.

Limite de taxa em memória e auditoria em arquivo local têm custo operacional baixo e nenhuma dependência extra em desenvolvimento. Em produção, rate limit atrás de proxy/múltiplas réplicas precisa de armazenamento compartilhado e IP confiável; auditoria precisa de agregação central, e a rotação local por processo não é segura para vários escritores no mesmo arquivo. Essas escolhas combinam com a proposta de um serviço pequeno, mas não substituem infraestrutura de borda e observabilidade.

`create_all` no startup e Docker enxuto tornam o ambiente local reproduzível rápido. Em troca, a evolução de schema é manual, o container roda como root e faltam health check e pipeline de CI no repositório. `APP_ENV` é apenas validado (`dev`/`prod`); não altera logging, CORS, cache nem outro comportamento nesta versão.

## Arquivos do projeto

| Arquivo | Responsabilidade |
| --- | --- |
| `main.py` | Reexporta `app` de `app.main`, permitindo `uvicorn main:app`. |
| `app/main.py` | Cria o FastAPI, registra CORS, routers, exception handlers, configura logging e o handler de auditoria no import, e define o `lifespan` que aninha banco e Redis. |
| `app/config.py` | `Settings` com `pydantic-settings`, `.env` na raiz do projeto, `env_ignore_empty=True` e `get_settings` com `lru_cache`. |
| `app/database.py` | Normaliza `DATABASE_URL`, cria engine assíncrono e `SessionLocal`, define `get_db` e `database_lifespan` (`create_all`/`dispose`). |
| `app/cache.py` | `RedisConnection` (get, set com TTL, delete, delete_pattern com SCAN/UNLINK, close) e `redis_lifespan`. |
| `app/repositories/cache.py` | `RedisRepository`: serialização JSON, captura de `RedisError`, implementação do protocolo `CacheRepository`. |
| `app/dependencies.py` | Scheme OAuth2, fábricas de service, `get_cache_repository`, `get_db`, `get_current_user`, `get_current_admin`, `get_payment_provider`. |
| `app/routers/` | Routers de usuários (incluindo `/auth/token` legado), produtos, pedidos, pagamentos e webhooks. |
| `app/schemas/` | Schemas Pydantic de entrada/saída e helpers `brl_to_cents`/`cents_to_brl`. |
| `app/models/` | Models SQLAlchemy, relacionamentos e constraints de `users`, `products`, `orders`, `order_items` e `payments`. |
| `app/repositories/interfaces.py` | Protocols de repositórios e cache. |
| `app/repositories/users.py`, `products.py`, `orders.py`, `payments.py` | Implementações SQLAlchemy com consultas, commits, refresh e `lock_for_payment`. |
| `app/services/users.py` | Cadastro, login, refresh, autenticação, autorização e CRUD de perfil/listagem com cache. |
| `app/services/products.py` | Catálogo, exclusão lógica, conversão de preço e cache de produto/listagem. |
| `app/services/orders.py` | Criação de pedido com preços do banco, snapshot de itens, consulta com dono/admin, cache e `invalidate_order_cache`. |
| `app/services/payments.py` | `PaymentService` (base) + `PaymentLinkService`, `PaymentVerificationService`, `PaymentWebhookService`; transições, idempotência e cache de pedido. |
| `app/payment_providers/` | `PaymentGatewayError`, TypedDicts, protocolo `PaymentLinkProvider`, `build_payment_provider` e `StripePaymentLink`. |
| `app/security.py` | Hash/verificação bcrypt, criação e decodificação JWT HS256. |
| `app/rate_limit.py` | `Limiter` global (slowapi) com `get_remote_address` e decorador `rate_limit` de 6/min. |
| `app/audit.py` | `log_audit`: logger `app.audit`, mensagem `action=... actor_id=... chave=valor`. |
| `app/exceptions.py` | `DomainError` e subclasses de domínio. |
| `app/error_handlers.py` | Mapa de exceção para status HTTP e registro do handler global. |
| `app/enums.py` | `PaymentStatus` e `OrderStatus`. |
| `tests/conftest.py` | Fixtures de engine SQLite temporário, `TestClient`, fakes de provedor/cache, usuários/admin e rate limit. |
