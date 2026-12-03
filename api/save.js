import { CODE, writeSave, readSave, json } from './_store.js';

const MAX = 1_500_000; // a save is ~20-60 KB; refuse anything absurd

export async function POST(request) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
  if (!b || !CODE.test(b.id || '') || typeof b.data !== 'string' || b.data.length > MAX) return json({ error: 'bad save' }, 400);
  try { JSON.parse(b.data); } catch { return json({ error: 'bad save' }, 400); }
  const last = Number(b.last) || Date.now(), progress = Number(b.progress) || 0;
  try {
    // never let a device with less progress (an old tab left open) overwrite a better save
    const cur = await readSave(b.id).then(t => t && JSON.parse(t)).catch(() => null);
    if (cur && (cur.progress || 0) > progress) return json({ error: 'behind', last: cur.last, progress: cur.progress }, 409);
    await writeSave(b.id, JSON.stringify({ last, progress, data: b.data, savedAt: Date.now() }));
    return json({ ok: true, last });
  } catch (e) {
    console.error('save failed', e);
    return json({ error: 'storage unavailable' }, 503);
  }
}
