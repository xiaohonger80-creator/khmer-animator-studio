// Custom Admin genre templates removed for general user builds.
// Route handler kept as a safe stub so server imports stay intact without exposing Admin-only presets.
const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

export async function refreshSocialTrends() {
  return { trends: [], updatedAt: Date.now(), succeededFeeds: 0, offline: true, disabled: true };
}

export async function generateCustomGenreStory() {
  const err = new Error('Admin custom genre presets are disabled');
  err.statusCode = 410;
  throw err;
}

export async function handleCustomGenres(req, res, p) {
  if (!p.startsWith('/api/genres')) return false;
  if (req.method === 'GET' && p === '/api/genres/state') {
    return json(res, 200, {
      disabled: true,
      trends: [],
      trendsUpdatedAt: 0,
      hasFreeAi: false,
    }), true;
  }
  return json(res, 410, { error: 'Admin custom genre presets have been removed.' }), true;
}
