"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function TrackIndex() {
  const [code, setCode] = useState("");
  const router = useRouter();
  const go = () => {
    const c = code.trim().toUpperCase();
    if (c) router.push(`/track/${encodeURIComponent(c)}`);
  };
  useEffect(() => {
    try {
      const last = localStorage.getItem("sibol-claim");
      if (last) setCode(last);
    } catch {
      /* private mode */
    }
  }, []);
  return (
    <div className="max-w-md">
      <h1 className="font-display text-3xl mb-2">Track your order</h1>
      <p className="opacity-70 text-sm mb-4">
        Enter the code shown after checkout — it looks like SB-XXXX.
      </p>
      <div className="flex gap-2">
        <div className="flex-1">
          <label htmlFor="track-code" className="sr-only">
            Claim code
          </label>
          <input
            id="track-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && go()}
            placeholder="SB-XXXX"
            autoComplete="off"
            className="w-full rounded-xl border border-sibol-sand bg-white p-3 uppercase tnum outline-none focus:border-sibol-green"
          />
        </div>
        <button onClick={go} className="rounded-xl bg-sibol-green text-white font-bold px-6 hover:opacity-90">
          Track
        </button>
      </div>
    </div>
  );
}
