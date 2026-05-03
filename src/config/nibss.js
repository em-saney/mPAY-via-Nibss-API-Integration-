const axios = require('axios');

// Cache the NIBSS JWT in memory so we don't fetch it on every request
let cachedToken = null;
let tokenExpiresAt = 0;

/**
 * Fetches a fresh NIBSS JWT using apiKey + apiSecret.
 * Caches it and reuses until it expires.
 * Called automatically before every NIBSS request.
 */
const getNibssToken = async () => {
  const now = Date.now();

  // Return cached token if still valid (refresh 60s before expiry)
  if (cachedToken && now < tokenExpiresAt - 60000) {
    return cachedToken;
  }

  const response = await axios.post(
    `${process.env.NIBSS_BASE_URL}/api/auth/token`,
    {
      apiKey: process.env.NIBSS_API_KEY,
      apiSecret: process.env.NIBSS_API_SECRET,
    },
    { headers: { 'Content-Type': 'application/json' } }
  );

  const body = response.data;

  // Handle different response shapes the API might return
  cachedToken =
    body.token ||
    body.accessToken ||
    body.data?.token ||
    body.data?.accessToken;

  if (!cachedToken) {
    throw new Error('NIBSS token response did not contain a token field.');
  }

  // Default to 55 minutes if expiresIn not provided
  const expiresIn = body.expiresIn || body.expires_in || 3300;
  tokenExpiresAt = now + expiresIn * 1000;

  console.log('🔑 NIBSS JWT token refreshed');
  return cachedToken;
};

/**
 * Makes an authenticated HTTP request to the NIBSS API.
 * Automatically gets/refreshes the NIBSS JWT before every call.
 *
 * @param {string} method  - 'GET' | 'POST'
 * @param {string} path    - e.g. '/api/insertBvn'
 * @param {object} body    - request body (for POST requests)
 * @returns {object}       - response data from NIBSS
 */
const nibssRequest = async (method, path, body = null) => {
  const token = await getNibssToken();

  const config = {
    method,
    url: `${process.env.NIBSS_BASE_URL}${path}`,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };

  if (body) {
    config.data = body;
  }

  try {
    const response = await axios(config);
    return response.data;
  }  catch (err) {
    const status  = err.response?.status;
    const message = err.response?.data?.message ||
                    err.response?.data?.error   ||
                    err.message                 ||
                    'NIBSS API error';
    console.log(`NIBSS ERROR [${method} ${path}] Status:${status} Message:${message}`);
    console.log('NIBSS full response:', JSON.stringify(err.response?.data, null, 2));
    throw new Error(message);
  }
};

module.exports = { nibssRequest };