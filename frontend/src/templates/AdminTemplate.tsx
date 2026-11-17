import type { ReactNode } from "react";
import type { StaffRole } from "../auth/session";
import { TopBar } from "../components/organisms/TopBar";
import type { Page } from "../routing/useHashPage";

export function AdminTemplate({
  role,
  page,
  onSignOut,
  children,
}: Readonly<{
  role: StaffRole;
  page: Exclude<Page, "login" | "register">;
  onSignOut: () => void;
  children: ReactNode;
}>) {
  return (
    <div className="app-shell">
      <TopBar role={role} page={page} onSignOut={onSignOut} />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
