// GET /api/health -> {"ok":true,"blob":"connected"} when the site and its save storage both work.
import { readSave, json } from './_store.js';

export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ ok: false, blob: 'missing: add a Blob store in Vercel → Storage and redeploy' }, 503);
  try {
    await readSave('HEALT-HCHEC-K0000'); // a code nobody has; reading it proves the store answers
    return json({ ok: true, blob: 'connected', time: new Date().toISOString() });
  } catch (e) {
    return json({ ok: false, blob: 'error: ' + String(e && e.message || e).slice(0, 200) }, 503);
  }
}
