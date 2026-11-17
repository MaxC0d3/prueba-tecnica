import type { CSSProperties } from "react";

export function Skeleton({
  width,
  height,
}: Readonly<{
  width: CSSProperties["width"];
  height: CSSProperties["height"];
}>) {
  return (
    <span className="skeleton" style={{ width, height }} aria-hidden="true" />
  );
}
