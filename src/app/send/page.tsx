import Link from "next/link";
import { Stars } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { BrandCrest } from "@/components/starry/BrandCrest";
import { SendMenfessForm } from "@/components/public/SendMenfessForm";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function SendPage() {
  const settings = await getSiteSettings();

  return (
    <StarryBackground>
      <header className="w-full border-b border-[#D8CE73]/15 bg-[#131a36]/55 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD]">
              <Stars className="h-4 w-4" />
            </span>
            <span className="font-display text-xs font-semibold tracking-[0.16em] text-[#F5F1AD] sm:text-sm">
              {settings.event_name}
            </span>
          </Link>
          <span className="rounded-full border border-[#7084D9]/35 bg-[#24305D]/80 px-3 py-1 text-[11px] font-medium text-[#D6E5E5]">
            Form Menfess
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto w-full max-w-xl animate-reveal">
          <div className="mb-6 text-center">
            <BrandCrest size="sm" eventName={settings.event_name} />
            <h1 className="mt-4 font-display text-2xl font-bold tracking-[0.1em] text-[#F5F1AD] sm:text-3xl">
              SEND YOUR MENFESS
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#D6E5E5]/80 sm:text-sm">
              Tuliskan pesan hangatmu untuk seseorang di perayaan Natal ini.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-5 sm:p-8">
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
