# Spec Delta

## Purpose

Proporciona una interfaz React autenticada para gestionar el inventario y las cuentas de usuario según los roles de administrador y colaborador.

## ADDED Requirements

### Requirement: Inicio de sesión y sesión protegida
La aplicación SHALL autenticar mediante email y contraseña, limitar las vistas protegidas a sesiones válidas y conservar el JWT en una cookie con la bandera `Secure`.

#### Scenario: Inicio de sesión válido
- **WHEN** una persona envía credenciales válidas
- **THEN** la aplicación guarda el JWT recibido en una cookie `Secure` y muestra los productos si el rol es `admin` o `collaborator`
- **AND** usa el rol devuelto por la API para mostrar solo las acciones permitidas

#### Scenario: Inicio de sesión inválido
- **WHEN** el backend rechaza las credenciales
- **THEN** la aplicación muestra un error comprensible y no crea una sesión

#### Scenario: Sesión ausente o vencida
- **WHEN** una persona intenta abrir una vista protegida sin un JWT válido
- **THEN** la aplicación la dirige al inicio de sesión y no muestra datos protegidos

### Requirement: Autorización de vistas y llamadas
La aplicación SHALL adjuntar `Authorization: Bearer <JWT>` a cada solicitud protegida y mostrar acciones de acuerdo con el rol confirmado por la API.

#### Scenario: Colaborador gestiona productos
- **WHEN** una persona colaboradora consulta productos
- **THEN** puede ver las acciones de crear y actualizar, y no ve la acción de eliminar ni la administración de usuarios

#### Scenario: Administrador gestiona el sistema
- **WHEN** una persona administradora consulta la aplicación
- **THEN** puede ver crear, actualizar y eliminar productos y acceder a la administración de usuarios

#### Scenario: Solicitud rechazada por autenticación
- **WHEN** una solicitud protegida responde con estado no autorizado
- **THEN** la aplicación descarta la sesión y solicita iniciar sesión nuevamente

### Requirement: Listado paginado y filtrado de productos
La vista SHALL listar productos mediante `GET /api/products`, usando cursor para avanzar páginas y el parámetro `quantity` para filtrar, con el mismo filtro al reutilizar el cursor.

#### Scenario: Listado inicial
- **WHEN** una persona autenticada abre productos
- **THEN** la aplicación solicita productos con un límite de página válido y muestra los elementos recibidos

#### Scenario: Avanzar de página
- **WHEN** la respuesta incluye `nextCursor` y la persona solicita más resultados
- **THEN** la aplicación consulta con ese cursor y conserva el filtro `quantity` vigente

#### Scenario: Filtrar por cantidad
- **WHEN** la persona aplica un filtro de cantidad
- **THEN** la aplicación envía `quantity` en la query y reinicia la paginación desde el primer cursor

### Requirement: Crear y actualizar productos
La aplicación SHALL permitir a administradores y colaboradores crear y actualizar productos con nombre, descripción, precio, cantidad, SKU e imagen opcional codificada en base64.

#### Scenario: Crear producto
- **WHEN** un usuario autorizado envía un producto válido
- **THEN** la aplicación envía los campos al endpoint de creación y refleja el producto creado

#### Scenario: Actualizar producto
- **WHEN** un usuario autorizado guarda cambios válidos de un producto
- **THEN** la aplicación envía la actualización autenticada y refleja la respuesta del backend

#### Scenario: Entrada inválida
- **WHEN** los campos obligatorios o numéricos no cumplen las reglas de validación
- **THEN** la aplicación identifica los campos inválidos y no envía la solicitud

### Requirement: Eliminar productos
La aplicación SHALL permitir que solo administradores soliciten la eliminación de productos y deberá solicitar confirmación antes de hacerlo.

#### Scenario: Administrador confirma eliminación
- **WHEN** un administrador confirma eliminar un producto
- **THEN** la aplicación envía la solicitud autenticada y retira el producto del listado tras una respuesta exitosa

#### Scenario: Colaborador intenta eliminar
- **WHEN** una persona colaboradora usa la aplicación
- **THEN** no se le ofrece la acción para eliminar productos

### Requirement: Administración de roles
La aplicación SHALL permitir solo a administradores consultar usuarios y cambiar su rol entre `admin` y `collaborator`.

#### Scenario: Consultar usuarios
- **WHEN** un administrador abre la administración de usuarios
- **THEN** la aplicación solicita al backend el listado autenticado de usuarios y muestra sus roles actuales

#### Scenario: Cambiar un rol
- **WHEN** un administrador asigna `admin` o `collaborator` a un usuario
- **THEN** la aplicación envía la actualización autenticada y refleja el rol devuelto

#### Scenario: Colaborador intenta acceder a usuarios
- **WHEN** una persona colaboradora intenta abrir la administración de usuarios
- **THEN** la aplicación deniega la vista y no solicita información de usuarios

### Requirement: Manejo seguro de entradas y errores
La aplicación SHALL validar y codificar datos de usuario para mostrarlos como texto, y deberá presentar errores del backend sin exponer detalles internos.

#### Scenario: Texto con etiquetas
- **WHEN** un producto contiene caracteres que podrían interpretarse como HTML
- **THEN** la aplicación los muestra como texto y no ejecuta el contenido

#### Scenario: Error de API
- **WHEN** una operación devuelve un error de validación o del servidor
- **THEN** la aplicación conserva los datos ingresados y muestra un mensaje sin filtrar stack traces ni consultas SQL
