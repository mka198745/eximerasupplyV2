// Explicit, short-lived preview access. Disabled unless configured on the server.
export function temporaryAccessConfig() {
  const username = process.env.WXM_TEMP_ADMIN_USERNAME;
  const password = process.env.WXM_TEMP_ADMIN_PASSWORD;
  const expiresAt = Number(process.env.WXM_TEMP_ADMIN_EXPIRES_AT);
  if (process.env.WXM_TEMP_LOGIN_ENABLED !== 'true' || !username || !password || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
  return { username, password, expiresAt };
}
