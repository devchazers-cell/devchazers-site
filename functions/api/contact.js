/* POST /api/contact: saves a message from the contact form into contact_messages,
   where the admin inbox reads it. Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY;
   without them the form offers the visitor's email app instead. */
import { json, fail, svc, conf, rate } from './hq/_shared.js';

const text = (v, n) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, n);

export async function onRequestPost({ request, env }) {
  const from = request.headers.get('origin');
  if (from && from !== new URL(request.url).origin) return fail('Not allowed.', 403);
  if (Number(request.headers.get('content-length') || 0) > 20000) return fail('That message is too long.', 413);
  let b;
  try { b = await request.json(); } catch { return fail('Invalid request.'); }
  if (!b || typeof b !== 'object') return fail('Invalid request.');
  if (text(b.website, 10)) return json({ ok: true });            /* a robot filled the hidden box */
  const row = { name: text(b.name, 80), email: text(b.email, 120), message: text(b.message, 4000), kind: ['support', 'feedback', 'contact'].includes(b.topic) ? b.topic : 'contact' };
  if (!row.name || row.message.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) return fail('Fill in your name, a valid email and a message.');
  if (!rate('contact:' + (request.headers.get('cf-connecting-ip') || '-'), 4, 10 * 60_000)) return fail('You have sent several messages. Wait ten minutes and try again.', 429);
  const c = conf(env);
  if (!c.url || !c.svc) return fail('The contact form is not connected yet.', 503);
  try { await svc(env, 'contact_messages', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify(row) }); return json({ ok: true }); }
  catch (e) { console.error('contact:', e.message); return fail('The message could not be saved.', 502); }
}
export const onRequest = () => fail('Method not allowed.', 405);
