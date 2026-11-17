import { Button } from "../components/atoms/Button";

export function ClientRestrictedPage({
  onSignOut,
}: Readonly<{ onSignOut: () => void }>) {
  return (
    <main id="main-content" tabIndex={-1} className="login-page">
      <section className="login-card" aria-labelledby="restricted-title">
        <h1 id="restricted-title" className="visually-hidden">
          Acceso restringido
        </h1>
        <p>No tienes acceso a esta vista, contacta con un administrador.</p>
        <Button variant="primary" className="full" onClick={onSignOut}>
          Cerrar sesión
        </Button>
      </section>
    </main>
  );
}
