# Empório do Mercador — Frontend

Interface autoral de e-commerce para a E-commerce API, com identidade visual e trilha sonora inspiradas em Terraria: nove biomas com fundos oficiais, ciclo automático de dia/noite, 18 NPCs residentes, blocos e texturas do jogo, um baú com os 21 itens reais do catálogo e música automática com botão de parar. O código do backend não foi alterado; os 21 produtos foram cadastrados no banco local (IDs 2–22, ativos) e são consumidos pela API real. Catálogo, saco, autenticação, pedidos, pagamentos e painéis administrativos usam exclusivamente os endpoints existentes.

> **Aviso de fã:** Terraria, seus sprites, logotipo e músicas pertencem à Re-Logic e aos compositores originais. Os recursos em `public/terraria/` foram obtidos da Wiki oficial para este estudo sem fins comerciais; veja `public/terraria/CREDITS.md`. Para uso público/comercial, obtenha permissão ou substitua os assets.

## Stack

- Vite 7, React 19, TypeScript e React Router (rotas lazy, CSS por rota e vendor separado)
- CSS próprio, responsivo e com foco em acessibilidade (navegação por teclado, marcos semânticos, `aria-live`, foco visível)
- Fontes locais via `@fontsource`: Pixelify Sans (títulos) e Atkinson Hyperlegible (texto), com licenças em `public/licenses/`
- Vitest, jsdom, Testing Library e axe-core para testes unitários, de fluxos com `fetch` simulado e auditoria automatizada de acessibilidade
- Sprites, fundos, blocos, logotipo e trilha sonora originais de Terraria obtidos da Wiki oficial e adaptados com CSS, camadas, recortes e efeitos; créditos e observações de direitos em `public/terraria/CREDITS.md`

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
- Para produção, gere os arquivos estáticos com `npm run build` e publique `dist/` com fallback de SPA para `index.html`. A URL configurada em `VITE_API_URL` é embutida no build. O build também gera `robots.txt` e `sitemap.xml`; defina `SITE_URL` (por exemplo `SITE_URL=https://loja.exemplo.com npm run build`) para usar o domínio público nas URLs do sitemap.

## Rotas

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `/` | Público | Home com mundo interativo (ciclo automático dia/noite, explorador de 9 biomas, NPCs e baú de referências), destaques do catálogo ativo e entrada para as áreas da loja |
| `/catalogo` | Público | Catálogo ativo com busca, ordenação e filtros de faixa de preço/raridade sincronizados na URL |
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

## Mundo, biomas, trilha e ciclo dia/noite

- **Ciclo global:** `WorldProvider` mantém um dia completo em 240 s (4 min reais), começando às 9,5 h, e o ciclo passa de dia para noite automaticamente, sem painel de relógio ou controles manuais na interface. `getSkyState(hour)` calcula fase, rótulo, brilho do dia e variáveis CSS (`--sky-*`, `--world-*`) aplicadas por `WorldFrame`; a interface não desenha sol nem lua. As animações ambientais respeitam `prefers-reduced-motion`.
- **Herói:** a cena (`HeroWorld`) usa o fundo oficial da Floresta, o logotipo clássico, o Mercador, um baú dourado, tocha, faixa de grama/terra e vaga-lumes em CSS; o parallax discreto usa variáveis CSS e respeita `prefers-reduced-motion`. Não há fatos, falas ou caixas de relógio sobrepostos à cena.
- **Biomas:** `BiomeExplorer` apresenta nove cenários com fundos oficiais de Terraria — Floresta, Corrupção, Carmesim, Sagrado, Selva, Deserto, Neve, Oceano e Cavernas — com escurecimento noturno, parede de caverna e adereços reais (tochas, baú, minério e cristal) em Cavernas. NPCs residentes usam retratos oficiais trocáveis por botões acessíveis, sem descrições ou falas redundantes; os produtos exibidos (nomes, preços e links) vêm sempre do catálogo real, agrupados de forma determinística apenas para a vitrine.
- **Itens do baú e catálogo real:** `ReferenceItemSprite` define os 21 itens do baú de relíquias com nome em português, nome original, descrição factual, raridade e sprite oficial (incluindo a Estrela Caída animada). `findReferenceItem` reconhece o mesmo item pelo nome em português ou inglês, então `ProductArt`, `ProductCard`, detalhe do produto e saco usam o sprite e a raridade correspondentes quando o produto real do banco coincide. `ReferenceInventory` abre e fecha o baú, destaca o item selecionado e mostra preço e link “Ver item” para o produto ativo correspondente; não há textos de aviso nem preços inventados.
- **Moradores e mascotes:** `NpcRoster` lista os 18 NPCs oficiais com retrato e função; `PageMascot` usa retratos oficiais nos títulos de catálogo (Mercador), saco (Guia), checkout (Taberneiro), login e cadastro. `AuthAside` monta uma cena com NPCs sobre grama/terra e resume os recursos da conta; `BiomeExplorer` exibe o residente selecionado como ator no cenário.
- **Trilha sonora:** `MusicProvider` e `MusicPlayer` tocam 11 faixas OGG locais (`Journey's Beginning`, `Overworld Day`, `Night`, `Underground`, `Jungle`, `Corruption`, `Crimson`, `The Hallow`, `Snow`, `Desert`, `Ocean Day`), com tema por bioma e avanço automático ao fim. O player é compacto: botão `Parar`/`Tocar`, volume e mudo. A reprodução tenta iniciar automaticamente ao carregar; se o navegador bloquear, começa na primeira interação em qualquer parte do site. Depois que o usuário para, não reinicia sozinha.
- **Arte e desempenho:** sprites, blocos, fundos e logotipo são imagens PNG/GIF oficiais renderizadas com `image-rendering: pixelated` e `object-fit: contain`, recortadas, posicionadas e integradas por camadas CSS (`terraria.css`). Os painéis usam superfícies escuras neutras, sem caixas azuis com borda amarela. O áudio usa `preload="metadata"` e só carrega a faixa ativa; animações de tocha, vaga-lumes e destaque do player usam transform/opacity e são desligadas por `prefers-reduced-motion`.

## Estados de interface e acessibilidade

Todas as telas preveem carregamento, erro com ação de tentar novamente, vazio e sucesso, com títulos em hierarquia de cabeçalhos e `aria-busy` nas áreas em atualização. O viewport de avisos é uma região rotulada (“Avisos do empório”); cada toast usa `role="alert"` para erro/aviso e `role="status"` para os demais, e pausa o temporizador com cursor ou foco sobre o aviso. Diálogos de confirmação usam `role="alertdialog"`, focam “Cancelar” ao abrir, prendem o Tab, fecham com `Escape` e devolvem o foco ao gatilho (ou a um destino seguro). Formulários associam rótulos, dicas e erros via `aria-describedby`, marcam `aria-invalid`, anunciam erros com `role="alert"` e focam o primeiro campo inválido. O tooltip do cartão é visual (`aria-hidden`) e a descrição acessível fica num texto `sr-only` associado ao link; `Escape` dispensa o visual sem remover a descrição. O CSS garante contraste nos painéis de pergaminho e chips de faixa, alvos de toque maiores em ponteiro coarse, layout do carrinho em coluna até 1180 px, `prefers-reduced-motion` sem atrasos e foco visível no conteúdo principal.

## Desempenho, resiliência e experiência

- **Carregamento:** a Home é o único chunk inicial; demais rotas usam `React.lazy` com `Suspense` e esqueleto de transição (`RouteSkeleton`). O build separa `react`, `router` e `vendor`, e cada rota carrega sua própria folha de estilos.
- **Home:** seções abaixo da dobra usam `content-visibility: auto`; biomas, moradores e criaturas ficam recolhidos na gaveta “Explorar o mundo de Terraria” para manter o foco na compra.
- **Imagens e áudio:** sprites usam `loading="lazy"` e `decoding="async"` (exceto os do herói); as trilhas OGG foram recodificadas em Vorbis `-q:a 2`, reduzindo cerca de 26% do peso.
- **Compra:** cartões do catálogo e da Home têm botão de adição rápida ao saco; o catálogo filtra por faixa de preço e raridade; a página de pagamento permite copiar o link do Stripe além de abri-lo em nova aba.
- **Resiliência e SEO:** `ErrorBoundary` por rota isola falhas de renderização; `usePageTitle` atualiza descrição, Open Graph, Twitter Card e canônica; páginas de produto incluem JSON-LD `Product/Offer`; há imagem de capa social `public/og-cover.jpg`.
- **Acessibilidade:** `prefers-reduced-motion` desliga animações e transições; o player não anuncia trocas automáticas de faixa em `aria-live`; `src/test/axe.test.tsx` audita cartão de produto, login, 404 e player com axe-core.

## Testes e verificações

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

A suíte Vitest (23 arquivos, 143 testes) cobre utilitários (formatação, carrinho, validação, busca/ordenação, JWT, sessão de pagamento), erros e traduções da API, cliente HTTP (deduplicação, limpeza de requisições em voo, autenticação, 401/429, timeout/cancelamento/resposta inválida), cache e TTL do catálogo, `AuthContext`/`CartContext`/`ToastContext` (incluindo 401 obsoleto, sincronização entre abas, logout, `addItem` síncrono, pausa de toast), `ProtectedRoute`, hooks de pedido e nomes (cooldown 429, cache 404), fluxos de `CheckoutPage`, `OrdersPage`, `OrderDetailPage`, `PaymentPage`, `ProductForm`, `UserEditForm`, `AdminProductsPage`, `AdminUsersPage`, formulários, diálogos e tooltip, além do mundo (fases do céu, agrupamento visual de produtos, ciclo automático sem controles, herói e biomas com assets oficiais sem sol/lua, baú de referências) e da trilha sonora (autoplay com fallback na primeira interação, botão de parar, volume, mudo, bloqueio do navegador e tema por bioma), além de filtros do catálogo, adição rápida, cópia do link de pagamento, ErrorBoundary e auditoria axe-core.

### Validação em navegador real (etapa 2)

A auditoria da etapa 2 executou Playwright 1.66.1 + Chromium headless instalados **fora do repositório** (`/tmp/opencode`) contra o backend real rodando em uma cópia isolada em `/tmp/opencode/backend-run` (porta 8000, banco de teste próprio), sem alterar `backend/`. Foram verificados: catálogo e arte dos produtos, detalhe, tooltip com `Escape`, erros de login, carrinho e diálogo de limpeza com `Escape`/foco, checkout, pedidos, pagamento com sessão local, guarda administrativa em pergaminho, diálogo de desativação com Tab/Escape/foco, larguras desktop/tablet/mobile (incluindo 1024 px no carrinho) e `prefers-reduced-motion`. O relatório ficou em `/tmp/opencode/audit/revalidate-report.json` e as capturas em `/tmp/opencode/screens/v2-*.png`; o harness não faz parte do repositório nem dos scripts npm.

Limitações reais dessa validação: o backend limita 6 requisições/minuto/IP por rota, então o harness reinicia a cópia isolada entre fases; os fluxos com Stripe usaram chave `sk_test` e link de teste (nenhum pagamento real foi executado); o retorno do Stripe aponta para endpoints JSON do backend, exigindo verificação manual; e o `git push` depende de credenciais GitHub não disponíveis no ambiente. O backend permaneceu 100% intocado.

### Validação em navegador real (etapa 3)

A validação da etapa 3 repetiu o harness Playwright 1.66.1 + Chromium headless fora do repositório, contra a mesma cópia isolada do backend e sem alterações em `backend/`. Foram verificados: nove biomas e troca de residentes/diálogos; agrupamento visual com nomes, preços e links conferidos contra a API real; ciclo automático, pausa, retorno, presets, slider e teclado; arraste do sol e da lua em desktop e mobile; abertura/fechamento do baú, inspeção de relíquias e tooltips dentro do viewport; login de teste, catálogo, detalhe, saco, checkout e criação de pedido de teste até a página de pagamento, sem clicar em pagamento; e ausência de erros de console, respostas HTTP ≥ 400, falhas de requisição ou overflow horizontal em 1440, 1024, 768, 390 e 320 px. As capturas finais ficaram em `/tmp/opencode/screens/v3-final-*.png` e `/tmp/opencode/screens/v3-biome-*.png`; o harness e o relatório ficaram em `/tmp/opencode/`, fora do repositório.

### Validação da identidade visual e trilha (etapa 4)

A auditoria da etapa 4 usou Playwright Core 1.66.1 + Chromium headless fora do repositório (`/tmp/opencode/audit-terraria.cjs`) verificou a home em 1440, 390 e 320 px, além de login e catálogo com produtos mockados no cliente. Foram confirmados: ausência de elementos de sol/lua no DOM; logos, NPCs, baús, tochas, fundos de bioma e sprites de itens carregados com dimensões naturais válidas; cenas de Cavernas com parede, piso e cinco adereços oficiais; layout sem overflow horizontal; e ausência de erros de console, exceções de página ou respostas HTTP ≥ 400. No player real, o áudio permaneceu pausado no carregamento e começou a tocar somente após clique (`currentTime > 0`), com mudo, volume, troca de faixa, lista e tema de bioma funcionando; requisições de mídia abortadas ao trocar de faixa no meio do carregamento são esperadas. As capturas ficaram em `/tmp/opencode/screens/v4-*.png` e o relatório em `/tmp/opencode/audit-terraria-report.json`, fora do repositório.

### Validação visual e de áudio (etapa 5)

A auditoria da etapa 5 (`/tmp/opencode/audit-terraria-v5.cjs`) repetiu a verificação em Chromium headless com política de autoplay exigindo gesto do usuário, produtos mockados no cliente e viewports 1440, 390 e 320 px. Confirmou: áudio bloqueado no carregamento, mas iniciando automaticamente na primeira interação (`currentTime > 0` e botão `Parar música`); botão de parar pausando e voltando ao início; nenhuma retomada após novo clique ou troca de bioma; ausência de painel de relógio, fatos do herói, faixa de confiança e fala do mercador no DOM; superfícies neutras escuras no lugar das caixas azul/amarelo; ausência de erros de console, exceções, requisições com falha, respostas HTTP ≥ 400 ou overflow horizontal. As capturas ficaram em `/tmp/opencode/screens/v5-*.png` e o relatório em `/tmp/opencode/audit-terraria-v5.json`, fora do repositório.

### Validação do catálogo real e do fluxo Stripe (etapa 6)

O banco do backend em execução foi conferido com 21 produtos ativos (IDs 2–22) e a API real respondeu `200` com `X-Total-Count: 21`. A auditoria `audit-terraria-v7.cjs` cobriu home, catálogo, produto, saco, login, cadastro e checkout em 1440, 390 e 320 px, usando o snapshot real da resposta da API para evitar o limite de 6 requisições/minuto durante recarregamentos completos: 21 cards no catálogo, 18 NPCs no roster, baú com 21 itens e link real para `/produto/3` e `/produto/5`, ausência de overflow horizontal, erros de console, exceções ou respostas ≥ 400. O fluxo real de ponta a ponta (`e2e-stripe.cjs`) autenticou uma conta de teste, criou o pedido #1 pela interface (`POST /orders` → 201), gerou o link de teste do Stripe Checkout (`POST /payments/create-link` → 200, host `checkout.stripe.com`) e confirmou o pedido em “Meus pedidos”; nenhum pagamento real foi concluído. As capturas ficaram em `/tmp/opencode/screens/v7-*.png` e os relatórios em `/tmp/opencode/audit-terraria-v7.json` e `/tmp/opencode/e2e-stripe.json`, fora do repositório.

## Estrutura

```text
src/
  api/          cliente HTTP, erros traduzidos, token e serviços do contrato
  components/   layout, UI pixelada, sprites oficiais de Terraria, autenticação e admin
    music/      player da trilha sonora
    world/      cenas de bioma, herói, explorador e baú
  context/      sessão, carrinho e toasts
  hooks/        catálogo ativo, pedido e resolução de nomes dos itens
  music/        catálogo de faixas e MusicProvider
  pages/        páginas públicas, autenticadas e administrativas
  styles/       tokens, base, layout, estilos por área, mundo e `terraria.css`
  test/         setup, fixtures e testes Vitest/Testing Library
  utils/        formatação, validação, carrinho, pedidos, pagamento, JWT e storage
  world/        modelo de biomas/NPCs/céu e contexto global do ciclo dia/noite
public/
  terraria/     sprites, fundos, blocos, áudio e CREDITS.md
  licenses/     licenças OFL das fontes
```
