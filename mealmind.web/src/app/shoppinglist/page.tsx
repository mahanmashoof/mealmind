"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";
import {
  generateShoppingList,
  getMyShoppingList,
  updateShoppingListItem,
} from "@/lib/api/shoppingList";
import { ShoppingList, ShoppingListItem } from "@/types/shoppingList";
import Link from "next/link";
import { buttonPrimary } from "@/lib/styles";
import { getMyPlan } from "@/lib/api/plans";
import { removeShoppingListItem } from "@/lib/api/shoppingList";
import { Refrigerator } from "lucide-react";

const FRIDGE_KEY = "mealmind_fridge_ingredients";

function normalizeIngredientName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export default function ShoppingListPage() {
  const { authFetch } = useAuth();
  const t = useTranslations("shoppingList");
  const [list, setList] = useState<ShoppingList | null>(null);
  const [loading, setLoading] = useState(true);
  const [isStale, setIsStale] = useState(false);
  const [fridgeIngredients, setFridgeIngredients] = useState<string[]>([]);

  async function refresh() {
    const l = await getMyShoppingList(authFetch);
    setList(l);
    if (l) {
      const plan = await getMyPlan(authFetch);
      setIsStale(new Date(plan.lastModifiedAt) > new Date(l.createdAt));
    }
    setLoading(false);
  }

  async function regenerate() {
    await generateShoppingList(authFetch);
    refresh();
  }

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(FRIDGE_KEY);
      if (saved) setFridgeIngredients(JSON.parse(saved));
    } catch {
      /* Ignore malformed local fridge data. */
    }
    refresh();
  }, []);

  async function toggleChecked(item: ShoppingListItem) {
    await updateShoppingListItem(authFetch, item.id, {
      isChecked: !item.isChecked,
    });
    refresh();
  }

  async function updateQty(item: ShoppingListItem, qty: number) {
    await updateShoppingListItem(authFetch, item.id, { quantity: qty });
    refresh();
  }

  async function removeFromList(item: ShoppingListItem) {
    await removeShoppingListItem(authFetch, item.id);
    refresh();
  }

  if (loading) return <main className="px-4 py-6">{t("loading")}</main>;

  return (
    <main className="px-4 py-6">
      <h1 className="font-display uppercase text-2xl text-ink tracking-wide mb-4">
        {t("title")}
      </h1>
      {isStale && (
        <div className="bg-butter/20 border border-butter text-sm rounded px-3 py-2 mb-3 flex items-center justify-between">
          <span>{t("staleWarning")}</span>
          <button
            onClick={regenerate}
            className="text-basil font-medium whitespace-nowrap ml-2 cursor-pointer"
          >
            {t("regenerate")}
          </button>
        </div>
      )}
      {!list || list.items.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-ink/60 mb-4">{t("empty")}</p>
          <Link href="/plan" className={buttonPrimary}>
            {t("goToPlan")}
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {[...list.items]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((item) =>
              (() => {
                const needed = normalizeIngredientName(item.name);
                const inFridge =
                  needed.length > 0 &&
                  fridgeIngredients.some(
                    (ingredient) =>
                      normalizeIngredientName(ingredient) === needed,
                  );
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-2 bg-surface border border-stone rounded p-2"
                  >
                    <input
                      type="checkbox"
                      checked={item.isChecked}
                      onChange={() => toggleChecked(item)}
                    />
                    <span
                      className={`flex-1 text-sm truncate min-w-0 ${item.isChecked ? "line-through text-ink/40" : ""}`}
                    >
                      {item.name}
                    </span>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateQty(item, Number(e.target.value))}
                      className="w-16 text-xs border border-stone rounded px-1 py-1 bg-surface shrink-0"
                    />
                    <span className="text-xs text-ink/60 shrink-0">
                      {item.unit}
                    </span>
                    {inFridge && (
                      <button
                        type="button"
                        onClick={() => removeFromList(item)}
                        title={t("removeInFridge")}
                        aria-label={t("removeInFridge")}
                        className="text-basil hover:text-ink shrink-0 cursor-pointer"
                      >
                        <Refrigerator size={18} />
                      </button>
                    )}
                  </li>
                );
              })(),
            )}
        </ul>
      )}
    </main>
  );
}
