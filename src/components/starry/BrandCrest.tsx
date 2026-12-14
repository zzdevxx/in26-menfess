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
      ? "h-10 w-10 p-1.5"
      : size === "lg"
      ? "h-16 w-16 p-2.5"
      : "h-12 w-12 p-2";

  return (
    <div className="inline-flex select-none flex-col items-center gap-2.5">
      <span
        className={`${chip} inline-flex items-center justify-center rounded-lg bg-[#f6f1ad]`}
      >
        <img
          src={withBasePath("/ukk-logo.png")}
          alt="Logo UKK UNNES"
          width={512}
          height={517}
          className="h-full w-full object-contain"
        />
      </span>
      <span className="font-display text-xs font-semibold text-[#d8cf74]">
        {eventName}
      </span>
    </div>
  );
}
