const functions = require('firebase-functions');
const admin = require('firebase-admin');
const cors = require('cors')({ origin: true });
const { parseLimit, parseIncludeReadme, mapProjectDoc } = require('./lib/projectsMapper');
const { listProjectDocs } = require('./lib/projectsQuery');

admin.initializeApp();

/**
 * Cloud Function - Get projects from Firestore
 * GET /getProjects
 *
 * Query params:
 * - limit (number): default 50, max 200
 * - includeReadme (boolean): default true
 *
 * Lee proyectos de Firestore con soporte para campos dinámicos.
 */
exports.getProjects = functions.https.onRequest((request, response) => {
  cors(request, response, async () => {
    try {
      if (request.method !== 'GET') {
        return response.status(405).json({ error: 'Method not allowed' });
      }

      const db = admin.firestore();
      const limit = parseLimit(request.query.limit);
      const includeReadme = parseIncludeReadme(request.query.includeReadme);

      const docs = await listProjectDocs(db, limit);

      if (docs.length === 0) {
        return response.status(200).json({
          success: true,
          count: 0,
          projects: [],
          limit,
          includeReadme,
          message: 'No projects found in Firestore'
        });
      }

      const projects = docs.map(doc => mapProjectDoc(doc, includeReadme));

      response.set('Cache-Control', 'public, max-age=300, s-maxage=600');
      return response.status(200).json({
        success: true,
        count: projects.length,
        limit,
        includeReadme,
        projects: projects
      });

    } catch (error) {
      console.error('Error fetching projects:', error);
      return response.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  });
});
