"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";
import { listRecipes } from "@/lib/api/recipes";
import { buttonPrimary, buttonGhost } from "@/lib/styles";
import { Recipe } from "@/types/recipe";
import { Trash2, Camera, Image as ImageIcon, X } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const STORAGE_KEY = "mealmind_fridge_ingredients";

export default function FridgePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [ingredients, setIngredients] = useState<string[] | null>(null);
  const [newItem, setNewItem] = useState("");
  const [matches, setMatches] = useState<Recipe[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { token, logout } = useAuth();
  const router = useRouter();
  const t = useTranslations("fridge");
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  function updateIngredients(next: string[] | null) {
    setIngredients(next);
    if (next) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      setIngredients(JSON.parse(stored));
    }
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    setFiles((prev) => [...prev, ...selected]);
    e.target.value = "";
  }

  function removeFile(i: number) {
    setFiles((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function identify() {
    if (files.length === 0) return;
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("images", f));

      const res = await fetch(`${API_URL}/fridge/identify`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.status === 401) {
        logout();
        return;
      }
      if (!res.ok) throw new Error();

      const data = await res.json();
      updateIngredients(data.ingredients);
    } catch {
      setError(t("errorIdentify"));
    } finally {
      setLoading(false);
    }
  }

  function removeIngredient(i: number) {
    updateIngredients(ingredients!.filter((_, idx) => idx !== i));
  }

  function addIngredient() {
    if (!newItem.trim() || !ingredients) return;
    updateIngredients([...ingredients, newItem.trim()]);
    setNewItem("");
  }

  async function findMatches() {
    if (!ingredients) return;
    const allRecipes = await listRecipes();
    const haveSet = new Set(ingredients.map((i) => i.toLowerCase().trim()));

    const scored = allRecipes
      .map((recipe) => {
        const total = recipe.ingredients.length;
        if (total === 0) return { recipe, score: 0 };
        const matched = recipe.ingredients.filter((ing) =>
          [...haveSet].some(
            (have) =>
              ing.name.toLowerCase().includes(have) ||
              have.includes(ing.name.toLowerCase()),
          ),
        ).length;
        return { recipe, score: matched / total };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((r) => r.recipe);

    setMatches(scored);
  }

  function createNewRecipe() {
    if (!ingredients) return;
    const prompt = `A recipe using: ${ingredients.join(", ")}`;
    router.push(`/recipes/ai-generate?prompt=${encodeURIComponent(prompt)}`);
  }

  function startOver() {
    updateIngredients(null);
    setFiles([]);
    setMatches(null);
  }

  return (
    <main className="px-4 py-6">
      <h1 className="font-display uppercase text-2xl text-ink tracking-wide mb-4">
        {t("title")}
      </h1>

      {!ingredients && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink/60">{t("instructions")}</p>
          {error && <p className="text-red-600 text-sm">{error}</p>}

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            hidden
            onChange={handleFileChange}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFileChange}
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className={`${buttonGhost} flex items-center gap-1`}
            >
              <Camera size={16} /> {t("takePhoto")}
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className={`${buttonGhost} flex items-center gap-1`}
            >
              <ImageIcon size={16} /> {t("chooseImage")}
            </button>
          </div>

          {files.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {files.map((f, i) => (
                <div key={i} className="relative">
                  <img
                    src={URL.createObjectURL(f)}
                    alt=""
                    className="w-20 h-20 object-cover rounded border border-stone"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    className="absolute -top-1 -right-1 bg-ink text-parchment rounded-full p-0.5"
                    aria-label="Remove"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={identify}
            disabled={files.length === 0 || loading}
            className={`${buttonPrimary} ${loading ? "animate-pulse" : ""}`}
          >
            {loading ? t("identifying") : t("identifyButton")}
          </button>
        </div>
      )}

      {ingredients && !matches && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink/60">{t("confirmInstructions")}</p>
            <button
              onClick={startOver}
              className="text-xs text-ink/40 hover:text-red-600 shrink-0 ml-2"
            >
              {t("startOver")}
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            {ingredients.map((item, i) => (
              <li
                key={i}
                className="flex items-center justify-between bg-surface border border-stone rounded px-3 py-2"
              >
                <span className="text-sm">{item}</span>
                <button onClick={() => removeIngredient(i)} aria-label="Remove">
                  <Trash2
                    size={14}
                    className="text-ink/40 hover:text-red-600"
                  />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addIngredient()}
              placeholder={t("addItemPlaceholder")}
              className="flex-1 border border-stone rounded px-3 py-2 bg-surface text-sm"
            />
            <button onClick={addIngredient} className={buttonGhost}>
              {t("add")}
            </button>
          </div>
          <button onClick={findMatches} className={buttonPrimary}>
            {t("findRecipes")}
          </button>
        </div>
      )}

      {matches && (
        <div className="flex flex-col gap-3">
          {matches.length > 0 ? (
            <>
              <p className="text-sm text-ink/60">{t("matchesFound")}</p>
              <ul className="flex flex-col gap-2">
                {matches.map((recipe) => (
                  <li key={recipe.id}>
                    <Link
                      href={`/recipes/${recipe.id}`}
                      className="block bg-surface border border-stone rounded px-3 py-2 hover:bg-basil hover:text-parchment"
                    >
                      {recipe.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-ink/60">{t("noMatches")}</p>
          )}
          <button onClick={createNewRecipe} className={buttonPrimary}>
            {t("createNew")}
          </button>
        </div>
      )}
    </main>
  );
}
