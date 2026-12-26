# Empório do Mercador — Frontend

Interface autoral de e-commerce para a E-commerce API, com identidade visual de RPG de exploração (floresta, madeira, pedra, cobre, prata e ouro). Todo o catálogo, autenticação, pedidos, pagamentos e painéis administrativos consomem exclusivamente os endpoints existentes no backend; nenhum dado é inventado e o backend não foi alterado.

## Stack

- Vite 7, React 19, TypeScript e React Router
- CSS próprio, responsivo e com foco em acessibilidade (navegação por teclado, marcos semânticos, `aria-live`, foco visível)
- Fontes locais via `@fontsource`: Pixelify Sans (títulos) e Atkinson Hyperlegible (texto), com licenças em `public/licenses/`
- Vitest, jsdom e Testing Library para testes unitários e de fluxos com `fetch` simulado
- Arte SVG pixelada autoral gerada localmente (`ProductArt`, logo, ícones, cenas e sprites); nenhum asset de terceiros é usado

## Como executar

Requisitos: Node.js 20+ e npm.

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

O app abre em `http://localhost:5173`.

### Configuração da API e CORS

`VITE_API_URL` define a URL pública da API, sem `/api/v1` — o cliente acrescenta o prefixo automaticamente. O padrão é `http://localhost:8000`, resultando em `http://localhost:8000/api/v1`.

- **CORS direto:** a origem do frontend (`http://localhost:5173` em desenvolvimento) precisa estar em `ORIGINS` no `.env` do backend, por exemplo `ORIGINS=["http://localhost:5173"]`.
- **Proxy do Vite:** como alternativa, defina `VITE_API_URL=/` no `.env` do frontend; o Vite encaminha `/api` para `http://localhost:8000` sem exigir CORS.
- Para produção, gere os arquivos estáticos com `npm run build` e publique `dist/` com fallback de SPA para `index.html`. A URL configurada em `VITE_API_URL` é embutida no build.

## Rotas

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `/` | Público | Home temática com destaques do catálogo ativo e entrada para as áreas da loja |
| `/catalogo` | Público | Catálogo ativo com busca e ordenação locais sincronizadas na URL |
| `/produto/:id` | Público | Detalhe do produto, quantidade de 1 a 100 e inclusão no saco |
| `/carrinho` | Público | Saco local com edição de quantidades, remoção e resumo |
| `/login`, `/cadastro` | Público | Entrada e criação de conta |
| `/conta` | Autenticado | Edição do próprio nome completo e e-mail |
| `/checkout` | Autenticado | Revisão do saco, sincronização com o catálogo e criação do pedido |
| `/pedidos` | Autenticado | Histórico paginado com atualização manual |
| `/pedidos/:id` | Autenticado | Itens, totais oficiais, status e ação de pagamento |
| `/pedidos/:id/pagamento` | Autenticado | Link de pagamento e verificação manual |
| `/admin/produtos` | Administrador | Listagem de ativos, cadastro, edição, desativação, reativação e consulta por código |
| `/admin/usuarios` | Administrador | Listagem paginada e edição de nome completo/e-mail |

`*` exibe a página de rota não encontrada. Visitantes são redirecionados ao login preservando o caminho interno; usuários sem papel `admin` recebem a tela “Sala restrita do mercador”.

## Contrato e limitações reais da API

- **Catálogo:** `GET /products` lista apenas produtos ativos com `skip`/`limit`, informa o total em `X-Total-Count` e não oferece busca, ordenação, filtros nem categorias. Esses recursos são locais, sobre os itens já carregados. O orçamento inicial é de até 5 requisições (1 página + 4 complementos), deixando margem no limite de 6/min; “Carregar mais” busca até mais 2 páginas. `GET /products/{id}` retorna inclusive produtos inativos e 404 se o produto não existir. O catálogo em cache respeita TTL mesmo quando completo, invalidações descartam respostas antigas em voo e o hook usa o cache válido para evitar piscar estado de carregamento.
- **Imagens e preço:** a API não possui campo de imagem, estoque, raridade ou categoria. A arte é gerada localmente a partir do nome e as faixas visuais Cobre/Prata/Ouro são apenas cosméticas, derivadas do preço (até R$ 100; acima de R$ 100 até R$ 1.000; acima de R$ 1.000).
- **Autenticação:** token JWT em `localStorage` (`emporio.token.v1`); o papel vem de `GET /users/me`. O refresh é proativo pelo `exp` via `POST /users/auth/refresh-token`; 401/403 em rotas autenticadas encerram a sessão, mas um 401 de token obsoleto (já renovado/trocado) é ignorado. Login/refresh rejeitam resposta sem `access_token` válido. A sessão é sincronizada entre abas pelo evento `storage`; somente o logout explícito limpa as sessões locais de pagamento. O cadastro cria papel `user` e faz login automático; se o login falhar após o cadastro, o usuário volta a `/login` com aviso e e-mail preenchido.
- **Saco:** persistido em `localStorage` (`emporio.cart.v1`), limitado a 50 produtos distintos, 1–100 unidades por item. Os preços são sincronizados com o catálogo quando disponível. `addItem` devolve o resultado de forma síncrona (sem depender da atualização assíncrona do estado) e alterações recebidas de outra aba não geram eco de escrita. A criação de pedido envia somente `{ items: [{ product_id, quantity }] }`.
- **Pedidos:** `OrderRead` não inclui nome nem imagem dos itens. A listagem usa apenas o cache local para nomes; o detalhe tenta até 4 consultas extras a `/products/{id}`, guarda 404 em cache negativo, aplica cooldown global de 60 s após 429, interrompe em erro e usa `Item #id` quando o nome não é resolvido. O total e as datas oficiais do pedido são sempre exibidos. Não há polling: atualizações e paginação (“Carregar mais”, 50 por página) são manuais.
- **Checkout:** sincroniza preços com o catálogo ativo antes do envio, bloqueia a confirmação se o catálogo completo não contiver algum item e, em erro, preserva o saco. Com o saco vazio, o catálogo não é consultado.
- **Pagamento (Stripe):** `POST /payments/create-link` gera um link; quando o pedido aguarda pagamento e não há sessão local, o link é solicitado uma única vez por montagem/pedido (protegido contra dupla execução em StrictMode e contra atualização de estado após desmontagem). A sessão fica em `localStorage` (`emporio.payments.v1`) com link, valor, moeda e `provider_payment_link_id`, e é reutilizada em novas visitas; um novo link só é gerado por ação explícita (“Gerar novo link”/“Tentar gerar link novamente”). O cliente só aceita URLs HTTPS de `checkout.stripe.com`, sem credenciais embutidas, e confere `order_id`, valor em centavos e moeda `BRL` contra o pedido oficial; sessões locais divergentes são descartadas e a tela usa sempre o total do pedido. A verificação só acontece pelo botão “Verificar pagamento”, enviando `{ order_id, payment_id }` com o id do link armazenado. Pedidos já pagos/confirmados ou cancelados não geram link. O Stripe retorna aos endpoints JSON do backend (`/api/v1/payments/success` e `/api/v1/payments/failed`), sem `session_id`; por isso a interface orienta voltar ao pedido e verificar manualmente. Erros como `order is already paid`, `payment is being processed`, `payment link expired or cancelled`, `payment not completed`, `payment not found`, 502 e 429 têm mensagens e próximos passos próprios.
- **Limite de requisições:** cada rota aceita 6 requisições por minuto por IP. O cliente deduplica GETs simultâneos idênticos (inclusive entre `apiGet` e `apiGetWithResponse`), usa cache curto de produtos/páginas, evita polling e exibe mensagem específica para 429. O backend não envia `Retry-After`; por isso o frontend usa mensagens de espera e cooldown local nas consultas extras de nomes. Ainda assim, em uso intenso (por exemplo, vários recarregamentos completos da SPA em sequência) o limite pode ser atingido; a interface orienta aguardar antes de tentar novamente.
- **Administração de produtos:** a listagem da API só mostra ativos; inativos podem ser consultados pelo código via `GET /products/{id}`. O formulário não expõe campos inexistentes (imagem, estoque, categoria), valida preço em reais entre R$ 0,01 e R$ 100.000,00 com até duas casas decimais e envia `description: ""` ao limpar a descrição, pois o PATCH não aceita `null`. Não existem endpoints para excluir produtos; o fluxo é desativar/reativar.
- **Administração de usuários:** somente listagem e edição de `full_name`/`email`. A API não permite criar, remover, alterar papel ou redefinir senha pelo painel, e a listagem não informa total conhecido — usa páginas de 50 com “Carregar mais usuários”. A edição do próprio administrador usa o mesmo fluxo de perfil do `AuthContext`.

## Estados de interface e acessibilidade

Todas as telas preveem carregamento, erro com ação de tentar novamente, vazio e sucesso, com títulos em hierarquia de cabeçalhos e `aria-busy` nas áreas em atualização. O viewport de avisos é uma região rotulada (“Avisos do empório”); cada toast usa `role="alert"` para erro/aviso e `role="status"` para os demais, e pausa o temporizador com cursor ou foco sobre o aviso. Diálogos de confirmação usam `role="alertdialog"`, focam “Cancelar” ao abrir, prendem o Tab, fecham com `Escape` e devolvem o foco ao gatilho (ou a um destino seguro). Formulários associam rótulos, dicas e erros via `aria-describedby`, marcam `aria-invalid`, anunciam erros com `role="alert"` e focam o primeiro campo inválido. O tooltip do cartão é visual (`aria-hidden`) e a descrição acessível fica num texto `sr-only` associado ao link; `Escape` dispensa o visual sem remover a descrição. O CSS garante contraste nos painéis de pergaminho e chips de faixa, alvos de toque maiores em ponteiro coarse, layout do carrinho em coluna até 1180 px, `prefers-reduced-motion` sem atrasos e foco visível no conteúdo principal.

## Testes e verificações

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

A suíte Vitest (16 arquivos, 113 testes) cobre utilitários (formatação, carrinho, validação, busca/ordenação, JWT, sessão de pagamento), erros e traduções da API, cliente HTTP (deduplicação, limpeza de requisições em voo, autenticação, 401/429, timeout/cancelamento/resposta inválida), cache e TTL do catálogo, `AuthContext`/`CartContext`/`ToastContext` (incluindo 401 obsoleto, sincronização entre abas, logout, `addItem` síncrono, pausa de toast), `ProtectedRoute`, hooks de pedido e nomes (cooldown 429, cache 404), e fluxos de `CheckoutPage`, `OrdersPage`, `OrderDetailPage`, `PaymentPage`, `ProductForm`, `UserEditForm`, `AdminProductsPage`, `AdminUsersPage`, formulários, diálogos e tooltip.

### Validação em navegador real (etapa 2)

A auditoria da etapa 2 executou Playwright 1.66.1 + Chromium headless instalados **fora do repositório** (`/tmp/opencode`) contra o backend real rodando em uma cópia isolada em `/tmp/opencode/backend-run` (porta 8000, banco de teste próprio), sem alterar `backend/`. Foram verificados: catálogo e arte dos produtos, detalhe, tooltip com `Escape`, erros de login, carrinho e diálogo de limpeza com `Escape`/foco, checkout, pedidos, pagamento com sessão local, guarda administrativa em pergaminho, diálogo de desativação com Tab/Escape/foco, larguras desktop/tablet/mobile (incluindo 1024 px no carrinho) e `prefers-reduced-motion`. O relatório ficou em `/tmp/opencode/audit/revalidate-report.json` e as capturas em `/tmp/opencode/screens/v2-*.png`; o harness não faz parte do repositório nem dos scripts npm.

Limitações reais dessa validação: o backend limita 6 requisições/minuto/IP por rota, então o harness reinicia a cópia isolada entre fases; os fluxos com Stripe usaram chave `sk_test` e link de teste (nenhum pagamento real foi executado); o retorno do Stripe aponta para endpoints JSON do backend, exigindo verificação manual; e o `git push` depende de credenciais GitHub não disponíveis no ambiente. O backend permaneceu 100% intocado.

## Estrutura

```text
src/
  api/          cliente HTTP, erros traduzidos, token e serviços do contrato
  components/   layout, UI pixelada, arte SVG, autenticação e admin
  context/      sessão, carrinho e toasts
  hooks/        catálogo ativo, pedido e resolução de nomes dos itens
  pages/        páginas públicas, autenticadas e administrativas
  styles/       tokens, base, layout e estilos por área
  test/         setup, fixtures e testes Vitest/Testing Library
  utils/        formatação, validação, carrinho, pedidos, pagamento, JWT e storage
public/
  favicon.svg
  licenses/     licenças OFL das fontes
```
