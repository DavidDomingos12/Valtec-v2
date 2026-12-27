# Valtec Aquecedores — Versão 2.0

Plataforma institucional moderna da **Valtec Aquecedores**, construída com **Next.js (App Router) + TypeScript + Tailwind CSS**, com foco em apresentação de obras reais, compartilhamento no WhatsApp, Cartão Digital com QR Code e **Painel Administrativo (`/admin`)** para o próprio cliente inserir fotos, vídeos e editar conteúdos sem mexer em código.

---

## Principais Recursos

- **Nova Home v2.0 Responsiva:** Hero com vídeo e poster instantâneo, barra de confiança, serviços com mensagem pré-preenchida no WhatsApp, seção interativa de **Automação pelo Smartphone**, marcas atendidas, área de cobertura, FAQ e depoimentos reais.
- **Portfólio Dinâmico Filtrável:** Filtro por categoria (`Aquecedores`, `Banheiras & Spas`, `Piscinas`, `Saunas & Automação`), lightbox para fotos/vídeos, suporte a **Antes & Depois** e botão de compartilhamento por projeto.
- **Páginas Compartilháveis (`/obras/[slug]`):** Metadados **Open Graph dinâmicos** para gerar preview rico ao enviar links no WhatsApp.
- **Cartão Digital (`/cartao`) + QR Code + vCard (`.vcf`):** Hub mobile para bio do Instagram, status do WhatsApp e impressão em adesivos/cartões.
- **Painel Administrativo (`/admin`):**
  - Login protegido por cookie HTTP-only assinado com HMAC-SHA256 e rate limit contra tentativas de brute-force.
  - Upload real de imagens (`JPG`, `PNG`, `WebP`) e vídeos (`MP4`, `WebM`, `MOV`) com validação de MIME e magic bytes no servidor.
  - CRUD completo de projetos, edição de textos globais, troca de vídeo do Hero, edição de serviços e depoimentos.
  - Suporte automático a **Cloudinary** em produção (via variáveis de ambiente) ou armazenamento local em `public/uploads` no ambiente de desenvolvimento.

---

## Segurança & Boas Práticas Aplicadas

- Validação de sessão no servidor (`requireAdmin()`) em todas as rotas `/api/admin/*` e `/api/upload`.
- Validação de entrada com **Zod** e escrita atômica no armazenamento (`data/valtec-db.json`).
- Bloqueio de uploads perigosos (rejeita `SVG`, `HTML` e scripts disfarçados via verificação de magic bytes).
- Headers HTTP de segurança configurados em `next.config.ts` (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- Página `/privacidade` em conformidade com a LGPD.

---

## Como Executar Localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Configure o `.env.local` (já existe um arquivo padrão de desenvolvimento baseado no `.env.example`).
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Acesse:
   - Site público: `http://localhost:3000`
   - Cartão Digital: `http://localhost:3000/cartao`
   - Painel Admin: `http://localhost:3000/admin` (credenciais definidas em `.env.local`)

---

## Publicação no GitHub e Vercel

Para enviar este novo repositório para sua conta do GitHub:

```bash
git remote add origin https://github.com/SEU_USUARIO/Valtec-v2.git
git push -u origin main
```

> **Nota para produção na Vercel:** Em hospedagem serverless (Vercel), o sistema de arquivos é somente leitura. Para usar o upload do `/admin` em produção, preencha as variáveis `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET` e conecte um banco externo (como Supabase PostgreSQL) na camada `src/lib/db.ts`.
