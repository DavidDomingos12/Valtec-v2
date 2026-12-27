# Valtec Aquecedores — Versão 2.0

Plataforma institucional moderna da **Valtec Aquecedores**, construída com **Next.js 15 (App Router) + TypeScript + Tailwind CSS**, com foco em apresentação de obras reais, compartilhamento rápido no WhatsApp, Cartão Digital com QR Code, avaliações automáticas do Google e **Painel Administrativo (`/admin`)** protegido por Conta Google.

- **Produção (Vercel):** https://valtec-v2.vercel.app
- **Cartão Digital:** https://valtec-v2.vercel.app/cartao
- **Painel Admin:** https://valtec-v2.vercel.app/admin

---

## Principais Recursos

- **Nova Home v2.0 Responsiva:** Hero com vídeo e imagem poster instantânea, barra de confiança, serviços com mensagem pré-preenchida no WhatsApp, seção interativa de **Automação pelo Smartphone**, marcas atendidas, área de cobertura, FAQ e botão flutuante de WhatsApp.
- **Portfólio Dinâmico Filtrável:** Filtro por categoria (`Aquecedores`, `Banheiras & Spas`, `Piscinas`, `Saunas & Automação`), lightbox para fotos e vídeos, modo **Antes & Depois** e compartilhamento em 1 clique.
- **Páginas Compartilháveis (`/obras/[slug]`):** Metadados **Open Graph dinâmicos** para abrir links no WhatsApp com foto, título e descrição da obra.
- **Cartão Digital (`/cartao`) + QR Code + vCard (`.vcf`):** Hub mobile para bio do Instagram, status do WhatsApp e impressão em adesivos/cartões.
- **Depoimentos Automáticos do Google (`Google Places API`):** Busca automática das avaliações da Valtec (Places API v1 + fallback Legacy + descoberta automática do `Place ID`) com cache de 12h no banco e botão de sincronização manual no `/admin`.
- **Autenticação via Conta Google (OAuth 2.0 PKCE) + Visão Admin Condicional:**
  - Qualquer usuário pode clicar em **"Entrar com Google"**.
  - Se o e-mail verificado estiver na lista `ADMIN_EMAILS` (contas autorizadas da Valtec), o sistema libera o botão **"Visão Admin"** e o acesso completo a `/admin`.
  - Qualquer outra conta Google permanece na visão pública do site (sem acesso administrativo).
- **Painel Administrativo (`/admin`):**
  - Upload de imagens (`JPG`, `PNG`, `WebP`) e vídeos (`MP4`, `WebM`, `MOV`) direto do celular ou PC.
  - CRUD completo de projetos, troca do vídeo principal do Hero, edição de textos globais, serviços, WhatsApp, áreas atendidas e depoimentos.
  - Monitor de status em tempo real (Banco NoSQL, Armazenamento de Mídia, Google OAuth e Google Avaliações).

---

## Arquitetura Online (Banco NoSQL & Mídia)

| Camada | Suporte Implementado | Variáveis |
| :--- | :--- | :--- |
| **Banco Online (NoSQL)** | **Upstash Redis / Vercel KV** (preferencial) ou **MongoDB Atlas** *(com fallback local JSON / `/tmp`)* | `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (ou `KV_REST_API_*`) / `MONGODB_URI` |
| **Mídia (Fotos/Vídeos)** | **Vercel Blob** (preferencial) ou **Cloudinary CDN** *(com fallback local)* | `BLOB_READ_WRITE_TOKEN` / `CLOUDINARY_*` |
| **Login Google** | **Google OAuth 2.0 (PKCE + `state`)** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (ou `CLIENT_KEY_VALTEC_GOOGLE`), `ADMIN_EMAILS`, `AUTH_SECRET` |
| **Avaliações do Google** | **Google Places API (v1 + Legacy)** | `GOOGLE_PLACES_API_KEY` (opcional: `GOOGLE_PLACE_ID`) |

---

## Segurança & Boas Práticas Aplicadas

- Sessão em cookie **HTTP-only** assinado com `HMAC-SHA256` e comparação com `crypto.timingSafeEqual`.
- Verificação server-side (`requireAdmin()`) em todas as rotas `/api/admin/*` e `/api/upload`.
- Validação de entrada com **Zod** e proteção contra upload malicioso (rejeita `SVG`/`HTML` verificando *magic bytes* reais do arquivo).
- Headers HTTP de segurança configurados em [`next.config.ts`](next.config.ts) (`CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`).
- Página `/privacidade` em conformidade com a LGPD (Lei nº 13.709/2018).

---

## Como Executar Localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha suas variáveis locais.
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Acesse:
   - Site público: `http://localhost:3000`
   - Cartão Digital: `http://localhost:3000/cartao`
   - Painel Admin: `http://localhost:3000/admin`
