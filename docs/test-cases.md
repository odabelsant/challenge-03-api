# Casos de Prueba — Library API (`challenge-03-api`)

## Matriz de Casos de Prueba

| ID | Método | Endpoint | Escenario | Tipo | Esperado | Resultado Real |
| --- | --- | --- | --- | --- | --- | --- |
| API-001 | POST | Addbook | Crear libro válido | Positivo | 200 | **Fallido (SLA)** — HTTP 200 OK y contrato válido, pero latencia de 2018.01 ms > 500 ms (cold-start TLS/red) |
| API-002 | POST | Addbook | Aisle alfabético | Negativo | 500 | **Exitoso** — HTTP 500 con cuerpo vacío (`""`) |
| API-003 | GET | GetBook | Consultar existente | Positivo | 200 | **Exitoso** — HTTP 200 OK, array JSON válido, 305.59 ms < 500 ms |
| API-004 | GET | GetBook | Consultar inexistente | Negativo | 404 | **Exitoso** — HTTP 404 con cuerpo JSON de error manejado de forma segura |
| API-005 | POST | DeleteBook | Eliminar existente | Positivo | 200 | **Exitoso** — HTTP 200 OK (`{"msg":"book is successfully deleted"}`) y verificación posterior 404 |
| API-006 | POST | DeleteBook | Eliminar inexistente | Negativo | 404 | **Exitoso** — HTTP 404 (`{"msg":"Delete Book operation failed..."}`) |
| API-007 | CRUD | Integración | Crear, consultar y eliminar dos libros | Integración | Flujo completo | **Exitoso** — 18 pasos completados end-to-end en 4353 ms |

---

## Detalle Individual de Casos

### API-001 — Crear libro válido

- **Objetivo:** Verificar que `POST /Addbook.php` crea un libro válido, devuelve `200 OK`, cumple el contrato JSON (`Msg`, `ID = isbn + aisle`) y responde en menos de `500 ms`.
- **Precondiciones:** Servicio disponible en `API_BASE_URL`.
- **Datos de prueba:** Generados dinámicamente con `TestDataFactory.createValidBook('api-001')` (`isbn` numérico, `aisle` que cumple `^[0-9]+$`).
- **Endpoint:** `POST /Library/Addbook.php`
- **Pasos:**
  1. Generar payload único y calcular `expectedId = isbn + aisle`.
  2. Enviar `POST /Addbook.php`.
  3. Validar status, `Content-Type`, JSON Schema, tipos, `ID === expectedId` y `durationMs < 500`.
  4. En `finally`, eliminar el libro creado mediante `POST /DeleteBook.php`.
- **Resultado esperado:** HTTP `200`, `Msg` y `ID` string, `ID === isbn + aisle`, tiempo `< 500 ms`.
- **Assertions implementadas:** `assertStatusCode(200)`, `assertContentType('application/json')`, `assertJsonBody`, `assertRequiredFields(['Msg', 'ID'])`, `assertSchema(addBookSuccessSchema)`, `expect(body.ID).toBe(book.expectedId)`, `assertResponseTime(500)`.
- **Evidencia:** Adjunto `API-001-addbook-response` en `reports/results.json` y `reports/html`.
- **Resultado real:** **FALLIDO en SLA de tiempo** — Status `200`, `ID: "978921929290068"`, `Msg: "successfully added"`, pero `durationMs: 2018.01 ms` (excede `500 ms` por handshake TLS inicial y latencia externa). No se relajó la assertion para no ocultar una falla real.

---

### API-002 — Crear libro con aisle alfabético

- **Objetivo:** Verificar que `POST /Addbook.php` rechaza un `aisle` con caracteres alfabéticos devolviendo `500` con cuerpo vacío según el contrato.
- **Precondiciones:** Servicio disponible.
- **Datos de prueba:** `TestDataFactory.createBookWithAlphabeticAisle('api-002')` (`aisle` con prefijo `ABC`).
- **Endpoint:** `POST /Library/Addbook.php`
- **Pasos:**
  1. Generar payload con `aisle` alfabético.
  2. Enviar `POST /Addbook.php`.
  3. Validar status `500` y cuerpo vacío.
  4. En `finally`, limpiar si el servidor inesperadamente devolviera `200`.
- **Resultado esperado:** HTTP `500` y cuerpo vacío (`""`).
- **Assertions implementadas:** `assertStatusCode(500)`, `assertEmptyBody`.
- **Evidencia:** Adjunto `API-002-addbook-invalid-aisle`.
- **Resultado real:** **EXITOSO** — Status `500`, `body: ""`, `durationMs: 2048.14 ms`.

---

### API-003 — Consultar libro existente

- **Objetivo:** Verificar que `GET /GetBook.php?ID={id}` retorna `200 OK`, un array JSON con las claves y tipos esperados, coincidencia exacta con el libro creado y tiempo `< 500 ms`.
- **Precondiciones:** Libro creado dinámicamente en el setup del test.
- **Datos de prueba:** `TestDataFactory.createValidBook('api-003')`.
- **Endpoint:** `GET /Library/GetBook.php?ID={id}`
- **Pasos:**
  1. Crear libro con `addBook`.
  2. Consultar libro con `getBook(createdId)`.
  3. Validar status `200`, array JSON, schema, claves, tipos, valores y tiempo `< 500 ms`.
  4. En `finally`, eliminar el libro creado.
- **Resultado esperado:** HTTP `200`, array con `book_name`, `isbn`, `aisle`, `author` y latencia `< 500 ms`.
- **Assertions implementadas:** `assertStatusCode(200)`, `assertContentType`, `assertJsonBody`, `Array.isArray`, `assertSchema(getBookSuccessSchema)`, `assertRequiredFields`, `assertBookMatches`, `assertResponseTime(500)`.
- **Evidencia:** Adjuntos `API-003-setup-addbook` y `API-003-getbook-response`.
- **Resultado real:** **EXITOSO** — Status `200`, `durationMs: 305.59 ms` (`< 500 ms`), datos coincidentes.

---

### API-004 — Consultar libro inexistente

- **Objetivo:** Verificar que `GET /GetBook.php?ID={id}` retorna `404` para un ID inexistente y que el cliente maneja de forma segura respuestas sin cuerpo JSON o con error.
- **Precondiciones:** ID único no existente generado por `TestDataFactory.createNonExistentBookId()`.
- **Datos de prueba:** ID dinámico `999999...`.
- **Endpoint:** `GET /Library/GetBook.php?ID={id}`
- **Pasos:**
  1. Generar ID inexistente.
  2. Enviar `GET /GetBook.php`.
  3. Validar status `404` y manejo seguro del cuerpo.
- **Resultado esperado:** HTTP `404`.
- **Assertions implementadas:** `assertStatusCode(404)`, `expect(result.rawBody).toBeDefined()`.
- **Evidencia:** Adjunto `API-004-getbook-not-found`.
- **Resultado real:** **EXITOSO** — Status `404`, cuerpo `{"msg":"The book by requested bookid / author name does not exists!"}`, `durationMs: 992.96 ms`.

---

### API-005 — Eliminar libro existente

- **Objetivo:** Verificar que `POST /DeleteBook.php` elimina un libro existente con `200 OK`, cumple el contrato y deja el recurso inaccesible (`404` al consultar).
- **Precondiciones:** Libro creado dinámicamente en el setup del test.
- **Datos de prueba:** `TestDataFactory.createValidBook('api-005')`.
- **Endpoint:** `POST /Library/DeleteBook.php`
- **Pasos:**
  1. Crear libro con `addBook`.
  2. Enviar `POST /DeleteBook.php` con `{ ID: createdId }`.
  3. Validar status `200` y schema `deleteBookSuccessSchema`.
  4. Confirmar con `GET /GetBook.php` que retorna `404`.
- **Resultado esperado:** HTTP `200` en `DeleteBook` y `404` en `GetBook` posterior.
- **Assertions implementadas:** `assertStatusCode(200)`, `assertContentType`, `assertJsonBody`, `assertSchema(deleteBookSuccessSchema)`, `assertStatusCode(404)` en verificación.
- **Evidencia:** Adjuntos `API-005-setup-addbook`, `API-005-deletebook-response`, `API-005-verify-deleted-getbook`.
- **Resultado real:** **EXITOSO** — `DeleteBook` `200 OK` (`{"msg":"book is successfully deleted"}`, `293.42 ms`), verificación `GetBook` `404` (`284.74 ms`).

---

### API-006 — Eliminar libro inexistente

- **Objetivo:** Verificar que `POST /DeleteBook.php` retorna `404` al intentar eliminar un ID inexistente.
- **Precondiciones:** ID único no existente.
- **Datos de prueba:** `TestDataFactory.createNonExistentBookId()`.
- **Endpoint:** `POST /Library/DeleteBook.php`
- **Pasos:**
  1. Generar ID inexistente.
  2. Enviar `POST /DeleteBook.php`.
  3. Validar status `404`.
- **Resultado esperado:** HTTP `404`.
- **Assertions implementadas:** `assertStatusCode(404)`, `expect(result.rawBody).toBeDefined()`.
- **Evidencia:** Adjunto `API-006-deletebook-not-found`.
- **Resultado real:** **EXITOSO** — Status `404`, `{"msg":"Delete Book operation failed, looks like the book doesnt exists"}`, `870.98 ms`.

---

### API-007 — Crear, consultar y eliminar dos libros (CRUD Integrado)

- **Objetivo:** Validar el flujo completo CRUD de dos libros independientes en secuencia de 18 pasos con trazabilidad por paso (`test.step`).
- **Precondiciones:** Servicio disponible.
- **Datos de prueba:** Dos libros únicos (`api-007-book1` y `api-007-book2`) generados con `TestDataFactory.createValidBook`.
- **Endpoints:** `POST /Addbook.php`, `GET /GetBook.php`, `POST /DeleteBook.php`.
- **Pasos:** Pasos 1–18 según especificación (generar, crear 1 y 2, consultar 1 y 2, eliminar 1 y 2, verificar `404` para 1 y 2). Limpieza garantizada en `finally` para cualquier ID pendiente.
- **Resultado esperado:** Flujo completo exitoso y ambos recursos eliminados (`404` final).
- **Assertions implementadas:** Validación de status, schemas, campos, correspondencia de datos y `404` post-eliminación en cada `test.step`.
- **Evidencia:** 8 adjuntos JSON en reporte HTML/JSON (`API-007-create-book1` hasta `API-007-verify-deleted-book2`).
- **Resultado real:** **EXITOSO** — Los 18 pasos completados sin errores en `4353 ms`.
