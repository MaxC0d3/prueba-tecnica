# Arquitectura

Vista de alto nivel organizada con los puntos relevantes de arc42 y diagramas C4. Las decisiones aquí reflejan implementación observable, no una propuesta de infraestructura.

## 1. Introducción y objetivos

Aplicación web para consultar y mantener productos, registrar clientes y administrar usuarios internos y roles. Se divide en una SPA React y una API REST TypeScript/Express con PostgreSQL.

## 2. Restricciones y contexto

- El frontend llama `/api`; Vite reenvía esa ruta a la API durante desarrollo y preview.
- El backend requiere PostgreSQL para iniciar y para la comprobación de readiness.
- La autenticación de navegador usa cookie `cemaco_session`; la API también acepta JWT Bearer.
- Las reglas de autorización se aplican en la API, además de la presentación condicional en el frontend.
- Node.js requerido por backend: `>=22.16.0 <23`; PostgreSQL local usa imagen 16-alpine.

## 3. Contexto del sistema (C4 nivel 1)

```mermaid
flowchart LR
  person["Usuario\nAdmin / colaborador / cliente"]
  browser["Navegador\nSPA de administración"]
  api["API Cemaco\nREST / JSON"]
  db[("PostgreSQL\nusuarios, productos, recibos")]
  nr["New Relic\nOpcional"]
  person -->|interactúa| browser
  browser -->|HTTP /api, cookie o Bearer| api
  api -->|SQL| db
  api -. "telemetría si está configurada" .-> nr
```

## 4. Contenedores (C4 nivel 2)

```mermaid
flowchart LR
  subgraph browser[Dispositivo del usuario]
    spa["Frontend SPA\nReact 19 + TypeScript\nVite build estático"]
  end
  subgraph local[Servicios de aplicación]
    vite["Vite dev/preview\nproxy /api"]
    express["Backend API\nNode.js + Express 5\nPuerto predeterminado 3000"]
    pg[("PostgreSQL 16\nCompose local, volumen persistente")]
  end
  spa -->|HTML, CSS, JS| vite
  spa -->|JSON por /api| express
  vite -. "proxy /api en dev y preview" .-> express
  express -->|pg pool / SQL| pg
```

En local, Vite sirve los archivos y proxya `/api` hacia el backend. PostgreSQL se define en `backend/docker-compose.yml`; el frontend y la API no tienen contenedores Docker declarados en este repositorio. La topología de producción queda fuera del alcance del código disponible.

## 5. Estructura y estrategia

```mermaid
flowchart TB
  subgraph FE[Frontend]
    pages[Pages] --> hooks[Feature hooks]
    pages --> ui[Componentes y template]
    hooks --> client[Cliente API / retry]
    session[useSession] --> client
  end
  subgraph BE[Backend]
    routes[Rutas y middleware] --> handlers[Handlers]
    handlers --> services[Servicios]
    services --> repositories[Repositorios SQL]
    shared[Validación, errores, tipos] -.-> routes
    shared -.-> handlers
    shared -.-> services
  end
  client --> routes
  repositories --> db[(PostgreSQL)]
```

Los módulos backend mantienen rutas, handlers, servicios y repositorios por responsabilidad; las piezas compartidas concentran validación, errores y contratos internos. En frontend, pages componen componentes reutilizables y hooks de features; `api/client.ts` centraliza las solicitudes JSON ordinarias.

## 6. Vista de ejecución

El backend valida configuración y conectividad de PostgreSQL antes de abrir el puerto. `GET /livez` indica que el proceso HTTP responde; `/readyz` verifica PostgreSQL y `/healthz` conserva el mismo comportamiento de readiness. Los errores HTTP reciben `requestId`; la observabilidad estructurada va a stdout y New Relic es opcional.

```mermaid
sequenceDiagram
  participant P as Proceso API
  participant C as Configuración
  participant DB as PostgreSQL
  participant H as HTTP
  P->>C: validar variables de entorno
  P->>DB: SELECT 1 (comprobación crítica)
  alt configuración y DB disponibles
    P->>H: escuchar en PORT
    H-->>P: evento listening
  else falla la inicialización
    P-->>P: rechazar arranque
  end
```

## 7. Conceptos transversales

- **Identidad y permisos:** JWT firmado; al autenticar, la API vuelve a consultar el usuario y rol persistidos. `admin`, `collaborator` y `client` tienen vistas/permisos distintos.
- **Validación:** esquemas Zod protegen entradas HTTP y configuración.
- **Reintentos de escritura:** las escrituras protegidas de productos requieren `Idempotency-Key`; la API persiste el recibo junto con la operación en una transacción.
- **Observabilidad y errores:** middleware asigna request ID, registra solicitudes y normaliza errores.
- **Datos:** ver [modelo de datos](../data/README.md); las migraciones son la fuente del esquema.

## 8. Decisiones y límites conocidos

- Cookie HttpOnly `SameSite=Strict` para navegador y opción Bearer para clientes API.
- Controles de rate limit residen en memoria del proceso; no son compartidos entre varias instancias.
- No se documenta aquí escalado, proxy de producción, CDN ni despliegue automatizado, porque no están definidos por los artefactos revisados.

## 9. Riesgos y temas abiertos

- Si se ejecuta más de una instancia, rate limits locales y su coordinación deben reevaluarse.
- El backend se detiene si PostgreSQL no está disponible al arrancar; readiness permite detectar indisponibilidad posterior.
- La política y plataforma de despliegue productivo no aparecen en el repositorio.

## Referencias

- [Backend](../backend/README.md)
- [Frontend](../frontend/README.md)
- [Flujos](../flows/README.md)
- [Datos](../data/README.md)
