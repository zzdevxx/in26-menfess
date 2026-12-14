import Link from "next/link";
import { Stars } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { SendMenfessForm } from "@/components/public/SendMenfessForm";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const FLOW_STEPS = [
  {
    title: "Tulis pesanmu",
    description: "Sampaikan doa, ucapan, atau apresiasi untuk seseorang.",
  },
  {
    title: "Kami periksa dulu",
    description: "Tim Multimedia meninjau setiap pesan sebelum diundi.",
  },
  {
    title: "Diundi langsung di acara",
    description: "Pesan terpilih dibacakan dan ditayangkan di videotron.",
  },
];

export default async function SendPage() {
  const settings = await getSiteSettings();

  return (
    <StarryBackground>
      <header className="w-full border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD]">
              <Stars className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="whitespace-nowrap font-display text-xs font-semibold tracking-[0.18em] text-[#F5F1AD] sm:text-sm">
              {settings.event_name}
            </span>
          </Link>
          <span className="shrink-0 text-xs text-[#D6E5E5]/70">
            Formulir pesan
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
          <div className="animate-reveal lg:sticky lg:top-10">
            <div className="flex items-center gap-4">
              <span aria-hidden="true" className="h-px w-10 bg-[#D8CE73]" />
              <p className="text-xs font-semibold tracking-[0.22em] text-[#D8CE73] uppercase">
                Formulir jemaat
              </p>
            </div>

            <h1 className="mt-6 font-display text-4xl leading-[1.05] font-bold text-[#F5F1AD] [text-wrap:balance] sm:text-5xl">
              Kirim pesanmu
            </h1>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#D6E5E5]/80 sm:text-base">
              Tuliskan pesan hangatmu untuk seseorang di perayaan Natal ini.
            </p>

            <ol className="mt-10 space-y-6">
              {FLOW_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="font-display text-lg font-bold text-[#D8CE73]"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="font-semibold text-[#F5F1AD]">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#D6E5E5]/75">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="glass-card p-5 sm:p-8">
            <SendMenfessForm
              maxLength={settings.max_message_length}
              allowAnonymous={settings.allow_anonymous}
              anonymousLabel={settings.anonymous_label}
            />
          </div>
        </div>
      </main>
    </StarryBackground>
  );
}
