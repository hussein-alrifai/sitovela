"use client";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Monitor, Moon, Sun } from "lucide-react";

const subscribe = () => () => {};
export function ThemeControl() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { theme, setTheme } = useTheme();
  const t = useTranslations("theme");
  const current = mounted ? theme ?? "system" : "system";
  const Icon = current === "light" ? Sun : current === "dark" ? Moon : Monitor;
  return <label className="theme-control">
    <Icon size={16} aria-hidden="true"/>
    <select aria-label={t("label")} value={current} onChange={(event) => setTheme(event.target.value)}>
      <option value="system">{t("system")}</option>
      <option value="light">{t("light")}</option>
      <option value="dark">{t("dark")}</option>
    </select>
  </label>;
}
