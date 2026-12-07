# E-commerce

E-commerce em **FastAPI + SQLAlchemy** com pedidos e pagamentos via **Stripe Checkout** e **Razorpay Payment Link**, autenticação JWT e valores sempre calculados no servidor.

## Funcionalidades

- **Usuários**: cadastro, login (OAuth2 password + JWT Bearer), consulta/atualização do próprio perfil, listagem exclusiva de ADMIN. Senhas com hash bcrypt.
- **Produtos**: CRUD administrativo (criar/atualizar/desativar), listagem pública com paginação (`X-Total-Count`), preço em reais convertido para centavos no servidor.
- **Pedidos**: criados apenas com `product_id` + `quantity`; nomes, preços unitários e total são resolvidos no banco (`OrderItem` congela o preço da compra). Consulta restrita ao dono (ou ADMIN).
- **Pagamentos**: link por (pedido, provedor) com idempotência — pedir novamente reutiliza o link pendente em vez de gerar cobrança nova. Verificação sempre contra o gateway (consulta direta ou webhook assinado), com comparação de valor e moeda BRL. Estados: pedido `PENDING → CONFIRMED`, pagamento `PENDING → PAID`.
- **Webhooks**: `POST /api/v1/payments/webhooks/{stripe|razorpay}` verificam assinatura (HMAC) antes de processar; eventos repetidos são ignorados.
- **Rate limit**: cada endpoint da API permite até 6 requisições por minuto, por endereço IP; excesso retorna HTTP 429.

## Como executar

```bash
python -m venv .venv

source .venv/bin/activate

pip install fastapi uvicorn sqlalchemy pydantic pydantic-settings stripe razorpay pyjwt bcrypt email-validator python-multipart razorpay stripe slowapi

cp .env.example .env   

uvicorn main:app --reload
```

Documentação interativa: `http://localhost:8000/docs`.

## Variáveis de ambiente

As configurações vêm do ambiente do processo e, em desenvolvimento, do arquivo `.env` na raiz do projeto (carregado independentemente do diretório de onde a aplicação é iniciada). Copie `.env.example` para `.env` e preencha os valores; o `.env` não é versionado.

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `APP_ENV` | sim | `dev` ou `prod`. |
| `BASE_URL` | sim | URL pública base, usada nas URLs de retorno dos gateways. |
| `DATABASE_URL` | sim | Compatível com SQLite, PostgreSQL e MySQL via SQLAlchemy. |
| `SECRET_KEY` | sim | Chave JWT com pelo menos 32 caracteres (gere com `openssl rand -hex 32`). |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | sim | Validade do token em minutos. |
| `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` | não | Credenciais Stripe (o provedor só é habilitado se a API key estiver presente). |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | não | Credenciais Razorpay. |

A aplicação falha na inicialização se qualquer variável obrigatória estiver ausente ou vazia. `SECRET_KEY` também precisa ter pelo menos 32 caracteres.

## Logs

A aplicação usa o módulo padrão `logging` do Python para registrar eventos relevantes de negócio, como cadastro de usuário, alterações de produtos, criação de pedidos e confirmação de pagamentos. O Uvicorn continua responsável pelos logs de acesso HTTP. As mensagens da aplicação são enviadas ao console (por padrão, `stderr`); os novos eventos de negócio incluem apenas informações de referência, como IDs, sem registrar senhas, tokens ou links de pagamento.

Em produção, o container ou serviço que executa a API deve encaminhar `stdout` e `stderr` ao sistema de logs da infraestrutura.

## Banco de dados

SQLite por padrão; o schema é criado idempotentemente na inicialização (`Base.metadata.create_all`). Para evolução de schema em produção, adote migrações versionadas (ex.: Alembic).

## Testes

```bash
pip install pytest
python -m pytest -q
```

A suíte usa SQLite em memória e provedores de pagamento fake (injeção via dependency overrides) — nenhuma chamada real de gateway.
