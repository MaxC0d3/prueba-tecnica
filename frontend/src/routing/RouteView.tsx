import type { useSession } from "../auth/useSession";
import { ClientRestrictedPage } from "../pages/ClientRestrictedPage";
import { LoginPage } from "../pages/LoginPage";
import { ProductsPage } from "../pages/ProductsPage";
import { RegisterPage } from "../pages/RegisterPage";
import { UsersPage } from "../pages/UsersPage";
import { AdminTemplate } from "../templates/AdminTemplate";
import type { Page } from "./useHashPage";

type Session = ReturnType<typeof useSession>;

export function RouteView({
  session,
  page,
}: Readonly<{ session: Session; page: Page }>) {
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
      {content}
    </AdminTemplate>
  );
}
