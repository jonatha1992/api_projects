const { test } = require('node:test');
const assert = require('node:assert/strict');
const { listProjectDocs } = require('../lib/projectsQuery');
const { createFakeDb, makeDoc } = require('./fakeFirestore');

const ts = seconds => ({ _seconds: seconds, _nanoseconds: 0 });

test('ordena descendente por updatedAt o createdAt y corta a limit', async () => {
  const { db, stats } = createFakeDb([
    makeDoc('p1', { updatedAt: ts(300) }),
    makeDoc('p2', { updatedAt: ts(250), createdAt: ts(999) }),
    makeDoc('p3', { createdAt: ts(400) }),
    makeDoc('p4', { createdAt: ts(100) })
  ]);

  const docs = await listProjectDocs(db, 3);

  assert.deepEqual(docs.map(doc => doc.id), ['p3', 'p1', 'p2']);
  assert.equal(stats.fullReads, 0);
});

test('empata timestamps iguales por id ascendente como el orden por defecto de Firestore', async () => {
  const { db } = createFakeDb([
    makeDoc('c', { updatedAt: ts(500) }),
    makeDoc('a', { updatedAt: ts(500) }),
    makeDoc('b', { createdAt: ts(500) })
  ]);

  const docs = await listProjectDocs(db, 3);

  assert.deepEqual(docs.map(doc => doc.id), ['a', 'b', 'c']);
});

test('documentos sin timestamps solo aparecen cuando faltan cupos y activan la lectura completa', async () => {
  const docs = [
    makeDoc('t1', { updatedAt: ts(100) }),
    makeDoc('t2', { updatedAt: ts(200) }),
    makeDoc('t3', { updatedAt: ts(300) }),
    makeDoc('t4', { updatedAt: ts(400) }),
    makeDoc('old-a', {}),
    makeDoc('old-b', {})
  ];

  const sinCupo = createFakeDb(docs);
  const top3 = await listProjectDocs(sinCupo.db, 3);
  assert.deepEqual(top3.map(doc => doc.id), ['t4', 't3', 't2']);
  assert.equal(sinCupo.stats.fullReads, 0);

  const conCupo = createFakeDb(docs);
  const top5 = await listProjectDocs(conCupo.db, 5);
  assert.deepEqual(top5.map(doc => doc.id), ['t4', 't3', 't2', 't1', 'old-a']);
  assert.equal(conCupo.stats.fullReads, 1);
});

test('con 100 documentos y limit 10 lee como máximo 20 documentos sin leer toda la colección', async () => {
  const docs = Array.from({ length: 100 }, (_, index) =>
    makeDoc(`p${String(index).padStart(3, '0')}`, {
      updatedAt: ts(1000 + index),
      createdAt: ts(index)
    })
  );
  const { db, stats } = createFakeDb(docs);

  const result = await listProjectDocs(db, 10);

  assert.equal(result.length, 10);
  assert.deepEqual(
    result.map(doc => doc.id),
    ['p099', 'p098', 'p097', 'p096', 'p095', 'p094', 'p093', 'p092', 'p091', 'p090']
  );
  assert.equal(stats.fullReads, 0);
  assert.ok(stats.reads <= 20, `lecturas=${stats.reads}`);
  assert.deepEqual(stats.queries, [
    { field: 'updatedAt', direction: 'desc' },
    { field: 'createdAt', direction: 'desc' }
  ]);
});

test('colección vacía devuelve lista vacía tras la consulta de respaldo', async () => {
  const { db, stats } = createFakeDb([]);

  const docs = await listProjectDocs(db, 50);

  assert.deepEqual(docs, []);
  assert.equal(stats.reads, 0);
  assert.equal(stats.fullReads, 1);
});

test('soporta timestamps con toMillis y con seconds/nanoseconds', async () => {
  const { db } = createFakeDb([
    makeDoc('a', { updatedAt: { toMillis: () => 5000 } }),
    makeDoc('b', { createdAt: { seconds: 3, nanoseconds: 0 } })
  ]);

  const docs = await listProjectDocs(db, 2);

  assert.deepEqual(docs.map(doc => doc.id), ['a', 'b']);
});
