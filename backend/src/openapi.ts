import { SESSION_COOKIE } from "./modules/auth/session-cookie.js";

const schema = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const response = (name: string) => ({ $ref: `#/components/responses/${name}` });
const json = (name: string) => ({
  content: { "application/json": { schema: schema(name) } },
});
const id = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
const idempotencyKey = {
  name: "Idempotency-Key",
  in: "header",
  required: true,
  description:
    "UUID único por operación. Reutilizarlo con la misma petición devuelve la respuesta original durante 24 horas.",
  schema: { type: "string", format: "uuid" },
};
const sessionAuth = [{ sessionCookie: [] }, { bearerAuth: [] }];
const authErrors = {
  "401": response("Unauthorized"),
  "403": response("Forbidden"),
  "429": response("RateLimited"),
  "500": response("ServerError"),
};
const writeErrors = {
  "400": response("BadRequest"),
  "409": response("Conflict"),
  "413": response("TooLarge"),
  ...authErrors,
};

export const openApi = {
  openapi: "3.0.3",
  info: {
    title: "API de productos Cemaco",
    version: "1.0.0",
    description:
      "API REST de productos y usuarios. Las fechas se devuelven en formato ISO 8601. Cada respuesta incluye el encabezado x-request-id.",
  },
  tags: [
    { name: "Salud" },
    { name: "Autenticación" },
    { name: "Productos" },
    { name: "Usuarios" },
  ],
  paths: {
    "/livez": {
      get: {
        tags: ["Salud"],
        summary: "Liveness del proceso",
        responses: {
          "200": { description: "Proceso HTTP activo", ...json("HealthOk") },
        },
      },
    },
    "/readyz": {
      get: {
        tags: ["Salud"],
        summary: "Disponibilidad de PostgreSQL",
        responses: {
          "200": {
            description: "Base de datos disponible",
            ...json("HealthOk"),
          },
          "503": {
            description: "Base de datos no disponible",
            ...json("HealthUnavailable"),
          },
        },
      },
    },
    "/healthz": {
      get: {
        tags: ["Salud"],
        summary: "Estado de la base de datos",
        responses: {
          "200": {
            description: "Base de datos disponible",
            ...json("HealthOk"),
          },
          "503": {
            description: "Base de datos no disponible",
            ...json("HealthUnavailable"),
          },
          "429": response("RateLimited"),
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Autenticación"],
        summary: "Iniciar sesión",
        description:
          "Crea una sesión en una cookie HttpOnly. Límite adicional de 5 intentos por minuto por email normalizado; con email inválido, por IP.",
        requestBody: { required: true, ...json("LoginRequest") },
        responses: {
          "200": { description: "Sesión iniciada", ...json("Session") },
          "400": response("BadRequest"),
          "401": response("Unauthorized"),
          "413": response("TooLarge"),
          "429": response("RateLimited"),
          "500": response("ServerError"),
        },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Autenticación"],
        summary: "Registrar cliente",
        description:
          "Crea un usuario con rol client y establece una cookie HttpOnly. Límite adicional de 5 solicitudes por hora por IP.",
        requestBody: { required: true, ...json("RegisterRequest") },
        responses: {
          "201": {
            description: "Cliente creado e inició sesión",
            ...json("Session"),
          },
          "400": response("BadRequest"),
          "409": response("Conflict"),
          "413": response("TooLarge"),
          "429": response("RateLimited"),
          "500": response("ServerError"),
        },
      },
    },
    "/api/auth/session": {
      get: {
        tags: ["Autenticación"],
        summary: "Consultar sesión actual",
        security: sessionAuth,
        responses: {
          "200": { description: "Usuario autenticado", ...json("Session") },
          ...authErrors,
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Autenticación"],
        summary: "Cerrar sesión",
        responses: { "204": { description: "Sesión cerrada" } },
      },
    },
    "/api/products": {
      get: {
        tags: ["Productos"],
        summary: "Listar productos",
        description:
          "Requiere rol admin o collaborator. Orden por created_at e id. Reutiliza nextCursor con el mismo filtro quantity.",
        security: sessionAuth,
        parameters: [
          {
            name: "quantity",
            in: "query",
            schema: { type: "integer", minimum: 0, maximum: 2147483647 },
            description: "Filtra por cantidad exacta",
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
          },
          {
            name: "cursor",
            in: "query",
            schema: { type: "string", minLength: 1 },
            description: "nextCursor de la página anterior",
          },
        ],
        responses: {
          "200": { description: "Página de productos", ...json("ProductPage") },
          "400": response("BadRequest"),
          ...authErrors,
        },
      },
      post: {
        tags: ["Productos"],
        summary: "Crear producto",
        description: "Requiere rol admin o collaborator.",
        security: sessionAuth,
        parameters: [idempotencyKey],
        requestBody: { required: true, ...json("ProductInput") },
        responses: {
          "201": { description: "Producto creado", ...json("Product") },
          ...writeErrors,
        },
      },
    },
    "/api/products/{id}": {
      get: {
        tags: ["Productos"],
        summary: "Obtener producto",
        description: "Requiere rol admin o collaborator.",
        security: sessionAuth,
        parameters: [id],
        responses: {
          "200": { description: "Producto", ...json("Product") },
          "400": response("BadRequest"),
          "404": response("NotFound"),
          ...authErrors,
        },
      },
      patch: {
        tags: ["Productos"],
        summary: "Actualizar producto",
        description:
          "Requiere rol admin o collaborator. Envía al menos un campo.",
        security: sessionAuth,
        parameters: [id, idempotencyKey],
        requestBody: { required: true, ...json("ProductUpdate") },
        responses: {
          "200": { description: "Producto actualizado", ...json("Product") },
          "404": response("NotFound"),
          ...writeErrors,
        },
      },
      delete: {
        tags: ["Productos"],
        summary: "Eliminar producto",
        description: "Requiere rol admin.",
        security: sessionAuth,
        parameters: [id, idempotencyKey],
        responses: {
          "204": { description: "Producto eliminado; sin cuerpo" },
          "404": response("NotFound"),
          ...writeErrors,
        },
      },
    },
    "/api/users": {
      get: {
        tags: ["Usuarios"],
        summary: "Listar usuarios",
        description: "Requiere rol admin. Orden por created_at e id.",
        security: sessionAuth,
        responses: {
          "200": {
            description: "Usuarios públicos",
            content: {
              "application/json": {
                schema: { type: "array", items: schema("PublicUser") },
              },
            },
          },
          ...authErrors,
        },
      },
      post: {
        tags: ["Usuarios"],
        summary: "Crear usuario",
        description: "Requiere rol admin.",
        security: sessionAuth,
        parameters: [idempotencyKey],
        requestBody: { required: true, ...json("CreateUserRequest") },
        responses: {
          "201": { description: "Usuario creado", ...json("PublicUser") },
          ...writeErrors,
        },
      },
    },
    "/api/users/{id}/role": {
      patch: {
        tags: ["Usuarios"],
        summary: "Cambiar rol de usuario",
        description:
          "Requiere rol admin. No permite degradar al último administrador.",
        security: sessionAuth,
        parameters: [id, idempotencyKey],
        requestBody: { required: true, ...json("RoleUpdateRequest") },
        responses: {
          "200": { description: "Usuario actualizado", ...json("PublicUser") },
          "404": response("NotFound"),
          ...writeErrors,
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      sessionCookie: { type: "apiKey", in: "cookie", name: SESSION_COOKIE },
    },
    responses: {
      BadRequest: {
        description: "Entrada, parámetro, cursor o JSON inválido",
        ...json("ApiError"),
      },
      Unauthorized: {
        description: "Credenciales o token ausente, inválido o expirado",
        ...json("ApiError"),
      },
      Forbidden: { description: "Rol sin permiso", ...json("ApiError") },
      NotFound: { description: "Recurso inexistente", ...json("ApiError") },
      Conflict: {
        description:
          "Email duplicado, último administrador o clave de idempotencia reutilizada con otra petición",
        ...json("ApiError"),
      },
      TooLarge: { description: "Cuerpo demasiado grande", ...json("ApiError") },
      RateLimited: {
        description: "Límite de solicitudes superado",
        headers: {
          "Retry-After": {
            description: "Segundos hasta poder reintentar",
            schema: { type: "integer" },
          },
        },
        ...json("ApiError"),
      },
      ServerError: { description: "Error interno", ...json("ApiError") },
    },
    schemas: {
      ApiError: {
        type: "object",
        required: ["error", "requestId"],
        properties: {
          error: { type: "string" },
          requestId: { type: "string", format: "uuid" },
        },
      },
      HealthOk: {
        type: "object",
        required: ["status"],
        properties: { status: { type: "string", enum: ["ok"] } },
      },
      HealthUnavailable: {
        type: "object",
        required: ["status", "requestId"],
        properties: {
          status: { type: "string", enum: ["unavailable"] },
          requestId: { type: "string", format: "uuid" },
        },
      },
      Role: { type: "string", enum: ["admin", "collaborator", "client"] },
      Email: {
        type: "string",
        format: "email",
        maxLength: 250,
        description: "Se recorta y normaliza a minúsculas",
      },
      LoginRequest: {
        type: "object",
        additionalProperties: false,
        required: ["email", "password"],
        properties: {
          email: schema("Email"),
          password: {
            type: "string",
            minLength: 1,
            maxLength: 256,
            format: "password",
          },
        },
      },
      RegisterRequest: {
        type: "object",
        additionalProperties: false,
        required: ["email", "password"],
        properties: {
          email: schema("Email"),
          password: {
            type: "string",
            minLength: 12,
            maxLength: 256,
            format: "password",
            description: "Debe incluir minúscula, mayúscula, número y símbolo",
          },
        },
      },
      Session: {
        type: "object",
        required: ["email", "role"],
        properties: { email: schema("Email"), role: schema("Role") },
      },
      ProductInput: {
        type: "object",
        additionalProperties: false,
        required: ["name", "description", "price", "quantity", "sku"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 250 },
          description: { type: "string" },
          price: { type: "number", minimum: 0 },
          quantity: { type: "integer", minimum: 0, maximum: 2147483647 },
          sku: { type: "integer", minimum: -2147483648, maximum: 2147483647 },
          image: {
            type: "string",
            nullable: true,
            format: "byte",
            description:
              "Base64 de PNG, JPEG, GIF, WebP o AVIF; máximo 300 MB decodificados",
          },
        },
      },
      ProductUpdate: {
        type: "object",
        additionalProperties: false,
        minProperties: 1,
        properties: {
          name: { type: "string", minLength: 1, maxLength: 250 },
          description: { type: "string" },
          price: { type: "number", minimum: 0 },
          quantity: { type: "integer", minimum: 0, maximum: 2147483647 },
          sku: { type: "integer", minimum: -2147483648, maximum: 2147483647 },
          image: {
            type: "string",
            nullable: true,
            format: "byte",
            description:
              "Base64 de PNG, JPEG, GIF, WebP o AVIF; máximo 300 MB decodificados",
          },
        },
      },
      Product: {
        type: "object",
        required: [
          "id",
          "name",
          "description",
          "price",
          "quantity",
          "sku",
          "image",
          "created_at",
          "updated_at",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          description: { type: "string" },
          price: { type: "number" },
          quantity: { type: "integer" },
          sku: { type: "integer" },
          image: { type: "string", nullable: true, format: "byte" },
          created_at: { type: "string", format: "date-time" },
          updated_at: { type: "string", format: "date-time" },
        },
      },
      ProductPage: {
        type: "object",
        required: ["items", "nextCursor"],
        properties: {
          items: { type: "array", items: schema("Product") },
          nextCursor: {
            type: "string",
            nullable: true,
            description: "null en la última página",
          },
        },
      },
      CreateUserRequest: {
        type: "object",
        additionalProperties: false,
        required: ["name", "email", "password", "role"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 250 },
          email: schema("Email"),
          password: {
            type: "string",
            minLength: 12,
            maxLength: 256,
            format: "password",
            description: "Debe incluir minúscula, mayúscula, número y símbolo",
          },
          role: schema("Role"),
        },
      },
      RoleUpdateRequest: {
        type: "object",
        additionalProperties: false,
        required: ["role"],
        properties: { role: schema("Role") },
      },
      PublicUser: {
        type: "object",
        required: ["id", "name", "email", "role", "created_at", "updated_at"],
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: schema("Email"),
          role: schema("Role"),
          created_at: { type: "string", format: "date-time" },
          updated_at: { type: "string", format: "date-time" },
        },
      },
    },
  },
};
