// Explicit, temporary passwordless admin entry. Disabled unless configured on
// the server. This is a development/preview convenience only and must be turned
// off (WXM_PASSWORDLESS_ADMIN=false) before any real deployment.
export function passwordlessAdminConfig() {
  const enabled = process.env.WXM_PASSWORDLESS_ADMIN === 'true';
  if (!enabled) return null;
  return { enabled: true };
}
