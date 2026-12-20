# Challenge 03 — Library API Automation (Playwright + TypeScript)

Suite profesional de pruebas funcionales, validación de contratos JSON y flujo CRUD integrado para el servicio REST `https://rahulshettyacademy.com/Library`.

## Arquitectura

```text
challenge-03-api/
├── clients/
│   └── LibraryApiClient.ts      # Cliente HTTP sobre APIRequestContext + medición de latencia
├── helpers/
│   ├── assertions.ts            # Assertions reutilizables (status, schema, tipos, SLA, evidencias)
│   ├── cleanup.ts               # Limpieza segura en finally sin enmascarar errores
│   └── test-data.factory.ts     # Generación dinámica de datos únicos y rastreables
├── schemas/
│   └── library.schemas.ts       # Contratos JSON Schema (Ajv)
├── tests/
│   ├── addbook.spec.ts          # API-001, API-002
│   ├── getbook.spec.ts          # API-003, API-004
│   ├── deletebook.spec.ts       # API-005, API-006
│   └── crud-integration.spec.ts # API-007 (flujo CRUD de 18 pasos)
├── docs/
│   ├── test-cases.md            # Matriz y detalle de casos + resultados reales
│   └── api-test-strategy.md     # Estrategia, discrepancias y manejo de SLA
├── reports/                     # Reportes HTML y JSON generados por Playwright
├── .env.example
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

## Requisitos e Instalación

```bash
npm install
cp .env.example .env
```

Variables de entorno (`.env`):

```env
API_BASE_URL=https://rahulshettyacademy.com/Library
API_MAX_RESPONSE_MS=500
```

## Comandos de Ejecución

```bash
# Compilación / verificación de tipos TypeScript
npm run typecheck

# Ejecutar toda la suite
npm test

# Ejecutar suites individuales
npm run test:addbook
npm run test:getbook
npm run test:deletebook
npm run test:crud

# Abrir reporte HTML
npm run report
```

## Limitaciones Conocidas

- El SLA de `API_MAX_RESPONSE_MS=500` puede fallar en la primera petición de cada worker debido a latencia externa y handshake TLS inicial (~2000 ms en `API-001`), mientras que las peticiones posteriores sobre conexiones reutilizadas responden en ~285–367 ms.
