# BLUEPRINT — api_projects

> **Dada de baja (01/01/2027, #41845):** el hosting redirige (302) la portada y `/api/**` a tecnofusion.dev.
> No se borró nada. Para volver atrás, quitar `redirects` de `firebase.json` y reactivar la app en Control Apps.
> El proyecto de Firebase `tecnofuision-it` sigue en uso por otras apps: no eliminarlo.

## Qué es
Cloud Function de Firebase (Node 20, `firebase-admin` ^12, `firebase-functions` ^5) que expone
`GET /api/projects` (`exports.getProjects`) con los proyectos de la colección `projects` de Firestore.
Hosting reescribe `/api/projects` a la función `getProjects`.

## Contrato del endpoint
- Orden: `updatedAt` descendente; si el documento no tiene `updatedAt`, usa `createdAt` descendente.
- `limit`: default 50, máximo 200 (`parseLimit`).
- `includeReadme`: default `true`; con `false` omite `readme`, `readmeContent`, `readmeMarkdown`, `readmeText`.
- Respuesta: `{ success, count, limit, includeReadme, projects }` (colección vacía agrega `message`).
- `Cache-Control: public, max-age=300, s-maxage=600` en respuestas con proyectos.
- Consulta acotada: dos `orderBy` de un campo con `limit` y, solo si no se llenan los cupos,
  lectura completa de la colección para incluir documentos sin timestamps.

## Estructura
- `index.js`: cableado de la Cloud Function (CORS, request/response, manejo de error del límite HTTP).
- `lib/projectsMapper.js`: parseo de query params y mapeo de documento a proyecto (contrato de salida).
- `lib/projectsQuery.js`: consulta Firestore, unión por id, orden y corte; recibe `db` por parámetro.
- `tests/`: tests unitarios con `node:test`; usan una db falsa, no requieren `node_modules`.
- `public/`: hosting y `version.json` (generado por `npm run build`).
- `docs/DECISIONS.md`: registro de decisiones.

## Cómo se corre
- Tests: `npm test` (`node --test tests/*.test.js`). No instala dependencias ni importa `firebase-admin`.
- Versión: `npm run test:version` valida el contrato de `public/version.json`. Si el SHA no coincide
  con `HEAD`, primero `npm run build`.
- Emulador local: `npm install` y luego `npm run serve` (`firebase emulators:start --only functions`).
- Deploy: solo se solicita/aplica vía Control Apps (desplegador). No correr `firebase deploy` a mano.
  Ramas `dev` -> `test` -> `main`; nunca pushear a `main` sin aprobación.
