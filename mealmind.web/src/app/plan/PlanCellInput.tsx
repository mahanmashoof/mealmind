"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/auth-context";
import { assignRecipe } from "@/lib/api/plans";
import { Recipe } from "@/types/recipe";

export default function PlanCellInput({
  planId,
  day,
  slot,
  recipes,
  onDone,
}: {
  planId: number;
  day: string;
  slot: string;
  recipes: Recipe[];
  onDone: () => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [rect, setRect] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { authFetch } = useAuth();

  useEffect(() => setMounted(true), []);

  const matches = query.trim()
    ? recipes
        .filter((r) =>
          r.name.toLowerCase().includes(query.trim().toLowerCase()),
        )
        .slice(0, 6)
    : [];

  function updatePosition() {
    const el = inputRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setRect({ top: r.bottom + 2, left: r.left, width: r.width });
  }

  function handleFocus() {
    updatePosition();
    setOpen(true);
  }

  async function pick(recipe: Recipe) {
    setOpen(false);
    setQuery("");
    await assignRecipe(authFetch, planId, day, slot, recipe.id, 4);
    onDone();
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          updatePosition();
          setOpen(true);
        }}
        onFocus={handleFocus}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="+"
        className="w-full text-xs border border-stone rounded px-1 py-1 bg-surface"
        maxLength={40}
      />
      {mounted &&
        open &&
        matches.length > 0 &&
        rect &&
        createPortal(
          <ul
            style={{
              position: "fixed",
              top: rect.top,
              left: rect.left,
              width: Math.max(rect.width, 160),
            }}
            className="z-50 bg-surface border border-stone rounded shadow-sm max-h-40 overflow-y-auto"
          >
            {matches.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  title={r.name}
                  onMouseDown={() => pick(r)}
                  className="w-full text-left text-xs px-2 py-1 hover:bg-basil hover:text-parchment truncate block"
                >
                  {r.name}
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </div>
  );
}
