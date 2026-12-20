"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";
import { getMySettings, updateMySettings } from "@/lib/api/settings";
import { UserSettings } from "@/types/settings";
import { buttonPrimary } from "@/lib/styles";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const ALLERGEN_OPTIONS = [
  "nuts",
  "gluten",
  "dairy",
  "shellfish",
  "eggs",
  "soy",
];

export default function SettingsPage() {
  const { authFetch } = useAuth();
  const t = useTranslations("settings");
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getMySettings(authFetch).then(setSettings);
  }, []);

  async function save() {
    if (!settings) return;
    await updateMySettings(authFetch, settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  function toggleAllergen(a: string) {
    if (!settings) return;
    const has = settings.avoidAllergens.includes(a);
    setSettings({
      ...settings,
      avoidAllergens: has
        ? settings.avoidAllergens.filter((x) => x !== a)
        : [...settings.avoidAllergens, a],
    });
  }

  if (!settings) return <main className="px-4 py-6">{t("loading")}</main>;

  return (
    <main className="px-4 py-6 flex flex-col gap-5">
      <h1 className="font-display uppercase text-2xl text-ink tracking-wide">
        {t("title")}
      </h1>

      <div>
        <label className="text-sm text-ink/60">{t("defaultPortions")}</label>
        <input
          type="number"
          min={1}
          value={settings.defaultPortions}
          onChange={(e) =>
            setSettings({
              ...settings,
              defaultPortions: Number(e.target.value),
            })
          }
          className="border border-stone rounded px-3 py-2 bg-surface w-24 block mt-1"
        />
      </div>

      <div>
        <label className="text-sm text-ink/60">{t("shoppingDay")}</label>
        <select
          value={settings.shoppingDay ?? ""}
          onChange={(e) =>
            setSettings({ ...settings, shoppingDay: e.target.value || null })
          }
          className="border border-stone rounded px-3 py-2 bg-surface block mt-1"
        >
          <option value="">{t("none")}</option>
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-sm text-ink/60">{t("prepDay")}</label>
        <select
          value={settings.prepDay ?? ""}
          onChange={(e) =>
            setSettings({ ...settings, prepDay: e.target.value || null })
          }
          className="border border-stone rounded px-3 py-2 bg-surface block mt-1"
        >
          <option value="">{t("none")}</option>
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="text-sm text-ink/60 mb-2">{t("dietaryPreference")}</p>
        <label className="flex items-center gap-2 text-sm mb-1">
          <input
            type="checkbox"
            checked={settings.avoidVegetarianOnly}
            onChange={(e) =>
              setSettings({
                ...settings,
                avoidVegetarianOnly: e.target.checked,
                avoidVeganOnly: e.target.checked
                  ? false
                  : settings.avoidVeganOnly,
              })
            }
          />
          {t("vegetarianOnly")}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.avoidVeganOnly}
            onChange={(e) =>
              setSettings({
                ...settings,
                avoidVeganOnly: e.target.checked,
                avoidVegetarianOnly: e.target.checked
                  ? false
                  : settings.avoidVegetarianOnly,
              })
            }
          />
          {t("veganOnly")}
        </label>
      </div>

      <div>
        <p className="text-sm text-ink/60 mb-2">{t("avoidAllergens")}</p>
        <div className="flex flex-wrap gap-3 text-sm">
          {ALLERGEN_OPTIONS.map((a) => (
            <label key={a} className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={settings.avoidAllergens.includes(a)}
                onChange={() => toggleAllergen(a)}
              />
              {t(`allergen_${a}`)}
            </label>
          ))}
        </div>
      </div>

      <button onClick={save} className={buttonPrimary}>
        {saved ? t("saved") : t("save")}
      </button>
    </main>
  );
}
