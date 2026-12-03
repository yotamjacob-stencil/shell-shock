// Saves live in Vercel Blob as saves/<CODE>.json. Works with a private or a public Blob store.
import { put, get } from '@vercel/blob';

export const CODE = /^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/;
let access = process.env.BLOB_ACCESS === 'public' ? 'public' : 'private';
const other = a => (a === 'private' ? 'public' : 'private');
const accessError = e => /access|public|private/i.test(String(e && (e.message || e)));

async function withAccess(fn) {
  try { return await fn(access); }
  catch (e) { if (!accessError(e)) throw e; access = other(access); return fn(access); }
}

export function writeSave(code, body) {
  return withAccess(a => put(`saves/${code}.json`, body, {
    access: a, addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60,
  }));
}

export async function readSave(code) {
  const r = await withAccess(a => get(`saves/${code}.json`, { access: a, useCache: false }));
  if (!r || r.statusCode !== 200) return null;
  return new Response(r.stream).text();
}

export const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});
