import { useEffect } from "react";
import { useSession } from "./auth/useSession";
import { useHashPage } from "./routing/useHashPage";
import { RouteView } from "./routing/RouteView";
import { SiteHeader } from "./components/organisms/SiteHeader";
import { SiteFooter } from "./components/organisms/SiteFooter";
import "./App.css";
import "./brand.css";

export default function App() {
  const session = useSession();
  const page = useHashPage();

  useEffect(() => {
    if (
      session.role &&
      (page === "login" ||
        page === "register" ||
        (page === "users" && session.role !== "admin"))
    ) {
      window.location.hash = "#products";
      return;
    }
    const main = document.getElementById("main-content");
    let title = "Productos";
    if (!session.role)
      title = page === "register" ? "Crear cuenta" : "Iniciar sesión";
    else if (session.role === "client") title = "Acceso restringido";
    else if (page === "users" && session.role === "admin")
      title = "Usuarios y roles";
    document.title = `${title} · Cemaco`;
    main?.focus();
  }, [page, session.role]);

  return (
    <div className="site-layout">
      {SiteHeader}
      <RouteView session={session} page={page} />
      {SiteFooter}
    </div>
  );
}
