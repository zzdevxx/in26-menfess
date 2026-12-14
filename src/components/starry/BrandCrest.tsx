import { withBasePath } from "@/lib/site";

export function BrandCrest({
  size = "md",
  eventName = "NATAL UKK UNNES 2026",
}: {
  size?: "sm" | "md" | "lg";
  eventName?: string;
}) {
  const chip =
    size === "sm"
      ? "h-9 w-9 p-1.5"
      : size === "lg"
      ? "h-14 w-14 p-2.5"
      : "h-11 w-11 p-2";

  return (
    <div className="inline-flex flex-col items-center gap-2 select-none">
      <span
        className={`${chip} inline-flex items-center justify-center rounded-2xl bg-[#d6e6e6] ring-1 ring-[#d8cf74]/40`}
      >
        <img
          src={withBasePath("/ukk-logo.png")}
          alt="Logo UKK UNNES"
          width={512}
          height={517}
          className="h-full w-full object-contain"
        />
      </span>
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d8cf74] sm:text-xs">
        <span className="h-px w-6 bg-gradient-to-r from-transparent to-[#d8cf74]/70" />
        <span>{eventName}</span>
        <span className="h-px w-6 bg-gradient-to-l from-transparent to-[#d8cf74]/70" />
      </div>
    </div>
  );
}
