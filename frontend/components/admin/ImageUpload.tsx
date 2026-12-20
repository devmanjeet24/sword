"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/lib/api";
import { useToast } from "./ui";

const ACCEPT = "image/jpeg,image/png,image/webp";

// One picture: shows a preview, lets the admin pick a file (uploaded + compressed on the server) or remove it.
export function ImageUpload({ value, onChange, folder }: { value: string; onChange: (url: string) => void; folder: string }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadImage(file, folder));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "err");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="adm-img">
      {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an external image */}
      {value && <img src={value} alt="Preview" />}
      <div className="adm-row">
        <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0])} />
        <button type="button" className="adm-btn sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Uploading…" : value ? "Change image" : "Choose image"}
        </button>
        {value && !busy && <button type="button" className="adm-btn sm danger" onClick={() => onChange("")}>Remove</button>}
      </div>
    </div>
  );
}

// Several pictures in order (first one is the main picture).
export function ImageListUpload({ value, onChange, folder, max = 8 }: { value: string[]; onChange: (urls: string[]) => void; folder: string; max?: number }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const urls = [...value];
    try {
      for (const f of Array.from(files)) {
        if (urls.length >= max) { toast(`You can add up to ${max} images.`, "err"); break; }
        urls.push(await uploadImage(f, folder));
        onChange([...urls]);
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "err");
      onChange(urls);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const move = (i: number, d: number) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      {value.length > 0 && (
        <div className="adm-imgs" style={{ marginBottom: 12 }}>
          {value.map((u, i) => (
            <div key={u}>
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
              <img src={u} alt={`Image ${i + 1}`} />
              {i === 0 && <span className="adm-badge ok main">Main</span>}
              <div className="tools">
                <button type="button" className="adm-btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">←</button>
                <button type="button" className="adm-btn sm" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move later">→</button>
                <button type="button" className="adm-btn sm danger" onClick={() => onChange(value.filter((_, n) => n !== i))} aria-label="Remove image">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => add(e.target.files)} />
      <button type="button" className="adm-btn" disabled={busy || value.length >= max} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : "+ Add images"}
      </button>
    </div>
  );
}
