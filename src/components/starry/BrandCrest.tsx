import { withBasePath } from "@/lib/site";

export function BrandCrest({
  size = "md",
  eventName = "NATAL UKK UNNES 2026",
  tone = "event",
}: {
  size?: "sm" | "md" | "lg";
  eventName?: string;
  tone?: "event" | "admin";
}) {
  const chip =
    size === "sm"
      ? "h-10 w-10 p-1.5"
      : size === "lg"
      ? "h-16 w-16 p-2.5"
      : "h-12 w-12 p-2";

  return (
    <div className="inline-flex select-none flex-col items-center gap-2.5">
      <span
        className={`${chip} inline-flex items-center justify-center rounded-lg ${
          tone === "admin" ? "bg-[#E7E7E9]" : "bg-[#f6f1ad]"
        }`}
      >
        <img
          src={withBasePath("/ukk-logo-128.webp")}
          alt="Logo UKK UNNES"
          width={128}
          height={128}
          className="h-full w-full object-contain"
        />
      </span>
      <span
        className={`font-display text-xs font-semibold ${
          tone === "admin" ? "text-[#C9CACF]" : "text-[#d8cf74]"
        }`}
      >
        {eventName}
      </span>
    </div>
  );
}
