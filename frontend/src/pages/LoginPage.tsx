import { useState, type SubmitEvent } from "react";
import { Button } from "../components/atoms/Button";
import { Notice } from "../components/atoms/Notice";

export function LoginPage({
  busy,
  onSignIn,
}: Readonly<{
  busy: boolean;
  onSignIn: (email: string, password: string) => Promise<boolean>;
}>) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      if (await onSignIn(email, password)) {
        setPassword("");
        window.location.hash = "#products";
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo iniciar sesión.",
      );
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="login-page">
      <form
        className="login-card"
        onSubmit={submit}
        aria-labelledby="login-title"
      >
        <p className="eyebrow">CEMACO · INVENTARIO</p>
        <h1 id="login-title">Iniciar sesión</h1>
        <p className="muted">
          Ingresa con tu cuenta para administrar productos.
        </p>
        <label>
          <span>Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          <span>Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" variant="primary" className="full" pending={busy}>
          Ingresar
        </Button>
        <p className="auth-link">
          ¿No tienes cuenta? <a href="#register">Regístrate</a>
        </p>
      </form>
    </main>
  );
}
