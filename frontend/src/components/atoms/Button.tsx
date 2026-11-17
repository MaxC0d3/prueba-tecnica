import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "quiet";
  pending?: boolean;
};

export function Button({
  variant = "secondary",
  className = "",
  pending = false,
  disabled,
  children,
  ...props
}: Props) {
  return (
    <button
      type="button"
      className={`${variant} ${className}`.trim()}
      disabled={disabled || pending}
      aria-busy={pending}
      {...props}
    >
      {pending ? (
        <>
          <span className="visually-hidden">{children}</span>
          <span className="spinner" aria-hidden="true" />
        </>
      ) : (
        children
      )}
    </button>
  );
}
