// Returns the Firebase web config, read from Netlify environment variables,
// so it no longer has to be pasted into the browser. See ../lib/firebase-env.js
// for the variable names. (The allowed email is deliberately not returned.)

const { CORS, json, getFirebaseConfig } = require('../lib/firebase-env');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'GET') return json(405, { error: { message: 'Method not allowed' } });

  const firebase = getFirebaseConfig();
  if (!firebase) {
    // Details stay in the function log; the browser only learns that it failed.
    console.error('Firebase config env vars are not set (FIREBASE_API_KEY, FIREBASE_PROJECT_ID, … or FIREBASE_CONFIG).');
    return json(503, { error: { message: 'Service unavailable.' } });
  }
  return json(200, { firebase });
};
