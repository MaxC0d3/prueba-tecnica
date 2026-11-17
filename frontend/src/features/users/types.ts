import type { Role } from '../../auth/session'

export type User = { id: string; name: string; email: string; role: Role }
export type NewUser = { name: string; email: string; password: string; role: Role }

export function validateNewUser(user: NewUser) {
  if (!user.name.trim() || user.name.trim().length > 250) return 'Ingresa un nombre de hasta 250 caracteres.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email) || user.email.length > 250) return 'Ingresa un email válido.'
  if (user.password.length < 12 || user.password.length > 256) return 'La contraseña debe tener de 12 a 256 caracteres.'
  return ''
}
