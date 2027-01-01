const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hosting } = require('../firebase.json');

test('el sitio dado de baja redirige a tecnofusion.dev de forma reversible', () => {
  const bySource = new Map(hosting.redirects.map(rule => [rule.source, rule]));
  for (const source of ['/', '/index.html', '/api/**']) {
    assert.equal(bySource.get(source)?.destination, 'https://tecnofusion.dev/');
    assert.equal(bySource.get(source)?.type, 302);
  }
});

test('version.json queda fuera de la redirección para verificar el despliegue', () => {
  assert.ok(!hosting.redirects.some(rule => ['**', '/**', '/version.json'].includes(rule.source)));
});
