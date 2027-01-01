# Decisiones — api_projects

Registro de decisiones del repo (se actualiza en cada `promote-to-test`).

Formato por entrada: `## YYYY-MM-DD — título` con Contexto, Decisión, Alternativas descartadas, Motivo, Impacto, Ticket/commit.

---

## 2026-12-21 — Paginado en servidor en getProjects

- **Contexto:** `getProjects` leía toda la colección `projects` con `.get()` y ordenaba en memoria en cada request (Control Apps #39007).
- **Decisión:** consultar dos veces del lado de Firestore con `orderBy('updatedAt', 'desc').limit(limit)` y `orderBy('createdAt', 'desc').limit(limit)`, unir por `doc.id`, ordenar por `updatedAt || createdAt` descendente (empate por id ascendente, como el orden por defecto de Firestore) y cortar a `limit`. Si los documentos únicos no llenan `limit`, leer la colección completa y unir para conservar los documentos sin timestamps al final. La lógica se separó en `lib/projectsMapper.js` y `lib/projectsQuery.js` con `db` inyectada; `index.js` queda solo como cableado.
- **Alternativas descartadas:** un solo `orderBy` (excluye documentos sin el campo o sin `updatedAt`); `orderBy('updatedAt')` + `startAfter` con paginación por cursor (cambia el contrato y requiere más estado); dejar el `get()` completo (sigue leyendo O(N) por request).
- **Motivo:** en el caso normal se leen como máximo 2×`limit` documentos por request (20 para `limit=10` con 100 documentos) sin cambiar respuesta, defaults ni caché. Los `orderBy` de un solo campo no requieren índice compuesto.
- **Impacto:** contrato de respuesta idéntico; mismo `DEFAULT_LIMIT`/`MAX_LIMIT`, `includeReadme`, `count` y `Cache-Control`. Tests nuevos con `node:test` y db falsa (`npm test`).
- **Ticket:** Control Apps #39007 (rama `dev`).
