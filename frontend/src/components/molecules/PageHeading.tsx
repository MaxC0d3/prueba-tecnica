import type { ReactNode } from "react";

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
  id,
}: Readonly<{
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  id?: string;
}>) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 id={id}>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {action}
    </div>
  );
}
