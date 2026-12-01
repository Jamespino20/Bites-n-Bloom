import Link from "next/link";
import { Specials } from "@/components/specials";
import { Gallery } from "@/components/gallery";

export default function Home() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-sibol-green text-sibol-cream p-8 md:p-12 anim-rise">
        <p className="text-xs uppercase tracking-[0.25em] opacity-80">
          Sibol Cafe · Pinaod, San Ildefonso, Bulacan
        </p>
        <h1 className="font-display text-4xl md:text-6xl mt-2">
          Enter the cafe <em className="text-sibol-pink not-italic">and watch it grow.</em>
        </h1>
        <p className="mt-4 max-w-xl opacity-90">
          Dishes, drinks, and bouquets — order ahead, claim with a code, skip the
          second queue. Where growth begins.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/menu"
            className="rounded-full bg-sibol-cream text-sibol-green font-bold px-6 py-3"
          >
            Browse the menu ↓
          </Link>
          <Link
            href="/tour"
            className="rounded-full border border-sibol-cream px-6 py-3"
          >
            Walk the 3D cafe →
          </Link>
        </div>
      </section>
      <section aria-label="How ordering works">
        <h2 className="font-display text-2xl mb-3">Order ahead, skip the queue</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            { t: "Pick your craving", d: "Dishes, drinks, and bouquets — pay nothing online." },
            { t: "Get a claim code", d: "One code per order, up to three open at a time." },
            { t: "Cash on pickup", d: "Show the code or its QR at the counter and pay there." },
          ].map((s) => (
            <li key={s.t} className="rounded-xl border border-sibol-sand bg-white p-4">
              <p className="font-bold">{s.t}</p>
              <p className="mt-1 text-sm opacity-70">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>
      <Gallery />
      <Specials />
    </div>
  );
}
