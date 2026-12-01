"use client";

import { useState } from "react";

// Photo that degrades to nothing: if the file isn't in public/ yet (or
// fails), it unmounts instead of showing a broken-image icon.
export function ProductPhoto({
  src,
  alt,
  className = "",
  eager = false,
  onLoad,
}: {
  src?: string;
  alt: string;
  className?: string;
  eager?: boolean;
  onLoad?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailed(true)}
      onLoad={onLoad}
      className={className}
    />
  );
}
