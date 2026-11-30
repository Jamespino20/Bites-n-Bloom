import { Suspense } from "react";
import { Tracker } from "./tracker";

export default function TrackPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Tracker />
    </Suspense>
  );
}
