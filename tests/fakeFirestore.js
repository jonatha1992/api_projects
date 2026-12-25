function toMillis(value) {
  if (value && typeof value.toMillis === 'function') {
    return value.toMillis();
  }
  if (value && typeof value._seconds === 'number') {
    return value._seconds * 1000;
  }
  if (value && typeof value.seconds === 'number') {
    return value.seconds * 1000;
  }
  return 0;
}

function createFakeDb(docs) {
  const records = new Map(docs.map(doc => [doc.id, doc]));
  const stats = { reads: 0, fullReads: 0, queries: [] };

  function collection(name) {
    if (name !== 'projects') {
      throw new Error(`Colección inesperada: ${name}`);
    }

    let orderField = null;
    let orderDirection = 'asc';
    let maxDocs = null;

    const query = {
      orderBy(field, direction) {
        orderField = field;
        orderDirection = direction;
        stats.queries.push({ field, direction });
        return query;
      },
      limit(count) {
        maxDocs = count;
        return query;
      },
      async get() {
        let result;

        if (!orderField) {
          stats.fullReads += 1;
          result = [...records.values()];
        } else {
          // Firestore omite documentos sin el campo ordenado.
          result = [...records.values()]
            .filter(doc => {
              const data = doc.data() || {};
              return data[orderField] !== undefined && data[orderField] !== null;
            })
            .sort((a, b) => {
              const diff = toMillis(a.data()[orderField]) - toMillis(b.data()[orderField]);
              return orderDirection === 'desc' ? -diff : diff;
            });
        }

        if (typeof maxDocs === 'number') {
          result = result.slice(0, maxDocs);
        }

        stats.reads += result.length;
        return { docs: result, empty: result.length === 0 };
      }
    };

    return query;
  }

  return { db: { collection }, stats };
}

function makeDoc(id, data) {
  return { id, data: () => data };
}

module.exports = { createFakeDb, makeDoc };
