export function Notice({
  children,
  kind = "error",
}: Readonly<{ children: string; kind?: "error" | "success" }>) {
  return kind === "error" ? (
    <p className="banner error" role="alert">
      {children}
    </p>
  ) : (
    <output className="banner success">{children}</output>
  );
}
