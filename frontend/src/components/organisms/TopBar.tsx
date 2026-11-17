import type { StaffRole } from "../../auth/session";
import { Button } from "../atoms/Button";
import type { Page } from "../../routing/useHashPage";

export function TopBar({
  role,
  page,
  onSignOut,
}: Readonly<{ role: StaffRole; page: Page; onSignOut: () => void }>) {
  return (
    <header className="topbar">
      <a className="brand" href="#products">
        <span className="brand-mark">C</span>
        <span>
          Cemaco<small>Administración</small>
        </span>
      </a>
      <nav aria-label="Navegación principal">
        <a
          className={page === "products" ? "active" : ""}
          href="#products"
          aria-current={page === "products" ? "page" : undefined}
        >
          Productos
        </a>
        {role === "admin" && (
          <a
            className={page === "users" ? "active" : ""}
            href="#users"
            aria-current={page === "users" ? "page" : undefined}
          >
            Usuarios
          </a>
        )}
      </nav>
      <div className="account">
        <span>{role === "admin" ? "Administrador" : "Colaborador"}</span>
        <Button variant="quiet" onClick={onSignOut}>
          Cerrar sesión
        </Button>
      </div>
    </header>
  );
}
