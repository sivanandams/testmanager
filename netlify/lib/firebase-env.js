// Shared helpers for the Netlify functions: reads the Firebase web config
// from Netlify environment variables and verifies the signed-in user.
//
// Environment variables (Netlify → Site configuration → Environment variables):
//   FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID,
//   FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID, FIREBASE_APP_ID
//     — or a single FIREBASE_CONFIG holding the whole config object as JSON
//   ALLOWED_EMAIL — the one email address allowed to use the app

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

function json(statusCode, body) {
  return { statusCode, headers: CORS, body: JSON.stringify(body) };
}

function getFirebaseConfig() {
  let config = {};
  if (process.env.FIREBASE_CONFIG) {
    try { config = JSON.parse(process.env.FIREBASE_CONFIG); } catch { config = {}; }
  }
  const fromVars = {
    apiKey:            process.env.FIREBASE_API_KEY,
    authDomain:        process.env.FIREBASE_AUTH_DOMAIN,
    projectId:         process.env.FIREBASE_PROJECT_ID,
    storageBucket:     process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId:             process.env.FIREBASE_APP_ID,
  };
  for (const [k, v] of Object.entries(fromVars)) if (v) config[k] = v.trim();
  if (!config.apiKey || !config.projectId) return null;
  if (!config.authDomain) config.authDomain = `${config.projectId}.firebaseapp.com`;
  return config;
}

// Checks the Firebase ID token in the Authorization header and confirms it
// belongs to ALLOWED_EMAIL. Returns { ok: true, email } or { ok: false, status, message }.
async function verifyUser(event) {
  const allowed = (process.env.ALLOWED_EMAIL || '').trim().toLowerCase();
  const config  = getFirebaseConfig();
  // Setup problems are written to the function log only — never sent to the browser.
  if (!config || !allowed) {
    console.error(!config ? 'Firebase config env vars are not set.' : 'ALLOWED_EMAIL env var is not set.');
    return { ok: false, status: 503, message: 'Service unavailable.' };
  }

  const headers = event.headers || {};
  const match = /^Bearer\s+(.+)$/i.exec(headers.authorization || headers.Authorization || '');
  if (!match) return { ok: false, status: 401, message: 'Not signed in.' };

  let res;
  try {
    res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(config.apiKey)}`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          // Lets the lookup through if the API key is restricted to this site's URL.
          ...(process.env.URL ? { referer: process.env.URL + '/' } : {}),
        },
        body: JSON.stringify({ idToken: match[1] }),
      }
    );
  } catch (err) {
    console.error('Session lookup failed:', err.message);
    return { ok: false, status: 502, message: 'Service unavailable.' };
  }
  if (!res.ok) return { ok: false, status: 401, message: 'Please sign in again.' };

  const data  = await res.json().catch(() => ({}));
  const email = ((data.users && data.users[0] && data.users[0].email) || '').toLowerCase();
  if (!email || email !== allowed) return { ok: false, status: 403, message: 'Access denied.' };
  return { ok: true, email };
}

module.exports = { CORS, json, getFirebaseConfig, verifyUser };
