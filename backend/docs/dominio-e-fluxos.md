# Domínio e fluxos

Voltar ao [README](../README.md). As regras que não mudam quando uma rota é renomeada estão aqui: colunas, constraints, estados, permissões e a ordem em que cada operação de pagamento mexe no banco. A montagem dos objetos e o passo a passo HTTP estão em [Arquitetura e operação interna](arquitetura.md).

## Sumário

- [Modelo de dados](#modelo-de-dados)
- [Usuários](#usuários)
- [Produtos](#produtos)
- [Pedidos e itens](#pedidos-e-itens)
- [Pagamentos](#pagamentos)
- [Fluxos](#fluxos)
- [Cadastro, login e perfil](#cadastro-login-e-perfil)
- [Catálogo](#catálogo)
- [Criação de pedidos](#criação-de-pedidos)
- [Links de pagamento](#links-de-pagamento)
- [Verificação de pagamento](#verificação-de-pagamento)
- [Webhooks](#webhooks)

## Modelo de dados

```mermaid
erDiagram
    USER ||--o{ ORDER : faz
    USER ||--o{ PAYMENT : registra
    ORDER ||--|{ ORDER_ITEM : contem
    PRODUCT ||--o{ ORDER_ITEM : referenciado
    ORDER ||--o{ PAYMENT : recebe
```

`users` é referenciada por `orders.user_id`, `payments.user_id` e indiretamente pelos itens. `order_items` guarda o vínculo entre pedido e produto mais o preço unitário em centavos do momento da compra. `payments` pertence a um pedido e a um usuário. Os nomes de tabela são `users`, `products`, `orders`, `order_items` e `payments`.

### Usuários

`users` tem `id` inteiro autoincrementado, `full_name` até 100 caracteres, `email` único e indexado até 255, `hashed_password` com o hash bcrypt, `role` e `created_at` preenchido pelo banco.

O papel é gravado como `user` ou `admin`. O enum Python `UserRole` tem os membros `USER` e `ADMIN`, mas o `SAEnum` usa `values_callable` para persistir os valores minúsculos; a API também devolve `role` como `user` ou `admin`. Cadastro público sempre cria `user`. Não existe rota para promover, rebaixar ou apagar usuário; nos testes e em operação, um admin é inserido diretamente no banco.

`UserRead` expõe só `id`, `full_name`, `email` e `role`. O hash nunca sai na resposta. A atualização parcial (`UserUpdate`) aceita `full_name` de 3 a 100 caracteres e `email` válido; campo ausente ou `null` é ignorado, então não há como limpar um campo mandando `null`. Trocar o e-mail para outro já cadastrado retorna 409, e a constraint única do banco é a última palavra em caso de corrida.

### Produtos

`products` tem `id`, `name` até 140 caracteres, `description` opcional até 2000, `price_cents` inteiro, `is_active` booleano com valor inicial `true` e `created_at` do banco.

O preço não é armazenado como decimal. A entrada HTTP recebe reais em `float`, exige `price > 0` e `price <= 100.000`, e converte com `round(price * 100)` para centavos. A saída faz `price_cents / 100`. No banco e no Stripe o valor circula em centavos inteiros; a conversão para reais fica só na borda HTTP.

`is_active` implementa exclusão lógica. Criar produto já nasce ativo; `PATCH /api/v1/products/{id}` pode alterar nome, descrição, preço e `is_active`; `DELETE /api/v1/products/{id}` apenas muda `is_active` para `false` e devolve o registro. Produto inativo continua disponível em `GET /api/v1/products/{id}`, mas fica fora da listagem pública. A listagem ordena por `id`, aceita `skip` (padrão 0) e `limit` (padrão 50), devolve só ativos e informa o total de ativos em `X-Total-Count`.

### Pedidos e itens

`orders` tem `id`, `user_id` apontando para `users`, `status`, `payment_status`, `total_cents` inteiro com `CHECK (total_cents >= 0)` e `created_at` do banco. `status` e `payment_status` são strings; os valores conhecidos são `PENDING`, `CONFIRMED` e `CANCELLED` para pedido, e `PENDING`, `PAID` e `FAILED` para pagamento. Não há rota de cancelamento; `CANCELLED` existe no enum `OrderStatus`, mas não é atribuído por nenhum fluxo HTTP.

`order_items` tem `order_id`, `product_id`, `quantity` e `unit_price_cents`. O relacionamento do pedido com os itens usa `cascade="all, delete-orphan"` e carregamento `selectin`. `unit_price_cents` é um snapshot: alterar o preço do produto depois não muda pedidos já criados.

A entrada de `POST /api/v1/orders` aceita de 1 a 50 itens. Cada item traz `product_id` e `quantity` entre 1 e 100. Se o mesmo `product_id` aparecer mais de uma vez no payload, as quantidades são somadas para formar um único `OrderItem` e um único item na resposta. O limite de 100 é aplicado a cada entrada do payload, não de novo à soma consolidada; portanto, dois itens de quantidade 60 viram um item de quantidade 120. O total é a soma de `price_cents * quantity` usando o preço lido do banco, nunca um valor enviado pelo cliente. Campos extras no JSON de pedido são ignorados pelo Pydantic; não existe campo de preço no schema.

`OrderRead` devolve `id`, `user_id`, `status`, `payment_status`, `total` em reais, `created_at` e os itens com `product_id`, `quantity` e `unit_price` em reais. Pedido nasce com `status=PENDING` e `payment_status=PENDING`; uma falha de pagamento não muda o pedido, e a confirmação muda o pedido para `CONFIRMED` e `payment_status=PAID`. A listagem de pedidos é sempre do usuário autenticado, ordenada do mais recente (`id` desc) para o mais antigo.

### Pagamentos

`payments` tem `id`, `order_id` e `user_id` com chaves estrangeiras, `provider`, `amount_cents`, `currency`, `status`, `created_at`, `payment_link_uri`, `provider_payment_link_id` e `provider_payment_id` opcional.

O valor e a moeda são definidos pelo servidor. A criação de link usa `order.total_cents` e grava `currency="BRL"`, `provider="stripe"` e `status="PENDING"`. O cliente envia apenas `order_id`; `provider`, valor, moeda e status não fazem parte do payload. `payment_link_uri` é a URL do Checkout, `provider_payment_link_id` é o id da Checkout Session no Stripe, e `provider_payment_id` é preenchido quando o gateway informa o pagamento (`payment_intent` no Stripe, ou o id da sessão como fallback). `user_id` é o usuário autenticado que disparou a criação; no fluxo normal é o dono do pedido. Um admin que cria link para pedido de terceiro gera um pagamento com o `user_id` e os dados de cliente (`full_name` e `email`) do admin, porque `create_payment` usa `current_user`.

A coluna `provider` fica como `"stripe"` para preservar bases existentes e participa da constraint única `uq_payments_order_provider_link` em `(order_id, provider, provider_payment_link_id)`. Essa constraint impede repetir o mesmo id de link do gateway para o mesmo pedido; não impede dois links Stripe diferentes para o mesmo pedido e não existe uma constraint que garanta um único pagamento `PENDING` por pedido. As consultas atuais filtram `provider == "stripe"` e ignoram registros legados de outro provedor.

O pagamento pendente de um pedido é o registro `provider == "stripe"` mais recente com `status == "PENDING"`. A verificação direta, por outro lado, busca o pagamento `stripe` mais recente do pedido independentemente do status.

Toda transição de pagamento passa por dois helpers:

- `_mark_order_paid` define `payment.status=PAID`, `order.payment_status=PAID` e, se o pedido ainda não estava pago, `order.status=CONFIRMED`. Se algum dos dois ainda não estava pago, faz um único `commit`; depois invalida o cache do pedido e da listagem do usuário. Um pagamento `PAID` não é rebaixado.
- `_mark_payment_failed` só age se `payment.status` for `PENDING`: muda para `FAILED`, faz `commit`, registra log e auditoria. Pedido e cache de pedido não são alterados.

O estado observado segue este desenho:

```mermaid
stateDiagram-v2
    [*] --> PENDING: link criado
    PENDING --> PAID: verify ou webhook confirma
    PENDING --> FAILED: link terminal sem pagamento
    FAILED --> PAID: verify ou webhook confirma depois
    PAID --> PAID: evento repetido não altera
    FAILED --> FAILED: evento terminal repetido não altera
```

O caminho `FAILED --> PAID` não é hipotético: um webhook pago ou um `verify` que consulte o gateway e receba `is_paid` promove um pagamento já marcado como `FAILED`; os testes cobrem pagamento assíncrono posterior à falha.

## Fluxos

### Cadastro, login e perfil

`POST /api/v1/users` recebe `full_name` de 3 a 100 caracteres, `email` válido e `password` de 8 a 64 caracteres. O service verifica se o e-mail já existe, faz hash bcrypt fora do event loop, insere com `role=user` e devolve 201 com `UserRead`. Em conflito, a constraint única pode gerar `IntegrityError`; o service faz rollback, consulta o e-mail e devolve 409 se ele estiver cadastrado, ou relança o erro se a causa não for essa. O cadastro invalida `users:list:*`.

O login existe em `POST /api/v1/users/auth/token` e no legado `POST /api/v1/auth/token`, que fica fora do schema OpenAPI. Os dois usam formulário OAuth2 com `username` contendo o e-mail e `password`. Usuário inexistente e senha errada produzem o mesmo 401 (`invalid credentials`). A verificação bcrypt roda em threadpool. O retorno é `access_token` e `token_type: bearer`; o JWT carrega `sub` com o id e `exp`, assinado com HS256.

Toda rota que pede `get_current_user` valida o JWT e busca o usuário pelo id no banco. Token expirado, assinatura inválida ou usuário removido dão 401. O papel usado nas checagens é o do banco, não uma claim do token. `POST /api/v1/users/auth/refresh-token` exige um JWT válido e emite outro JWT para o mesmo usuário; não há refresh token separado, rotação nem lista de revogação.

O perfil pode ser lido em `/api/v1/users/me`, que retorna o usuário autenticado, ou em `GET /api/v1/users/{user_id}`, permitido para o próprio usuário e para `admin`. A consulta por id usa cache `users:item:{user_id}` com TTL de 120s, mas a checagem dono/admin acontece antes de olhar o cache. `PATCH /api/v1/users/{user_id}` também é restrito ao dono ou `admin`, altera apenas os campos não nulos enviados e invalida o item e as listagens de usuários. A listagem `GET /api/v1/users` chama `require_admin` antes de consultar e pagina com `skip`/`limit`; `users:list:*` tem TTL de 60s.

### Catálogo

As rotas de leitura são públicas: `GET /api/v1/products` e `GET /api/v1/products/{product_id}`. A listagem consulta apenas ativos e devolve `X-Total-Count`; o detalhe devolve inclusive produto inativo. As duas usam cache (`products:item:{id}` por 300s e `products:list:{offset}:{limit}` por 60s) e caem para o banco em miss ou payload inválido.

Criar, alterar e desativar exigem `admin` via `get_current_admin`. Exemplo de criação:

```http
POST /api/v1/products
Authorization: Bearer <token-admin>
Content-Type: application/json

{
  "name": "Teclado mecânico",
  "description": "Switch azul",
  "price": 199.9
}
```

O service grava `price_cents=19990`, registra auditoria, remove `products:list:*` e responde 201 com `price: 199.9`. O `PATCH` é parcial: só altera campos não nulos; `description=null` não limpa a descrição, e `is_active=false` desativa pela mesma rota. O `DELETE` desativa e devolve o produto com `is_active: false`. Em `PATCH` e `DELETE`, o service remove `products:item:{id}` e `products:list:*` depois do commit. Produto inexistente em qualquer dessas rotas gera 404. Não há remoção física de produto pela API.

### Criação de pedidos

`POST /api/v1/orders` exige Bearer e usa o usuário do token como dono. Exemplo com produto repetido:

```http
POST /api/v1/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    {"product_id": 1, "quantity": 2},
    {"product_id": 1, "quantity": 1}
  ]
}
```

O service primeiro carrega cada produto distinto referenciado no payload. Depois percorre os itens: produto inexistente gera 404, produto inativo gera 400, e as quantidades do mesmo `product_id` são acumuladas. Só depois de validar tudo cria o `Order` com `status=PENDING`, `payment_status=PENDING` e os `OrderItem` com o preço unitário do banco e o total calculado. Não existem controle de estoque nem reserva de produto; duas compras podem usar o mesmo produto enquanto ele estiver ativo.

O commit é um só no `OrderRepository.add`, com os itens em cascade. A resposta é `OrderRead` com um único item para o exemplo acima, `quantity: 3`, `unit_price` igual ao preço unitário do produto e `total` igual a preço unitário vezes 3. Depois do commit o service invalida `orders:list:{user_id}:*`. A leitura de um pedido específico usa cache `orders:item:{order_id}` por 60s e sempre verifica dono ou `admin`; a listagem `GET /api/v1/orders` mostra apenas os pedidos do próprio usuário e usa cache `orders:list:{user_id}:{offset}:{limit}` por 30s.

### Links de pagamento

`POST /api/v1/payments/create-link` recebe só `order_id`; campos extras são rejeitados com 422 por `extra="forbid"`. O fluxo no service é este:

1. `_get_owned_order` busca o pedido e aceita o dono ou `admin`. Pedido inexistente dá 404; pedido de terceiro sem ser admin dá 403. Em seguida o service faz `commit` e chama `OrderRepository.lock_for_payment`.
2. `lock_for_payment` executa um `UPDATE` no-op (`orders.status = orders.status`) e relê o pedido com `populate_existing=True`. Esse `UPDATE` adquire o lock de escrita do banco para a linha do pedido enquanto a transação estiver aberta. Ele não é um lock distribuído.
3. O pedido precisa estar com `status=PENDING` e `payment_status` diferente de `PAID`; caso contrário é 400 (`payment link can be created for pending order` ou `order is already paid`). Depois disso, `_require_provider` devolve 502 se `STRIPE_API_KEY` não configurou provedor.
4. O service busca o pagamento `PENDING` mais recente do pedido no provedor Stripe. Se existir, consulta `get_payment_details` do link no gateway, em threadpool, e decide:
   - gateway informa `is_paid`: grava `provider_payment_id` (usando `raw_payment_id`, ou o id da sessão se faltar), chama `_mark_order_paid`, registra auditoria e devolve 400 `order is already paid` para a tentativa de criar outro link. Aqui, ao contrário de `verify` e do webhook, o valor e a moeda informados pelo gateway não são reconferidos antes de confirmar.
   - gateway informa `is_open`: devolve 200 com o mesmo `payment_link`, `provider_payment_link_id`, `amount` e `currency` já registrados, sem criar outro pagamento e sem invalidar cache de pedido.
   - gateway informa `is_terminal_unpaid`: chama `_mark_payment_failed` (só altera se ainda estiver `PENDING`), registra a falha e segue adiante para criar um link novo. No adaptador Stripe real isso corresponde a `status == "expired"`; o fake dos testes também simula `cancelled` e `failed`.
   - gateway não está pago, nem aberto, nem terminal: é tratado como pagamento em processamento; responde 400 `payment is being processed` e não muda estado.
5. Sem pagamento pendente reutilizável (inexistente ou recém-marcado `FAILED`), o service faz `commit` para liberar a transação e chama `provider.create_payment_link` em threadpool com o id do pedido, `order.total_cents`, nome e e-mail do usuário autenticado. O Stripe cria uma Checkout Session com `success_url` e `cancel_url` montadas a partir de `BASE_URL`. Erro do gateway (`PaymentGatewayError`) vira 502 `PaymentProviderUnavailableError` e é auditado; a resposta não traz detalhes internos do Stripe.
6. Com o link criado, o service insere `Payment` com `order_id`, `user_id=current_user.id`, `provider="stripe"`, `amount_cents=order.total_cents`, `currency="BRL"`, `status="PENDING"`, `payment_link_uri` e `provider_payment_link_id`. O `PaymentRepository.create` faz `commit` e `refresh`; a resposta 200 traz `order_id`, `amount` em reais, `currency`, `payment_link` e `provider_payment_link_id`.

O lock fica ativo durante a checagem do pagamento pendente e a consulta ao gateway para decidir se o link existente foi pago, está aberto ou expirou. Quando não há um link reutilizável, ele é liberado pelo `commit` antes da chamada que cria a Checkout Session. Duas requisições concorrentes de `create-link` para o mesmo pedido sem pendente podem, portanto, passar pela checagem e criar duas sessões Stripe distintas; a constraint única só barra registrar o mesmo id de link duas vezes. Não há idempotency key no Stripe nem lock distribuído. Em SQLite o lock de escrita é de banco, não de linha, o que torna a concorrência ainda menos granular.

As rotas públicas `GET /api/v1/payments/success` e `GET /api/v1/payments/failed` são apenas URLs de retorno do Checkout. Elas devolvem uma mensagem e não confirmam, falham nem consultam pagamento; quem confirma é `verify` ou o webhook.

### Verificação de pagamento

`POST /api/v1/payments/verify` recebe `order_id` e `payment_id` (o id da Checkout Session) e rejeita campos extras com 422. O fluxo:

1. Confere acesso ao pedido como dono ou `admin`; exige provedor configurado (502 se não houver); busca o pagamento `stripe` mais recente do pedido. Se não existir pagamento local, responde 404 e audita `payment.verification_rejected` com motivo `payment_not_found`. Não cria link nem pagamento.
2. Se o pagamento mais recente já está `PAID`, responde 200 com `payment_status=PAID`, `order_status` atual do pedido e `payment_id=payment.provider_payment_id or payload.payment_id`, sem chamar o gateway e sem escrever. Esse retorno antecipado não revalida o `payment_id` recebido contra o link local.
3. Caso contrário, faz `commit` e consulta `get_payment_details(payload.payment_id)` no provedor, em threadpool. Falha do gateway vira 502 com auditoria `payment.verification_failed` motivo `provider_error`.
4. O id devolvido pelo gateway (`provider_payment["payment_id"]`, que no Stripe é a sessão encontrada) precisa ser igual ao `provider_payment_link_id` do pagamento local. Se não for, o service busca um pagamento local por aquele id de link: se existir e pertencer a outro usuário, responde 403 (`payment does not belong to this user`); em qualquer outro caso (link de outro pedido do mesmo usuário ou link desconhecido), responde 400 (`payment does not belong to this order`). Os dois casos são auditados com motivos distintos.
5. Se o gateway diz `is_paid`, o valor em centavos precisa ser igual a `payment.amount_cents` (400 `payment amount does not match order amount`). A moeda só é comparada quando o gateway devolve moeda preenchida: é normalizada para maiúsculas e, se diferente de `payment.currency`, dá 400 `payment currency does not match order currency`. Com os valores batendo, grava `provider_payment_id` (`raw_payment_id` ou o id da sessão), chama `_mark_order_paid`, audita `payment.verified` e devolve 200 com `payment_status=PAID`, `order_status` atualizado e `payment_id`.
6. Se não está pago e o gateway sinaliza `is_terminal_unpaid` ou o pagamento local já está `FAILED`: marca como `FAILED` somente se ainda estava `PENDING`, audita `payment.verification_rejected` motivo `link_expired_or_cancelled` e responde 400 `payment link expired or cancelled`. Por causa da condição `payment.status == PaymentStatus.FAILED.value`, um pagamento local já falho também cai aqui quando o gateway não confirma pagamento.
7. Se não caiu no caso anterior e o gateway indica `is_open`, responde 400 `payment not completed`, sem mudar estado. Se o gateway não indica pago, aberto nem terminal, responde 400 `payment is being processed`, também sem mudar estado.

`verify` nunca cria um segundo pagamento nem altera o pedido sem que `_mark_order_paid` confirme. Uma confirmação por `verify` invalida `orders:item:{order_id}` e `orders:list:{user_id}:*`; uma rejeição de link expirado que só muda o pagamento para `FAILED` não invalida cache de pedido porque o pedido continua `PENDING`.

### Webhooks

A rota `POST /api/v1/payments/webhooks/stripe` não usa Bearer; a autenticação é a assinatura do Stripe. Como todas as outras, passa por `@rate_limit`. Se o provedor não estiver configurado, responde 502 antes de ler o corpo e audita `payment.webhook_unavailable`. Com provedor configurado, lê o corpo cru e o header `stripe-signature` (string vazia se ausente), chama `verify_webhook_signature` em threadpool e só processa o JSON se a assinatura e o segredo `STRIPE_WEBHOOK_SECRET` forem válidos. Qualquer exceção nessa validação, inclusive segredo ausente ou JSON inválido, responde 403 `invalid webhook signature`; o motivo não é exposto.

O `PaymentWebhookService.handle_webhook` classifica o objeto do evento antes de decidir:

- `link_id` é `data.object.id` convertido para string.
- `paid` é verdadeiro somente quando `type` é `checkout.session.completed` ou `checkout.session.async_payment_succeeded` e `payment_status == "paid"`.
- `terminal_unpaid` é verdadeiro quando `type` é `checkout.session.expired` ou `checkout.session.async_payment_failed`, ou quando `status == "expired"`; quando o evento é tratado como terminal sem pagamento, o motivo auditado é `async_payment_failed` no evento de falha assíncrona e `expired` nos demais.

A ordem das verificações importa:

1. Sem `link_id`, retorna `{"status": "ignored"}` com 200 e audita `missing_payment_reference`.
2. Procura um pagamento `stripe` com aquele `provider_payment_link_id`. Se não existir, retorna `ignored` com 200 e audita `unknown_payment`; link desconhecido é confirmado com 200 para o Stripe não reenviar o evento.
3. Se o objeto trouxer `metadata.order_id` não nulo e ele for diferente do `order_id` do pagamento local em string, retorna `{"status": "order_mismatch"}` com 200 e audita `webhook_rejected`. Essa checagem vem antes da idempotência, então um evento pago com metadata divergente não confirma nada.
4. Se o pagamento local já está `PAID`, retorna `already_processed` com 200 e audita `webhook_duplicate`, sem rebaixar estado e sem repetir checagem de valor ou moeda.
5. Se `terminal_unpaid` e não `paid`: um pagamento que já está `FAILED` devolve `already_processed` com 200; um pagamento `PENDING` é marcado como `FAILED` pelo helper, que commita e audita `payment.link_failed`, e a rota responde `processed`. O pedido continua `PENDING`.
6. Se não está pago (eventos informativos, sessão criada, pagamento assíncrono ainda pendente e outros eventos sem sucesso), retorna `ignored` com 200 e audita `payment_not_paid`, sem escrita.
7. Já no caso pago, o valor é conferido quando `amount_total` está presente: inteiro diferente de `payment.amount_cents` retorna `amount_mismatch` com 200, sem confirmar. A moeda, quando presente e não vazia, é comparada em maiúsculas com `payment.currency`; divergência retorna `currency_mismatch` com 200. Campos ausentes de valor ou moeda não bloqueiam a confirmação.
8. Se passou pelas checagens, grava `provider_payment_id` como `str(payment_intent or link_id)` e chama `_mark_order_paid`, que confirma pagamento e pedido e invalida o cache de pedidos. Retorna `{"status": "processed"}` com 200 e audita `webhook_processed`.

As respostas de status do processamento são sempre HTTP 200, inclusive `order_mismatch`, `amount_mismatch` e `currency_mismatch`, para o Stripe não ficar reenviando o mesmo evento; os erros esperados da rota são 403 na assinatura, 502 na ausência de provedor e 429 no rate limit; uma falha não tratada ainda pode virar 500 do ASGI. Quando `paid` e `terminal_unpaid` aparecem juntos em um objeto com status `expired`, a condição de pagamento efetivo prevalece sobre a de terminal sem pagamento, mas o evento ainda precisa passar por metadata, status local e checagem de valor/moeda.

`verify` e webhook são caminhos independentes de confirmação e convergem nos mesmos helpers. Um evento de pagamento pago pode confirmar tanto um pagamento `PENDING` quanto um que já foi marcado `FAILED`; depois que o pagamento está `PAID`, `verify` devolve o estado atual com 200 e um novo webhook devolve `already_processed`, sem rebaixar nada. Nenhum dos dois chama o outro, e o webhook é processado de forma síncrona dentro da requisição HTTP.
