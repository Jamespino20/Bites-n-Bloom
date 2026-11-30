import { Specials } from "@/components/specials";

export default function Home() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-sibol-green text-sibol-cream p-8 md:p-12">
        <p className="text-xs uppercase tracking-[0.25em] opacity-80">
          Sibol Cafe · Baliwag, Bulacan
        </p>
        <h1 className="font-display text-4xl md:text-6xl mt-2">
          Enter the cafe <em className="text-sibol-pink not-italic">and watch it grow.</em>
        </h1>
        <p className="mt-4 max-w-xl opacity-90">
          Dishes, drinks, and bouquets — order ahead, claim with a code, skip the
          second queue. Where growth begins.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/menu"
            className="rounded-full bg-sibol-cream text-sibol-green font-bold px-6 py-3"
          >
            Browse the menu ↓
          </a>
          <a
            href="https://sibolcoffeeandflowers-kloudexa.vercel.app/3d-cafe.html"
            className="rounded-full border border-sibol-cream px-6 py-3"
          >
            Walk the 3D cafe →
          </a>
        </div>
      </section>
      <Specials />
    </div>
  );
}
