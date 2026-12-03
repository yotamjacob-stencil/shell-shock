// GET /api/health -> {"ok":true,"blob":"connected"} when the site and its save storage both work.
// Always answers 200 so any checker can read the reason; look at "ok".
import { readSave, json } from './_store.js';

export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ ok: false, blob: 'missing: add a Blob store in Vercel → Storage and redeploy', env: Object.keys(process.env).filter(k => /BLOB/.test(k)) });
  try {
    await readSave('HEALT-HCHEC-K0000'); // a code nobody has; reading it proves the store answers
    return json({ ok: true, blob: 'connected', time: new Date().toISOString() });
  } catch (e) {
    return json({ ok: false, blob: 'error: ' + String(e && e.message || e).slice(0, 300), env: Object.keys(process.env).filter(k => /BLOB/.test(k)) });
  }
}
