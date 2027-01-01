import { CheckSquare, Info, Warning } from "@phosphor-icons/react/dist/ssr";

interface NoticeBannerProps {
  tone: "success" | "error" | "info";
  message: string;
  className?: string;
}

const STYLES: Record<NoticeBannerProps["tone"], string> = {
  success: "border-prussian bg-paper text-prussian",
  error: "border-whale-red bg-card text-whale-red-text",
  info: "border-support-blue/60 bg-paper text-ink-secondary",
};

export function NoticeBanner({
  tone,
  message,
  className = "",
}: NoticeBannerProps) {
  const Icon =
    tone === "success" ? CheckSquare : tone === "error" ? Warning : Info;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-[2px] border px-4 py-3 text-sm leading-relaxed ${STYLES[tone]} ${className}`}
    >
      <Icon size={18} weight="regular" className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
