// Returns the Firebase web config, read from Netlify environment variables,
// so it no longer has to be pasted into the browser. See ../lib/firebase-env.js
// for the variable names. (The allowed email is deliberately not returned.)

const { CORS, json, getFirebaseConfig } = require('../lib/firebase-env');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'GET') return json(405, { error: { message: 'Method not allowed' } });

  const firebase = getFirebaseConfig();
  if (!firebase) {
    return json(503, { error: { message: 'Firebase config is not set. Add FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID, FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID and FIREBASE_APP_ID (or FIREBASE_CONFIG as JSON) in Netlify → Site configuration → Environment variables, then redeploy.' } });
  }
  return json(200, { firebase });
};
