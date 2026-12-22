const COLLECTION = 'projects';

function timestampToMillis(timestamp) {
  if (!timestamp) {
    return 0;
  }

  if (typeof timestamp.toMillis === 'function') {
    return timestamp.toMillis();
  }

  if (typeof timestamp._seconds === 'number') {
    const nanos = typeof timestamp._nanoseconds === 'number' ? timestamp._nanoseconds : 0;
    return (timestamp._seconds * 1000) + Math.floor(nanos / 1000000);
  }

  if (typeof timestamp.seconds === 'number') {
    const nanos = typeof timestamp.nanoseconds === 'number' ? timestamp.nanoseconds : 0;
    return (timestamp.seconds * 1000) + Math.floor(nanos / 1000000);
  }

  return 0;
}

function sortKey(doc) {
  const data = doc.data() || {};
  return timestampToMillis(data.updatedAt) || timestampToMillis(data.createdAt);
}

function compareIds(a, b) {
  if (a.id < b.id) {
    return -1;
  }
  return a.id > b.id ? 1 : 0;
}

async function queryTop(db, field, limit) {
  // Un orderBy de un solo campo excluye los documentos sin ese campo; por eso se consultan ambos.
  const snapshot = await db.collection(COLLECTION).orderBy(field, 'desc').limit(limit).get();
  return snapshot.docs;
}

/**
 * Devuelve como máximo `limit` documentos ordenados por updatedAt o createdAt
 * descendente. Si las consultas ordenadas no llenan el cupo (colección chica o
 * documentos sin timestamps), completa con la lectura de la colección para
 * conservar el orden histórico de los documentos sin fechas.
 */
async function listProjectDocs(db, limit) {
  const [byUpdatedAt, byCreatedAt] = await Promise.all([
    queryTop(db, 'updatedAt', limit),
    queryTop(db, 'createdAt', limit)
  ]);

  const docsById = new Map();
  for (const doc of [...byUpdatedAt, ...byCreatedAt]) {
    docsById.set(doc.id, doc);
  }

  if (docsById.size < limit) {
    const snapshot = await db.collection(COLLECTION).get();
    for (const doc of snapshot.docs) {
      docsById.set(doc.id, doc);
    }
  }

  return [...docsById.values()]
    .sort((a, b) => sortKey(b) - sortKey(a) || compareIds(a, b))
    .slice(0, limit);
}

module.exports = {
  listProjectDocs
};
