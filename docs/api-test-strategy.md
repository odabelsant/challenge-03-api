# Estrategia de Pruebas API — Library Service (`challenge-03-api`)

## 1. Arquitectura

- **Transporte ([LibraryApiClient.ts](file:///Users/onielsantos/Desktop/Hackaran%20Banreservas/challenge-03-api/clients/LibraryApiClient.ts)):** Encapsula `APIRequestContext`, normaliza `API_BASE_URL` eliminando barras finales, mide `durationMs` completo (incluyendo `await response.text()`) con `performance.now()`, parsea JSON solo si el cuerpo no está vacío y propaga errores de transporte. No contiene assertions.
- **Datos ([test-data.factory.ts](file:///Users/onielsantos/Desktop/Hackaran%20Banreservas/challenge-03-api/helpers/test-data.factory.ts)):** Genera tokens de 12 dígitos sin truncamiento (`timestamp(4) + pid(2) + seq(3) + random(3)`), aislando workers paralelos. En `createValidBook`, el primer dígito de `aisle` es siempre `1–9` porque el backend almacena `aisle` numéricamente y elimina ceros a la izquierda.
- **Contratos ([library.schemas.ts](file:///Users/onielsantos/Desktop/Hackaran%20Banreservas/challenge-03-api/schemas/library.schemas.ts)):** Esquemas Ajv estrictos (`additionalProperties: false`) para respuestas exitosas (`addBookSuccessSchema`, `getBookSuccessSchema`, `deleteBookSuccessSchema`) y esquema separado `errorResponseSchema` para errores `404`.
- **Assertions ([assertions.ts](file:///Users/onielsantos/Desktop/Hackaran%20Banreservas/challenge-03-api/helpers/assertions.ts)):** Validaciones reutilizables de status, `Content-Type`, JSON Schema, campos obligatorios, coincidencia de libro, SLA (`API_MAX_RESPONSE_MS`) y adjunto de evidencias JSON en los reportes.
- **Limpieza ([cleanup.ts](file:///Users/onielsantos/Desktop/Hackaran%20Banreservas/challenge-03-api/helpers/cleanup.ts)):** `safeCleanupBooks` ejecutado en `finally`, registrando y adjuntando fallos de limpieza al reporte sin enmascarar errores funcionales previos.

## 2. Manejo de Errores y Discrepancias Observadas

1. **Inconsistencia de capitalización:** `POST /Addbook.php` devuelve `"Msg"`, mientras `POST /DeleteBook.php` y `GET /GetBook.php` (`404`) devuelven `"msg"`.
2. **Comportamiento de `aisle` alfabético (`API-002`):** `POST /Addbook.php` devuelve HTTP `500` con cuerpo vacío (`""`) y no persiste ningún libro (`GET` posterior retorna `404`). Se documenta como comportamiento observado de la API.
3. **Almacenamiento numérico de `aisle`:** El servidor elimina ceros iniciales en `aisle` (por ejemplo `"001993"` → `"1993"`), validado y resuelto en `TestDataFactory`.

## 3. Paralelismo y Estabilidad

- `fullyParallel: true`, `workers: 4` en local, `retries: 0` para evitar duplicación de efectos secundarios en `POST`.
- Validado con `npm run test:repeat` (`--repeat-each=3`, 21 ejecuciones paralelas): `18/18` ejecuciones de `API-002..API-007` aprobadas sin flakiness ni colisiones.

## 4. Métricas de Rendimiento y Limitaciones del Servicio Externo

- La métrica `durationMs` mide únicamente la llamada HTTP (`request.*` + lectura del cuerpo), separada de la duración total del test (`testDuration` en Playwright, que incluye setup, verificaciones `GET` y `finally` cleanup).
- La primera petición HTTPS de cada `APIRequestContext` incluye DNS + TCP + TLS (~880–1050 ms), superando `API_MAX_RESPONSE_MS=500`. Las peticiones posteriores sobre conexión keep-alive responden entre `274 ms` y `402 ms`.

