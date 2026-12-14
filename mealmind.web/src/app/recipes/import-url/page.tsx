"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";
import { importFromUrl } from "@/lib/api/recipes";
import { buttonPrimary } from "@/lib/styles";

export default function ImportUrlPage() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { authFetch } = useAuth();
  const router = useRouter();
  const t = useTranslations("importUrl");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    try {
      const recipe = await importFromUrl(authFetch, url.trim());
      router.push(`/recipes/${recipe.id}`);
    } catch {
      setError(t("errorImport"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="px-4 py-6">
      <h1 className="font-display uppercase text-xl mb-4">{t("title")}</h1>
      <p className="text-sm text-ink/60 mb-3">{t("instructions")}</p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input
          type="url"
          required
          placeholder="https://..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="border border-stone rounded px-3 py-2 bg-surface"
        />
        <button
          type="submit"
          disabled={loading}
          className={`${buttonPrimary} ${loading ? "animate-pulse" : ""}`}
        >
          {loading ? t("importing") : t("importButton")}
        </button>
      </form>
    </main>
  );
}
