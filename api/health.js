// GET /api/health -> {"ok":true,"blob":"connected"} when the site and its save storage both work.
// Always answers 200 so any checker can read the reason; look at "ok".
import { readSave, json } from './_store.js';

export async function GET() {
  // Vercel connects a store either with a token (BLOB_READ_WRITE_TOKEN) or with OIDC (BLOB_STORE_ID); the SDK handles both
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return json({ ok: false, blob: 'missing: add a Blob store in Vercel → Storage and redeploy', env: Object.keys(process.env).filter(k => /BLOB/.test(k)) });
  try {
    await readSave('HEALT-HCHEC-K0000'); // a code nobody has; reading it proves the store answers
    return json({ ok: true, blob: 'connected', auth: process.env.BLOB_READ_WRITE_TOKEN ? 'token' : 'oidc', time: new Date().toISOString() });
  } catch (e) {
    return json({ ok: false, blob: 'error: ' + String(e && e.message || e).slice(0, 300), env: Object.keys(process.env).filter(k => /BLOB/.test(k)) });
  }
}
