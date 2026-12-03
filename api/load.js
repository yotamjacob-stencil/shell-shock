import { CODE, readSave, json } from './_store.js';

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!CODE.test(id)) return json({ error: 'bad code' }, 400);
  try {
    const text = await readSave(id);
    if (!text) return json({ error: 'not found' }, 404);
    return new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  } catch (e) {
    if (/not.?found/i.test(String(e && e.message))) return json({ error: 'not found' }, 404);
    console.error('load failed', e);
    return json({ error: 'storage unavailable' }, 503);
  }
}
