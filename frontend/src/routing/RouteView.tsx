import { lazy, Suspense } from "react";
import type { useSession } from "../auth/useSession";
import { ClientRestrictedPage } from "../pages/ClientRestrictedPage";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import { AdminTemplate } from "../templates/AdminTemplate";
import { Skeleton } from "../components/atoms/Skeleton";
import type { Page } from "./useHashPage";

type Session = ReturnType<typeof useSession>;
const ProductsPage = lazy(() =>
  import("../pages/ProductsPage").then(({ ProductsPage }) => ({
    default: ProductsPage,
  })),
);
const UsersPage = lazy(() =>
  import("../pages/UsersPage").then(({ UsersPage }) => ({
    default: UsersPage,
  })),
);

export function RouteView({
  session,
  page,
}: Readonly<{ session: Session; page: Page }>) {
  if (!session.ready)
    return (
      <main id="main-content" tabIndex={-1} className="login-page">
        <output>Restaurando sesión…</output>
      </main>
    );

  if (!session.role) {
    if (page === "register")
      return <RegisterPage busy={session.busy} onRegister={session.register} />;
    return <LoginPage busy={session.busy} onSignIn={session.signIn} />;
  }

  if (session.role === "client")
    return <ClientRestrictedPage onSignOut={session.signOut} />;

  const staffPage =
    page === "users" && session.role === "admin" ? "users" : "products";
  const content =
    staffPage === "users" ? (
      <UsersPage email={session.email} onRoleChange={session.signOut} />
    ) : (
      <ProductsPage role={session.role} />
    );

  return (
    <AdminTemplate
      role={session.role}
      page={staffPage}
      onSignOut={session.signOut}
    >
      <Suspense
        fallback={
          <div className="content">
            <output className="visually-hidden">Cargando página…</output>
            <Skeleton width="100%" height="60vh" />
          </div>
        }
      >
        {content}
      </Suspense>
    </AdminTemplate>
  );
}
