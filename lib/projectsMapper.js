const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const README_TEXT_FIELDS = [
  'readme',
  'readmeContent',
  'readmeMarkdown',
  'readmeText'
];
const PRODUCTION_VALUES = new Set(['prod', 'production', 'produccion', 'producción']);
const DEVELOPMENT_VALUES = new Set(['dev', 'development', 'desarrollo']);

function parseLimit(value) {
  const parsed = Number.parseInt(value, 10);

  if (Number.isNaN(parsed) || parsed <= 0) {
    return DEFAULT_LIMIT;
  }

  return Math.min(parsed, MAX_LIMIT);
}

function parseIncludeReadme(value) {
  if (typeof value !== 'string') {
    return true;
  }

  return value.toLowerCase() !== 'false';
}

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim());
}

function normalizeLifecycle(value) {
  if (typeof value !== 'string') {
    return '';
  }

  const normalized = value.trim().toLowerCase();

  if (PRODUCTION_VALUES.has(normalized)) {
    return 'production';
  }

  if (DEVELOPMENT_VALUES.has(normalized)) {
    return 'development';
  }

  return '';
}

function parseBoolean(value) {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();

    if (['true', '1', 'yes', 'si', 'sí'].includes(normalized)) {
      return true;
    }

    if (['false', '0', 'no'].includes(normalized)) {
      return false;
    }
  }

  return null;
}

function resolveIsDeployed(data, previewLink) {
  const explicitBoolean = parseBoolean(data.isDeployed);

  if (explicitBoolean !== null) {
    return explicitBoolean;
  }

  const explicitStatus =
    normalizeLifecycle(data.status) ||
    normalizeLifecycle(data.environment) ||
    normalizeLifecycle(data.stage);

  if (explicitStatus) {
    return explicitStatus === 'production';
  }

  return isHttpUrl(previewLink);
}

function resolveDeploymentStatus(data, previewLink) {
  return resolveIsDeployed(data, previewLink) ? 'production' : 'development';
}

function mapProjectDoc(doc, includeReadme) {
  const data = doc.data() || {};
  const previewLink =
    typeof data.previewLink === 'string'
      ? data.previewLink
      : typeof data.demoLink === 'string'
        ? data.demoLink
        : '';
  const githubLink =
    typeof data.githubLink === 'string'
      ? data.githubLink
      : typeof data.repoLink === 'string'
        ? data.repoLink
        : '';
  const deploymentStatus = resolveDeploymentStatus(data, previewLink);
  const isDeployed = resolveIsDeployed(data, previewLink);

  const project = {
    id: doc.id,
    title: typeof data.title === 'string' ? data.title : '',
    description: typeof data.description === 'string' ? data.description : '',
    image: typeof data.image === 'string' ? data.image : '',
    previewLink,
    githubLink,
    technologies: Array.isArray(data.technologies)
      ? data.technologies
      : Array.isArray(data.tecnologies)
        ? data.tecnologies
        : [],
    readmeUrl:
      typeof data.readmeUrl === 'string'
        ? data.readmeUrl
        : typeof data.readmeURL === 'string'
          ? data.readmeURL
          : '',
    readmeFileName: typeof data.readmeFileName === 'string' ? data.readmeFileName : '',
    hasReadme: Boolean(
      data.hasReadme ||
        data.readmeUrl ||
        data.readmeURL ||
        data.readmeFileName ||
        data.readme ||
        data.readmeContent ||
        data.readmeMarkdown ||
        data.readmeText
    ),
    isDeployed,
    deploymentStatus,
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null
  };

  if (includeReadme) {
    README_TEXT_FIELDS.forEach(field => {
      if (typeof data[field] === 'string') {
        project[field] = data[field];
      }
    });
  }

  return project;
}

module.exports = {
  parseLimit,
  parseIncludeReadme,
  mapProjectDoc
};
