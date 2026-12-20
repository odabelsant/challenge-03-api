# Challenge 03 — Library API Automation (Playwright + TypeScript)

Suite profesional de pruebas funcionales, validación de contratos JSON y flujo CRUD integrado para el servicio REST `https://rahulshettyacademy.com/Library`.

## Arquitectura

```text
challenge-03-api/
├── clients/
│   └── LibraryApiClient.ts      # Cliente HTTP sobre APIRequestContext + medición de latencia
├── helpers/
│   ├── assertions.ts            # Assertions reutilizables (status, schema, tipos, SLA, evidencias)
│   ├── cleanup.ts               # Limpieza segura en finally con adjunto de fallos al reporte
│   └── test-data.factory.ts     # Generación dinámica de datos únicos sin colisiones
├── schemas/
│   └── library.schemas.ts       # Contratos JSON Schema estrictos (éxito y error separados)
├── tests/
│   ├── addbook.spec.ts          # API-001, API-002
│   ├── getbook.spec.ts          # API-003, API-004
│   ├── deletebook.spec.ts       # API-005, API-006
│   └── crud-integration.spec.ts # API-007 (flujo CRUD de 18 pasos)
├── docs/
│   ├── test-cases.md            # Matriz completa, métricas y resultados reales
│   └── api-test-strategy.md     # Arquitectura, contratos, limpieza y análisis de rendimiento
├── reports/                     # Reportes HTML y JSON generados por Playwright
├── .env.example
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

## Instalación y Configuración

```bash
npm install
cp .env.example .env
```

Variables de entorno (`.env`):

```env
API_BASE_URL=https://rahulshettyacademy.com/Library
API_MAX_RESPONSE_MS=500
```

## Comandos Exactos de Ejecución

```bash
# 1. Verificación de tipos TypeScript
npm run typecheck

# 2. Ejecución individual por caso
npm run test:api-001
npm run test:api-002
npm run test:api-003
npm run test:api-004
npm run test:api-005
npm run test:api-006
npm run test:api-007

# 3. Ejecución por archivo
npm run test:addbook
npm run test:getbook
npm run test:deletebook
npm run test:crud

# 4. Suite completa (7 casos)
npm test

# 5. Repetición y paralelismo (21 ejecuciones con 4 workers)
npm run test:repeat
npm run test:parallel

# 6. Consultar reporte HTML
npm run report
```

## Limitaciones Conocidas

- `API-001` falla en el SLA `API_MAX_RESPONSE_MS=500` (~888–1045 ms) porque cada test inicia un `APIRequestContext` nuevo y la primera petición paga el handshake DNS/TCP/TLS contra el servidor externo. Las peticiones posteriores sobre conexión keep-alive responden en ~274–402 ms.
