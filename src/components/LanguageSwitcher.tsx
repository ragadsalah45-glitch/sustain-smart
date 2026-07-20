import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";
import { applyDirection } from "@/i18n/config";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { i18n, t } = useTranslation();
  const current = i18n.language?.startsWith("ar") ? "ar" : "en";

  function toggle() {
    const next = current === "ar" ? "en" : "ar";
    i18n.changeLanguage(next);
    applyDirection(next);
  }

  return (
    <button
      onClick={toggle}
      aria-label={t("language.label")}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/70 px-3 py-1.5 text-xs font-semibold text-foreground/80 transition hover:bg-white"
    >
      <Languages className="h-3.5 w-3.5" />
      {compact ? (current === "ar" ? "EN" : "AR") : current === "ar" ? "English" : "العربية"}
    </button>
  );
}
