"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";
import { buttonPrimary, buttonGhost } from "@/lib/styles";
import { Camera, Image as ImageIcon, X } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ImportRecipePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { token, logout } = useAuth();
  const router = useRouter();
  const t = useTranslations("import");
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    setFiles((prev) => [...prev, ...selected]);
    e.target.value = ""; // allows picking the same file again later
  }

  function removeFile(i: number) {
    setFiles((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) return;
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("images", f));

      const res = await fetch(`${API_URL}/recipes/import-images`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.status === 401) {
        logout();
        return;
      }
      if (!res.ok) throw new Error();

      const recipe = await res.json();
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
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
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
          type="submit"
          disabled={files.length === 0 || loading}
          className={`${buttonPrimary} ${loading ? "animate-pulse" : ""}`}
        >
          {loading ? t("importing") : t("importButton")}
        </button>
      </form>
    </main>
  );
}
