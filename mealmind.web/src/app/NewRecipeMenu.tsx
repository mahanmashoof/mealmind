"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  CirclePlus,
  Pencil,
  ImageUp,
  Sparkles,
  Link as LinkIcon,
} from "lucide-react";

export default function NewRecipeMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const t = useTranslations("nav");

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 cursor-pointer"
      >
        <CirclePlus size={16} /> {t("newRecipe")}
      </button>
      {open && (
        <ul className="absolute z-50 right-0 mt-2 bg-ink border border-parchment/20 rounded shadow-lg min-w-45 text-sm">
          <li>
            <Link
              href="/recipes/new"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-parchment/10"
            >
              <Pencil size={14} /> {t("newManually")}
            </Link>
          </li>
          <li>
            <Link
              href="/recipes/import"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-parchment/10"
            >
              <ImageUp size={14} /> {t("newFromPhoto")}
            </Link>
          </li>
          <li>
            <Link
              href="/recipes/ai-generate"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-parchment/10"
            >
              <Sparkles size={14} /> {t("newWithAi")}
            </Link>
          </li>
          <li>
            <Link
              href="/recipes/import-url"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-parchment/10"
            >
              <LinkIcon size={14} /> {t("newFromUrl")}
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}
