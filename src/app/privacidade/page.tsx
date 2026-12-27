import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getPublicSiteData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PrivacidadePage() {
  const { settings } = await getPublicSiteData();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f5f8c] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao site
        </Link>

        <div className="mt-5 flex items-center gap-2.5 text-[#0b3f5c]">
          <ShieldCheck className="h-6 w-6" />
          <h1 className="text-2xl font-extrabold">
            Política de Privacidade e LGPD — {settings.companyName}
          </h1>
        </div>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            A <strong>{settings.companyName}</strong> respeita a privacidade dos
            visitantes e atua em conformidade com a Lei Geral de Proteção de Dados
            (Lei nº 13.709/2018 — LGPD).
          </p>
          <p>
            <strong>1. Coleta mínima de dados:</strong> Este site institucional não
            coleta dados sensíveis nem realiza rastreamento invasivo. Quando você
            clica para falar conosco no WhatsApp, o contato ocorre diretamente pelo
            aplicativo oficial com as informações que você decidir enviar para
            orçamento ou assistência técnica.
          </p>
          <p>
            <strong>2. Imagens e portfólio:</strong> As fotos e vídeos exibidos no
            portfólio representam instalações e manutenções da empresa, evitando
            exposição de dados pessoais, placas de veículos ou informações privadas
            de clientes.
          </p>
          <p>
            <strong>3. Segurança administrativa:</strong> O acesso ao painel
            administrativo é restrito a usuários autorizados por sessão autenticada
            e validação de arquivos no servidor.
          </p>
          <p>
            <strong>4. Contato do controlador:</strong> Em caso de dúvidas ou
            solicitações sobre privacidade, fale pelo telefone{" "}
            <strong>{settings.whatsappDisplay}</strong> ({settings.addressLabel}).
          </p>
        </div>
      </div>
    </main>
  );
}
