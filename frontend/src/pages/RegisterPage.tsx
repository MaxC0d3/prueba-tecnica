import { useState, type SubmitEvent } from "react";
import { validateRegistration } from "../auth/credentials";
import { Button } from "../components/atoms/Button";
import { Notice } from "../components/atoms/Notice";

export function RegisterPage({
  busy,
  onRegister,
}: Readonly<{
  busy: boolean;
  onRegister: (email: string, password: string) => Promise<boolean>;
}>) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateRegistration(email, password);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    try {
      if (await onRegister(email, password)) window.location.hash = "#products";
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo crear la cuenta.",
      );
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="login-page">
      <form
        className="login-card"
        onSubmit={submit}
        aria-labelledby="register-title"
      >
        <p className="eyebrow">CEMACO · INVENTARIO</p>
        <h1 id="register-title">Crear cuenta</h1>
        <p className="muted">Regístrate para solicitar acceso a productos.</p>
        <label>
          <span>Email</span>
          <input
            type="email"
            autoComplete="email"
            required
            maxLength={250}
            aria-invalid={error.startsWith("Ingresa un email") || undefined}
            aria-describedby={
              error.startsWith("Ingresa un email")
                ? "register-error"
                : undefined
            }
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
            }}
          />
        </label>
        <label>
          <span>Contraseña</span>
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={256}
            aria-invalid={error.startsWith("La contraseña") || undefined}
            aria-describedby={
              error.startsWith("La contraseña")
                ? "password-hint register-error"
                : "password-hint"
            }
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError("");
            }}
          />
          <span id="password-hint" className="field-hint">
            12–256 caracteres; incluye mayúscula, minúscula, número y símbolo.
          </span>
        </label>
        {error && (
          <div id="register-error">
            <Notice>{error}</Notice>
          </div>
        )}
        <Button
          type="submit"
          variant="primary"
          className="full"
          disabled={busy}
        >
          {busy ? "Creando cuenta…" : "Registrarme"}
        </Button>
        <p className="auth-link">
          ¿Ya tienes cuenta? <a href="#login">Inicia sesión</a>
        </p>
      </form>
    </main>
  );
}
