export function validEmail(email: string) {
  return /^[^\s@]+@[^\s@.]+\.[^\s@]+$/.test(email);
}

export function validateRegistration(email: string, password: string) {
  if (!validEmail(email.trim())) return "Ingresa un email válido.";
  if (
    password.length < 12 ||
    password.length > 256 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9\s]/.test(password)
  ) {
    return "La contraseña debe tener entre 12 y 256 caracteres e incluir mayúscula, minúscula, número y carácter especial.";
  }
  return "";
}
