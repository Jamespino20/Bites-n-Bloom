"use client";

import { useCallback, useEffect, useState } from "react";

type Note = { id: string; body: string; color: string | null; pseudonym: string | null };

const COLORS = ["#f6e8a0", "#f3c6d4", "#d9e8c8", "#d4e6f0"];

export default function WallPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [sent, setSent] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/wall");
    if (res.ok) setNotes((await res.json()).notes);
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const pin = async () => {
    if (text.trim().length < 2) return;
    const res = await fetch("/api/wall", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: text.trim(), color }),
    });
    if (res.ok) {
      setText("");
      setSent(true);
      setTimeout(() => setSent(false), 4000);
    }
  };

  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Freedom Wall</h1>
      <p className="opacity-70 text-sm mb-4">
        Anonymous notes. Posts appear after staff approval.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={140}
        placeholder="Leave a kind thought…"
        className="w-full rounded-xl border border-sibol-sand bg-white p-3 min-h-20"
      />
      <div className="flex gap-2 mt-2 items-center">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            style={{ background: c }}
            aria-label="note color"
            className={`w-8 h-8 rounded-full border-2 ${color === c ? "border-sibol-green" : "border-transparent"}`}
          />
        ))}
        <button
          onClick={pin}
          className="ml-auto rounded-full bg-sibol-green text-white font-bold px-5 py-2 text-sm"
        >
          Pin my note 📌
        </button>
      </div>
      {sent && <p className="text-sm mt-2 text-sibol-green">Pinned — shows here once approved. 🌱</p>}
      <div className="grid gap-2 mt-5 sm:grid-cols-2">
        {notes.map((n, i) => (
          <div
            key={n.id}
            style={{ background: n.color ?? COLORS[i % COLORS.length] }}
            className="rounded-md rounded-tr-2xl p-3 text-sm shadow-sm"
          >
            📌 {n.body}
          </div>
        ))}
        {!notes.length && <p className="opacity-70 text-sm">Wall is empty — pin the first note.</p>}
      </div>
    </div>
  );
}
