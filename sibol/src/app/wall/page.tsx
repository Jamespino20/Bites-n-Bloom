"use client";

import { useCallback, useEffect, useState } from "react";
import { NOTE_COLORS, StickyNote, tiltFor } from "@/components/sticky-note";

type Note = { id: string; body: string; color: string | null; pseudonym: string | null };

export default function WallPage() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [text, setText] = useState("");
  const [handle, setHandle] = useState("");
  const [color, setColor] = useState<string>(NOTE_COLORS[0].hex);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/wall");
      if (res.ok) setNotes((await res.json()).notes);
    } catch {
      setNotes((prev) => prev ?? []);
    }
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const ready = text.trim().length >= 2;
  const pin = async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/wall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: text.trim(),
          color,
          pseudonym: handle.trim() || undefined,
        }),
      });
      if (res.ok) {
        setText("");
        setSent(true);
        setTimeout(() => setSent(false), 4000);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Freedom Wall</h1>
      <p className="opacity-80 text-sm mb-4">
        Pin a note for the cafe wall. Staff approve every note before it shows.
      </p>

      <div className="rounded-2xl border border-sibol-sand bg-white p-4">
        <label htmlFor="wall-note" className="text-sm font-bold">
          Your note
        </label>
        <textarea
          id="wall-note"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={140}
          placeholder="Leave a kind thought…"
          className="mt-1 w-full rounded-xl border border-sibol-sand bg-white p-3 min-h-20 text-sm outline-none focus:border-sibol-green"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label htmlFor="wall-handle" className="sr-only">
            Sign it (optional)
          </label>
          <input
            id="wall-handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            maxLength={24}
            placeholder="Sign it (optional)"
            className="rounded-full border border-sibol-sand bg-white px-3 py-1.5 text-sm outline-none focus:border-sibol-green"
          />
          <span className="tnum ml-auto text-xs opacity-60" aria-live="polite">
            {text.trim().length}/140 · min 2
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex gap-2" role="radiogroup" aria-label="Note color">
            {NOTE_COLORS.map((c) => (
              <label key={c.hex} title={c.name} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="note-color"
                  value={c.hex}
                  checked={color === c.hex}
                  onChange={() => setColor(c.hex)}
                  className="peer sr-only"
                  aria-label={`${c.name} note`}
                />
                <span
                  style={{ background: c.hex }}
                  className={`block h-8 w-8 rounded-full border-2 transition peer-checked:border-sibol-green peer-checked:scale-110 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sibol-leaf ${
                    color === c.hex ? "border-sibol-green" : "border-black/10 hover:scale-105"
                  }`}
                />
              </label>
            ))}
          </div>
          <button
            onClick={pin}
            disabled={!ready || busy}
            className="ml-auto rounded-full bg-sibol-green px-5 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-40"
          >
            {busy ? "Pinning…" : "Pin my note"}
          </button>
        </div>
        {sent && (
          <p className="mt-2 text-sm text-sibol-green" role="status">
            Pinned — shows here once approved.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-6 pt-1">
        {notes === null &&
          [0, 1, 2, 3].map((i) => (
            <div
              key={i}
              aria-label="Loading notes"
              className="h-32 w-full animate-pulse rounded-sm sm:w-64"
              style={{ background: NOTE_COLORS[i % NOTE_COLORS.length].hex, opacity: 0.55 }}
            />
          ))}
        {(notes ?? []).map((n, i) => (
          <div key={n.id} className="w-full sm:w-64">
            <StickyNote
              body={n.body}
              color={n.color}
              handle={n.pseudonym}
              tilt={tiltFor(n.id, i)}
            />
          </div>
        ))}
        {notes !== null && !notes.length && (
          <div className="break-inside-avoid rounded-2xl border-2 border-dashed border-sibol-sand bg-white/60 p-6 text-sm">
            <p className="font-bold">Nothing pinned yet.</p>
            <p className="mt-1 opacity-70">
              Write the first note above — staff approve every note, then it
              joins this wall and the cork board inside the 3D cafe.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
