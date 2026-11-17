# Spec Delta

## Purpose

Define el contrato observable para consultar y mantener el catálogo de productos, incluida su paginación y validación de datos.

## ADDED Requirements

### Requirement: Consulta paginada del catálogo
La API SHALL permitir consultar productos mediante cursores y filtrar por una cantidad exacta.

#### Scenario: Primera página
- **WHEN** un usuario autenticado solicita `GET /api/products` sin cursor
- **THEN** la API devuelve una página de productos y un cursor siguiente cuando existan más resultados

#### Scenario: Página siguiente
- **WHEN** el usuario autenticado solicita productos con un cursor válido devuelto previamente
- **THEN** la API devuelve la página siguiente sin repetir productos de la página anterior

#### Scenario: Filtrar por cantidad
- **WHEN** el usuario solicita `GET /api/products?quantity=12`
- **THEN** la respuesta contiene únicamente productos cuya cantidad sea 12

#### Scenario: Parámetro de consulta inválido
- **WHEN** el usuario envía una cantidad no entera, negativa o un cursor inválido
- **THEN** la API responde con un error de validación HTTP 400

### Requirement: Crear productos
La API SHALL permitir crear productos con nombre, descripción, precio, cantidad, SKU e imagen opcional codificada en base64.

#### Scenario: Creación válida
- **WHEN** un usuario autorizado envía un producto válido
- **THEN** la API persiste el producto con identificador UUID y marcas de creación y actualización, y responde HTTP 201 con el producto creado

#### Scenario: Datos de creación inválidos
- **WHEN** el usuario envía un nombre vacío o mayor de 250 caracteres, precio no numérico o negativo, cantidad negativa o no entera, SKU no entero, o imagen base64 inválida
- **THEN** la API responde HTTP 400 indicando los campos inválidos y no crea el producto

### Requirement: Actualizar productos
La API SHALL permitir actualizar parcialmente un producto existente sin modificar su identificador ni fecha de creación.

#### Scenario: Actualización válida
- **WHEN** un usuario autorizado envía cambios válidos para un producto existente
- **THEN** la API persiste solo los campos enviados, actualiza `updated_at` y responde HTTP 200 con el producto actualizado

#### Scenario: Producto inexistente
- **WHEN** el usuario consulta, actualiza o elimina un UUID que no corresponde a un producto
- **THEN** la API responde HTTP 404

#### Scenario: Datos de actualización inválidos
- **WHEN** el usuario envía en la actualización un campo con un valor fuera del contrato
- **THEN** la API responde HTTP 400 y conserva el producto sin cambios

### Requirement: Eliminar productos
La API SHALL permitir eliminar un producto existente a usuarios con permiso de eliminación.

#### Scenario: Eliminación válida
- **WHEN** un usuario con permiso elimina un producto existente
- **THEN** la API elimina el producto y responde HTTP 204 sin cuerpo
