import { useState, type SubmitEvent } from "react";
import type { Role } from "../auth/session";
import { Button } from "../components/atoms/Button";
import { Notice } from "../components/atoms/Notice";
import { PageHeading } from "../components/molecules/PageHeading";
import { formString, type NewUser, type User } from "../features/users/types";
import { useUsers } from "../features/users/useUsers";

export function UsersPage({
  email,
  onRoleChange,
}: Readonly<{
  email: string;
  onRoleChange: () => void;
}>) {
  const team = useUsers();
  const [message, setMessage] = useState("");

  async function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input: NewUser = {
      name: formString(data, "name"),
      email: formString(data, "email").trim(),
      password: formString(data, "password"),
      role: (formString(data, "role") || "collaborator") as Role,
    };
    team.setError("");
    try {
      await team.create(input);
      form.reset();
      setMessage("Usuario creado.");
    } catch (cause) {
      team.setError(
        cause instanceof Error ? cause.message : "No se pudo crear el usuario.",
      );
    }
  }

  async function changeRole(user: User, role: Role) {
    team.setError("");
    try {
      const updated = await team.changeRole(user, role);
      setMessage(`Rol de ${updated.name} actualizado.`);
      if (updated.email.toLowerCase() === email.toLowerCase()) onRoleChange();
    } catch (cause) {
      team.setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar el rol.",
      );
    }
  }

  return (
    <section id="users" className="content" aria-labelledby="users-title">
      <PageHeading
        id="users-title"
        eyebrow="ADMINISTRACIÓN"
        title="Usuarios y roles"
        description="Crea cuentas y administra permisos de acceso."
      />
      <form className="panel user-create" onSubmit={create}>
        <h2>Crear usuario</h2>
        <div className="form-grid user-grid">
          <label>
            <span>Nombre</span>
            <input name="name" required maxLength={250} />
          </label>
          <label>
            <span>Email</span>
            <input name="email" type="email" required maxLength={250} />
          </label>
          <label>
            <span>Contraseña</span>
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={256}
              autoComplete="new-password"
              aria-describedby="user-password-hint"
            />
            <span id="user-password-hint" className="field-hint">
              12–256 caracteres.
            </span>
          </label>
          <label>
            <span>Rol</span>
            <select name="role" defaultValue="client">
              <option value="client">Cliente</option>
              <option value="collaborator">Colaborador</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
        </div>
        <Button type="submit" variant="primary">
          Crear cuenta
        </Button>
      </form>
      {team.error && <Notice>{team.error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}
      <section className="panel" aria-label="Listado de usuarios">
        <h2>
          Equipo <span className="count">{team.users.length}</span>
        </h2>
        {team.loading && <output className="muted">Cargando usuarios…</output>}
        {!team.loading && team.error && !team.users.length && <p className="muted">No se pudo cargar el equipo.</p>}
        {!team.loading && !team.error && !team.users.length && <p className="muted">Aún no hay usuarios.</p>}
        {!team.loading && !!team.users.length && (
          <div className="table-wrap">
            <table>
              <caption className="visually-hidden">Equipo</caption>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Email</th>
                  <th scope="col">Rol</th>
                </tr>
              </thead>
              <tbody>
                {team.users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <label
                        className="visually-hidden"
                        htmlFor={`role-${user.id}`}
                      >
                        Rol de {user.name}
                      </label>
                      <select
                        id={`role-${user.id}`}
                        value={user.role}
                        onChange={(event) =>
                          void changeRole(user, event.target.value as Role)
                        }
                      >
                        <option value="admin">Administrador</option>
                        <option value="collaborator">Colaborador</option>
                        <option value="client">Cliente</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
