// These two URLs are visible in the browser. Never put credentials in them.
function endpoint(key, protocol, path) {
  const value = (process.env[key] || '').trim()
  if (!value && process.env.CONTEXT !== 'production') return ''
  const invalid = () => { throw new Error('Missing or invalid public endpoint: ' + key) }
  let url
  try { url = new URL(value) } catch { invalid() }
  if (url.protocol !== protocol || url.pathname !== path || url.username || url.password ||
      url.port || url.search || url.hash || !/^[a-z0-9.-]+$/.test(url.hostname)) invalid()
  return url.origin + (path === '/' ? '' : path)
}
export const combat = endpoint('DDC_COMBAT_ORIGIN','https:', '/')
export const castle = endpoint('DDC_CASTLE_URL','wss:', '/race')
if (process.env.CONTEXT === 'production') {
  for (const k of ['DDC_GOOGLE_CLIENT_ID','DDC_OWNER_EMAILS']) {
    if (!process.env[k]?.trim()) throw new Error('Missing production setting: ' + k)
  }
}
