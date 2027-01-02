/* GET /api/lastbreach/limit?server=firebase|photon: LAST BREACH calls this when a server says that its free
   amount is used up. The owner then gets a WhatsApp message through CallMeBot, at most one an hour for each
   server. Needs the secrets LASTBREACH_WHATSAPP_PHONE and LASTBREACH_WHATSAPP_KEY; without them it does nothing. */
const TEXT = {
  firebase: 'LAST BREACH: Firebase ki aaj ki free limit khatam ho gayi. Friends aur save band hain, matches chal rahe hain. Limit roz dopahar 1 baje (garmiyon me 12 baje) khud khulti hai.',
  photon: 'LAST BREACH: Photon ke online server full hain. Naye players abhi bot match khel rahe hain.'
};
const done = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

export async function onRequestGet({ request, env, waitUntil }) {
  const server = new URL(request.url).searchParams.get('server'), text = TEXT[server];
  if (!text) return done(400);
  if (!env.LASTBREACH_WHATSAPP_PHONE || !env.LASTBREACH_WHATSAPP_KEY) return done();
  const told = new Request('https://devchazers.site/lastbreach-told-' + server);
  if (await caches.default.match(told)) return done();
  await caches.default.put(told, new Response('1', { headers: { 'cache-control': 'max-age=3600' } }));
  const url = new URL('https://api.callmebot.com/whatsapp.php');
  url.search = new URLSearchParams({ phone: env.LASTBREACH_WHATSAPP_PHONE, text, apikey: env.LASTBREACH_WHATSAPP_KEY });
  waitUntil(fetch(url, { signal: AbortSignal.timeout(20000) }).then(r => { if (!r.ok) console.error('callmebot:', r.status); }).catch(e => console.error('callmebot:', e.name)));
  return done();
}
export const onRequest = () => done(405);
