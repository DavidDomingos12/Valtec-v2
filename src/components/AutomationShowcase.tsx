"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Droplets,
  Flame,
  MessageCircle,
  Power,
  Smartphone,
  Sparkles,
  Wifi,
} from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface AutomationShowcaseProps {
  whatsappNumber: string;
}

export function AutomationShowcase({ whatsappNumber }: AutomationShowcaseProps) {
  const [targetTemp, setTargetTemp] = useState(37);
  const [hydroOn, setHydroOn] = useState(true);
  const [cascadeOn, setCascadeOn] = useState(false);
  const [ledOn, setLedOn] = useState(true);

  const quoteUrl = buildWhatsAppUrl(
    whatsappNumber,
    "Olá Valtec! Quero saber mais sobre a automação de banheira/spa/piscina controlada pelo celular."
  );

  return (
    <section id="automacao" className="bg-slate-950 py-16 text-white sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-sky-300">
            <Smartphone className="h-3.5 w-3.5 text-[#f2b705]" />
            Diferencial Valtec
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Controle sua banheira, spa ou piscina direto pelo celular
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Chegue em casa ou no hotel com a água já na temperatura ideal. Instalamos
            módulos de automação Wi-Fi compatíveis com smartphone para acionar
            aquecimento, hidromassagem, cascata e cromoterapia de qualquer lugar.
          </p>

          <ul className="mt-6 space-y-3 text-sm text-slate-200">
            {[
              "Ligue o aquecedor antes mesmo de chegar em casa",
              "Ajuste a temperatura exata em graus e evite desperdício de energia",
              "Acione bombas, cascata e iluminação LED com segurança elétrica",
              "Compatível com residências, apartamentos, hotéis e condomínios",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#f2b705]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={quoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#25d366] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#1ebe5d]"
            >
              <MessageCircle className="h-4 w-4" />
              Quero automatizar meu espaço
            </a>
          </div>
        </div>

        {/* Simulador visual interativo do app no celular */}
        <div className="mx-auto w-full max-w-sm">
          <div className="rounded-[2.2rem] border-4 border-slate-700 bg-slate-900 p-4 shadow-2xl">
            <div className="mx-auto mb-4 h-1.5 w-20 rounded-full bg-slate-700" />

            <div className="rounded-3xl bg-gradient-to-b from-[#0b3f5c] to-slate-900 p-5">
              <div className="flex items-center justify-between text-xs text-sky-200">
                <span className="font-bold uppercase tracking-wider">
                  Valtec Smart Control
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <Wifi className="h-3 w-3" />
                  Online
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-center">
                <span className="text-xs text-slate-400">Temperatura Alvo</span>
                <div className="mt-1 text-4xl font-extrabold text-white">
                  {targetTemp}°C
                </div>
                <div className="mt-3 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetTemp((t) => Math.max(24, t - 1))}
                    className="h-9 w-9 rounded-full border border-white/20 bg-white/10 text-lg font-bold text-white hover:bg-white/20"
                  >
                    -
                  </button>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#f2b705]">
                    <Flame className="h-3.5 w-3.5" />
                    Aquecimento ativo
                  </span>
                  <button
                    type="button"
                    onClick={() => setTargetTemp((t) => Math.min(40, t + 1))}
                    className="h-9 w-9 rounded-full border border-white/20 bg-white/10 text-lg font-bold text-white hover:bg-white/20"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setHydroOn((v) => !v)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    hydroOn
                      ? "border-[#f2b705] bg-[#f2b705]/20 text-[#f2b705]"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  <Power className="h-4 w-4" />
                  Hidro
                  <span className="text-[10px]">{hydroOn ? "Ligada" : "Off"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCascadeOn((v) => !v)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    cascadeOn
                      ? "border-sky-400 bg-sky-400/20 text-sky-300"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  <Droplets className="h-4 w-4" />
                  Cascata
                  <span className="text-[10px]">{cascadeOn ? "Ligada" : "Off"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLedOn((v) => !v)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    ledOn
                      ? "border-emerald-400 bg-emerald-400/20 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  LED
                  <span className="text-[10px]">{ledOn ? "Ligado" : "Off"}</span>
                </button>
              </div>

              <p className="mt-4 text-center text-[11px] text-slate-400">
                Simulação interativa — toque nos botões acima para testar
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
