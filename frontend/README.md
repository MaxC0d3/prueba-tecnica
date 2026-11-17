# Administración de Cemaco

Frontend de inventario y usuarios. Requiere Node.js y pnpm.

```sh
pnpm install
pnpm build
pnpm preview --host 127.0.0.1
```

Abre la URL que muestra Vite (normalmente <http://127.0.0.1:4173/>). Vite Preview sirve el build con gzip; `python -m http.server` no comprime los archivos.

Para iniciar sesión o consultar datos, arranca la API de `../backend` en el puerto 3000 siguiendo su README. Vite envía las solicitudes `/api` a esa API tanto en desarrollo como en Preview.
