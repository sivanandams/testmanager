// Confirms that the signed-in Firebase user is the one allowed email
// (ALLOWED_EMAIL in Netlify environment variables). The browser calls this
// right after sign-in and only unlocks the app on a 200.

const { CORS, json, verifyUser } = require('../lib/firebase-env');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  const user = await verifyUser(event);
  if (!user.ok) return json(user.status, { error: { message: user.message } });
  return json(200, { allowed: true, email: user.email });
};
