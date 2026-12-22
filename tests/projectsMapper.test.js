const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseLimit, parseIncludeReadme, mapProjectDoc } = require('../lib/projectsMapper');
const { makeDoc } = require('./fakeFirestore');

test('parseLimit aplica default 50 y tope 200', () => {
  assert.equal(parseLimit(undefined), 50);
  assert.equal(parseLimit('0'), 50);
  assert.equal(parseLimit('-10'), 50);
  assert.equal(parseLimit('abc'), 50);
  assert.equal(parseLimit('10'), 10);
  assert.equal(parseLimit('200'), 200);
  assert.equal(parseLimit('201'), 200);
  assert.equal(parseLimit('9999'), 200);
});

test('parseIncludeReadme ausente o no-string equivale a true', () => {
  assert.equal(parseIncludeReadme(undefined), true);
  assert.equal(parseIncludeReadme(['false']), true);
  assert.equal(parseIncludeReadme('true'), true);
  assert.equal(parseIncludeReadme('FALSE'), false);
  assert.equal(parseIncludeReadme('false'), false);
});

test('mapProjectDoc mantiene el contrato de campos y sus fallbacks', () => {
  const createdAt = { _seconds: 1 };
  const updatedAt = { _seconds: 2 };
  const project = mapProjectDoc(
    makeDoc('abc', {
      title: 'Título',
      description: 'Desc',
      image: 'https://img',
      demoLink: 'https://demo.example.com',
      repoLink: 'https://github.com/x/y',
      tecnologies: ['React'],
      readmeURL: 'https://readme',
      readmeFileName: 'README.md',
      status: 'Producción',
      createdAt,
      updatedAt
    }),
    true
  );

  assert.deepEqual(project, {
    id: 'abc',
    title: 'Título',
    description: 'Desc',
    image: 'https://img',
    previewLink: 'https://demo.example.com',
    githubLink: 'https://github.com/x/y',
    technologies: ['React'],
    readmeUrl: 'https://readme',
    readmeFileName: 'README.md',
    hasReadme: true,
    isDeployed: true,
    deploymentStatus: 'production',
    createdAt,
    updatedAt
  });
});

test('mapProjectDoc con includeReadme=false no expone campos readme de texto', () => {
  const project = mapProjectDoc(
    makeDoc('abc', {
      readme: 'a',
      readmeContent: 'b',
      readmeMarkdown: 'c',
      readmeText: 'd',
      readmeUrl: 'https://readme'
    }),
    false
  );

  assert.equal(project.hasReadme, true);
  assert.equal(project.readmeUrl, 'https://readme');
  for (const field of ['readme', 'readmeContent', 'readmeMarkdown', 'readmeText']) {
    assert.equal(field in project, false, `${field} no debe exponerse`);
  }
});

test('mapProjectDoc con includeReadme=true expone solo campos readme de texto string', () => {
  const project = mapProjectDoc(
    makeDoc('abc', {
      readme: 'texto',
      readmeContent: 'contenido',
      readmeMarkdown: 123,
      readmeText: 'otro'
    }),
    true
  );

  assert.equal(project.readme, 'texto');
  assert.equal(project.readmeContent, 'contenido');
  assert.equal(project.readmeText, 'otro');
  assert.equal('readmeMarkdown' in project, false);
});

test('mapProjectDoc completa defaults y deduce deploymentStatus del previewLink', () => {
  const vacio = mapProjectDoc(makeDoc('x', {}), true);
  assert.equal(vacio.title, '');
  assert.equal(vacio.previewLink, '');
  assert.equal(vacio.githubLink, '');
  assert.deepEqual(vacio.technologies, []);
  assert.equal(vacio.hasReadme, false);
  assert.equal(vacio.isDeployed, false);
  assert.equal(vacio.deploymentStatus, 'development');
  assert.equal(vacio.createdAt, null);
  assert.equal(vacio.updatedAt, null);

  const produccion = mapProjectDoc(makeDoc('y', { previewLink: 'https://app.example.com' }), true);
  assert.equal(produccion.isDeployed, true);
  assert.equal(produccion.deploymentStatus, 'production');
});
