# Estrategia de Pruebas API — Library Service (`challenge-03-api`)

## 1. Arquitectura y Separación de Responsabilidades

- **Capa de Transporte (`clients/LibraryApiClient.ts`):** Encapsula `APIRequestContext`, normaliza `API_BASE_URL`, mide latencia (`durationMs`) con `performance.now()`, parsea JSON de forma segura sin lanzar excepciones ante cuerpos vacíos o no-JSON, y propaga errores de red/transporte. No contiene assertions.
- **Capa de Datos (`helpers/test-data.factory.ts`):** Genera payloads únicos y rastreables por ejecución usando timestamp + secuencia + entropía criptográfica, evitando colisiones en ejecución paralela (`fullyParallel: true`).
- **Capa de Contratos (`schemas/library.schemas.ts`):** Define esquemas JSON Schema (Ajv) para validar estructura, claves obligatorias, tipos y patrón `^[0-9]+$` en `aisle`.
- **Capa de Validación (`helpers/assertions.ts`):** Funciones reutilizables para status code, `Content-Type`, JSON Schema, tipos, valores esperados, SLA de tiempo (`API_MAX_RESPONSE_MS`) y adjunto de evidencias al reporte.
- **Capa de Limpieza (`helpers/cleanup.ts`):** Helper `safeCleanupBooks` invocado en bloques `finally` que registra errores de limpieza de forma independiente sin enmascarar fallos del test principal.

## 2. Discrepancias y Observaciones del Servicio Real

1. **Inconsistencia de capitalización en claves JSON:**
   - `POST /Addbook.php` retorna `"Msg"` (PascalCase).
   - `POST /DeleteBook.php` y `GET /GetBook.php` (404) retornan `"msg"` (lowercase).
   - Documentado y validado mediante esquemas separados (`addBookSuccessSchema` vs `deleteBookSuccessSchema`).
2. **Respuesta `404` en `GET /GetBook.php` y `POST /DeleteBook.php`:**
   - El servicio real devuelve `404` con cuerpo JSON (`{"msg": "..."}`) y `Content-Type: application/json;charset=UTF-8`. El cliente soporta tanto cuerpos JSON como cuerpos vacíos o texto plano sin fallar en `JSON.parse`.
3. **SLA de tiempo (`API_MAX_RESPONSE_MS=500`):**
   - La primera petición HTTPS de cada worker incurre en resolución DNS + handshake TLS (~1000–2050 ms), haciendo que `API-001` exceda el límite de `500 ms` (`2018.01 ms`).
   - Las peticiones subsecuentes sobre la conexión reutilizada (keep-alive) oscilan entre `284 ms` y `367 ms` (`API-003`, `API-005`, `API-007`), cumpliendo el SLA.
   - Se mantiene `API_MAX_RESPONSE_MS=500` sin relajar la assertion, reportando el incumplimiento como hallazgo real de latencia externa / cold-start.

## 3. Gestión de Riesgos

- **Sin reintentos indiscriminados (`retries: 0`):** Evita duplicación de efectos secundarios en operaciones `POST`.
- **Independencia de escenarios:** Ningún test comparte IDs estáticos; cada caso crea y limpia sus propios recursos.
