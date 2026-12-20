# Casos de Prueba — Library API (`challenge-03-api`)

## Matriz de Casos de Prueba

| ID | Objetivo | Método y Endpoint | Datos de Entrada | Resultado Esperado | Validaciones Realizadas | Resultado Real | Estado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | Crear libro válido, verificar persistencia por GET y cumplir SLA < 500 ms | `POST /Library/Addbook.php` + `GET /Library/GetBook.php` | `TestDataFactory.createValidBook('api-001')` (`aisle` numérico sin ceros a la izquierda) | `200 OK`, `Msg` y `ID = isbn + aisle`, libro persistido en `GET`, latencia `< 500 ms` | Status `200`, `Content-Type`, `addBookSuccessSchema` (`additionalProperties: false`), `ID === expectedId`, verificación `GET` (`200` + `assertBookMatches`), SLA `< 500 ms` | `POST` `200 OK` y `GET` `200 OK` (`288.55 ms`), pero `POST` tardó `905.54 ms` (> `500 ms` SLA por cold-start TLS/red) | **FAIL** |
| API-002 | Rechazar `aisle` alfabético y confirmar no creación | `POST /Library/Addbook.php` + `GET /Library/GetBook.php` | `TestDataFactory.createBookWithAlphabeticAisle('api-002')` (`aisle` `ABC...`) | `500` con cuerpo vacío (comportamiento observado de la API) y `404` en `GET` | Status `500`, `assertEmptyBody`, `result.body === null` (sin parseo JSON), verificación `GET` `404` | `POST` `500` con cuerpo vacío `""` (`881.78 ms`) y `GET` `404` (`860.15 ms`) | **PASS** |
| API-003 | Consultar libro existente y validar contrato, valores y SLA < 500 ms | `GET /Library/GetBook.php?ID={id}` | Libro único creado en setup (`api-003`) | `200 OK`, array JSON con libro exacto, latencia `< 500 ms` | Status `200`, `Content-Type`, `Array.isArray`, `getBookSuccessSchema` (`additionalProperties: false`), campos obligatorios, `assertBookMatches`, SLA `< 500 ms` | `GET` `200 OK` en `274.26 ms` (`< 500 ms`), datos exactos (duración total del test `1530 ms`) | **PASS** |
| API-004 | Consultar libro inexistente sin asumir formato único de error | `GET /Library/GetBook.php?ID={id}` | `TestDataFactory.createNonExistentBookId()` | `404` y manejo seguro de respuesta vacía o JSON de error | Status `404`, validación condicional con `errorResponseSchema` si hay cuerpo JSON | `GET` `404` (`1012.78 ms`) con `{"msg":"The book by requested bookid / author name does not exists!"}` | **PASS** |
| API-005 | Eliminar libro existente y comprobar inaccesibilidad posterior | `POST /Library/DeleteBook.php` + `GET /Library/GetBook.php` | Libro único creado en setup (`api-005`) | `200 OK` en `DeleteBook` y `404` en `GET` posterior | Status `200`, `Content-Type`, `deleteBookSuccessSchema` (`additionalProperties: false`), `GET` posterior `404` | `DeleteBook` `200 OK` (`283.69 ms`), `GET` posterior `404` (`281.48 ms`) | **PASS** |
| API-006 | Eliminar libro inexistente sin afectar otros recursos | `POST /Library/DeleteBook.php` + `GET /Library/GetBook.php` | Libro de control (`api-006-control`) + ID inexistente | `404` en `DeleteBook` y libro de control intacto (`200 OK`) | Status `404`, `errorResponseSchema`, verificación `GET` sobre libro de control (`200` + `assertBookMatches`) | `DeleteBook` `404` (`287.91 ms`), libro de control intacto (`200 OK`, `284.12 ms`) | **PASS** |
| API-007 | Flujo CRUD completo e independiente con dos libros | `POST Addbook` + `GET GetBook` + `POST DeleteBook` | Dos libros únicos (`api-007-book1`, `api-007-book2`) | 18 pasos exitosos; al borrar libro 1, libro 2 sigue existiendo; ambos retornan `404` al final | `test.step` por operación, schemas estrictos, `assertBookMatches`, verificación intermedia de libro 2 tras borrar libro 1, `404` final para ambos | Todos los 18 pasos exitosos en `3503 ms` | **PASS** |

---

## Auditoría de Rendimiento de API-001 (5 ejecuciones controladas + Sonda Keep-Alive)

1. **Repetición de `API-001` (`npx playwright test -g "API-001" --repeat-each=5`):**
   - Ejecución 1: `897.16 ms` (FAIL SLA)
   - Ejecución 2: `888.57 ms` (FAIL SLA)
   - Ejecución 3: `921.08 ms` (FAIL SLA)
   - Ejecución 4: `900.09 ms` (FAIL SLA)
   - Ejecución 5: `1045.28 ms` (FAIL SLA)
   - **Mínimo:** `888.57 ms` | **Máximo:** `1045.28 ms` | **Promedio:** `930.44 ms` | **SLA (`< 500 ms`):** `0/5` cumplidos.
2. **Sonda controlada en un mismo `APIRequestContext` (Cold-Start vs Keep-Alive):**
   - Petición #1 (cold-start: DNS + TCP + TLS + HTTP): `897.46 ms` (`896.99 ms` hasta headers).
   - Petición #2 (keep-alive): `381.12 ms`
   - Petición #3 (keep-alive): `291.22 ms`
   - Petición #4 (keep-alive): `300.14 ms`
   - Petición #5 (keep-alive): `342.55 ms`
   - **Conclusión:** El fixture `request` de Playwright crea un `APIRequestContext` nuevo por test, por lo que `API-001` siempre paga ~550–600 ms de inicialización DNS/TCP/TLS sobre los ~300 ms de respuesta del servidor. Se conserva el SLA de `500 ms` y el estado **FAIL** como hallazgo real.
