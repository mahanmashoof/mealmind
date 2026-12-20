"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Search,
  LayoutGrid,
  List as ListIcon,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";
import RecipeCard from "./RecipeCard";
import { Recipe } from "@/types/recipe";
import { getMySettings } from "@/lib/api/settings";

const PAGE_SIZE = 9;
const PROTEIN_THRESHOLD = 20; // grams
const CALORIE_THRESHOLD = 400; // cal
const QUICK_THRESHOLD = 30; // minutes

type SortKey = "name" | "calories" | "portions";

export default function RecipeBrowser({ recipes }: { recipes: Recipe[] }) {
  const { userId, authFetch } = useAuth();
  const t = useTranslations("home");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("name");
  const [desc, setDesc] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [proteinRich, setProteinRich] = useState(false);
  const [lowCalorie, setLowCalorie] = useState(false);
  const [quick, setQuick] = useState(false);
  const [dietarySettings, setDietarySettings] = useState<{
    avoidVegetarianOnly: boolean;
    avoidVeganOnly: boolean;
    avoidAllergens: string[];
  } | null>(null);

  useEffect(() => {
    if (userId) getMySettings(authFetch).then(setDietarySettings);
  }, [userId]);

  const filtered = useMemo(() => {
    let result = recipes;

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      result = result.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q)),
      );
    }
    if (onlyMine) result = result.filter((r) => r.userId === userId);
    if (proteinRich)
      result = result.filter(
        (r) => r.nutrition.proteinGrams >= PROTEIN_THRESHOLD,
      );
    if (lowCalorie)
      result = result.filter((r) => r.nutrition.calories <= CALORIE_THRESHOLD);
    if (quick)
      result = result.filter(
        (r) =>
          r.cookingTimeMinutes != null &&
          r.cookingTimeMinutes <= QUICK_THRESHOLD,
      );

    result = [...result].sort((a, b) => {
      let diff = 0;
      if (sort === "name") diff = a.name.localeCompare(b.name);
      else if (sort === "calories")
        diff = a.nutrition.calories - b.nutrition.calories;
      else diff = a.portions - b.portions;
      if (diff === 0) diff = a.name.localeCompare(b.name);
      return desc ? -diff : diff;
    });

    if (dietarySettings?.avoidVeganOnly)
      result = result.filter((r) => !!r.isVegan);
    else if (dietarySettings?.avoidVegetarianOnly)
      result = result.filter((r) => !!r.isVegetarian);
    if (dietarySettings?.avoidAllergens.length) {
      result = result.filter(
        (r) =>
          !(r.allergens ?? []).some((a) =>
            dietarySettings.avoidAllergens.includes(a),
          ),
      );
    }

    return result;
  }, [
    recipes,
    query,
    sort,
    desc,
    onlyMine,
    proteinRich,
    lowCalorie,
    quick,
    userId,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page_ = Math.min(page, totalPages);
  const pageItems = filtered.slice((page_ - 1) * PAGE_SIZE, page_ * PAGE_SIZE);

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-2">
        <div className="flex items-center gap-2 border border-stone rounded px-3 py-2 bg-surface flex-1">
          <Search size={16} className="text-ink/40" />
          <input
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="bg-transparent outline-none text-sm flex-1"
          />
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="border border-stone rounded px-2 py-2 bg-surface text-sm"
        >
          <option value="name">{t("sortName")}</option>
          <option value="calories">{t("sortCalories")}</option>
          <option value="portions">{t("sortPortions")}</option>
        </select>

        <button
          onClick={() => setDesc(!desc)}
          className="border border-stone rounded px-2 py-2 bg-surface"
          aria-label={desc ? "Sort descending" : "Sort ascending"}
        >
          {desc ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
        </button>

        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`border border-stone rounded px-2 py-2 ${showFilters ? "bg-basil text-parchment" : "bg-surface"}`}
          aria-label="Toggle filters"
        >
          <SlidersHorizontal size={16} />
        </button>

        {userId && (
          <label className="flex items-center gap-1 text-sm px-2">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => {
                setOnlyMine(e.target.checked);
                setPage(1);
              }}
            />
            {t("mineOnly")}
          </label>
        )}

        <div className="flex border border-stone rounded overflow-hidden">
          <button
            onClick={() => setView("list")}
            className={`px-2 py-2 ${view === "list" ? "bg-basil text-parchment" : "bg-surface"}`}
            aria-label="List view"
          >
            <ListIcon size={16} />
          </button>
          <button
            onClick={() => setView("grid")}
            className={`px-2 py-2 ${view === "grid" ? "bg-basil text-parchment" : "bg-surface"}`}
            aria-label="Grid view"
          >
            <LayoutGrid size={16} />
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="flex flex-wrap gap-3 mb-4 px-1 text-sm animate-fade-in">
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={proteinRich}
              onChange={(e) => {
                setProteinRich(e.target.checked);
                setPage(1);
              }}
            />
            {t("filterProtein")}
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={lowCalorie}
              onChange={(e) => {
                setLowCalorie(e.target.checked);
                setPage(1);
              }}
            />
            {t("filterLowCal")}
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={quick}
              onChange={(e) => {
                setQuick(e.target.checked);
                setPage(1);
              }}
            />
            {t("filterQuick")}
          </label>
        </div>
      )}

      {pageItems.length === 0 ? (
        <p className="text-ink/60 text-center py-10">{t("noResults")}</p>
      ) : (
        <ul
          className={
            view === "grid"
              ? "grid grid-cols-2 sm:grid-cols-3 gap-3"
              : "flex flex-col gap-3"
          }
        >
          {pageItems.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} view={view} />
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4 text-sm">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page_ === 1}
            className="disabled:opacity-30"
          >
            {t("prev")}
          </button>
          <span className="text-ink/60">
            {page_} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page_ === totalPages}
            className="disabled:opacity-30"
          >
            {t("next")}
          </button>
        </div>
      )}
    </div>
  );
}
