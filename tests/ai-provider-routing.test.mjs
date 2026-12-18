import test from 'node:test';
import assert from 'node:assert/strict';

const calls = [];
let activeSelection = null;
const xaiKey = 'xai-test-secret-not-real';
const groqKey = 'groq-test-secret-not-real';
const geminiKey = 'gemini-test-secret-not-real';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' }
});

globalThis.fetch = async (input, init = {}) => {
  const url = String(input);
  calls.push({ url, method: init.method || 'GET', headers: init.headers || {}, body: init.body || '' });
  if (url.endsWith('/auth/v1/user')) return json({ id: 'test-admin', email: 'admin@example.invalid' });
  if (url.endsWith('/rest/v1/rpc/is_admin')) return json(true);
  if (url.includes('/v1/language-models') && url.startsWith('https://api.grok.com/')) return json({ models: [{ id: 'grok-test-model', input_modalities: ['text'], output_modalities: ['text'] }] });
  if (url.includes('/openai/v1/models') && url.startsWith('https://api.groq.com/')) return json({ data: [{ id: 'llama-test-model' }] });
  if (url.includes('/v1beta/models')) return json({ models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] });
  if (url === 'https://api.grok.com/v1/responses') {
    return json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ reply: 'xAI test response', tool: null, args: {} }) }] }], usage: { input_tokens: 2, output_tokens: 3 } });
  }
  if (url.includes('/rest/v1/hq_ai_provider_settings')) {
    if ((init.method || 'GET') === 'POST') {
      try { activeSelection = JSON.parse(init.body || '[]')[0] || null; } catch { activeSelection = null; }
      return new Response(null, { status: 204 });
    }
    return json(activeSelection ? [activeSelection] : []);
  }
  if (url.includes('/rest/v1/hq_ai_state')) return json([]);
  return json({ error: 'unexpected test URL' }, 404);
};

const ai = await import('../functions/api/hq/_ai.js');
const route = await import('../functions/api/hq/ai-key.js');
const agent = await import('../functions/api/hq/_ai_agent.js');

const env = {
  SUPABASE_URL: 'https://test-project.supabase.co',
  SUPABASE_ANON_KEY: 'test-anon',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role',
  XAI_API_KEY: xaiKey,
  GROQ_API_KEY: groqKey,
  GEMINI_API_KEY: geminiKey
};

function post(body) {
  return new Request('https://devchazers.example/api/hq/ai-key', {
    method: 'POST',
    headers: { authorization: 'Bearer test-session', 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
}
function getStatus() {
  return new Request('https://devchazers.example/api/hq/ai-key', {
    headers: { authorization: 'Bearer test-session' }
  });
}

test('provider secrets are isolated; no key-prefix autodetection', () => {
  assert.equal(ai.providerKey({ GROQ_API_KEY: groqKey }, 'xai'), '');
  assert.equal(ai.providerKey({ XAI_API_KEY: xaiKey }, 'groq'), '');
  assert.equal(ai.providerKey({ AI_API_KEY: geminiKey }, 'gemini'), geminiKey);
  assert.equal(ai.providerKey({ AI_API_KEY: xaiKey }, 'xai'), '');
});

test('each provider probes only its own model endpoint and auth scheme', async () => {
  calls.length = 0;
  const cases = [
    ['gemini', geminiKey, 'gemini-2.5-flash', 'https://generativelanguage.googleapis.com/v1beta/models', 'x-goog-api-key'],
    ['xai', xaiKey, 'grok-test-model', 'https://api.grok.com/v1/language-models', 'authorization'],
    ['groq', groqKey, 'llama-test-model', 'https://api.groq.com/openai/v1/models', 'authorization']
  ];
  for (const [provider, key, model, expectedUrl, header] of cases) {
    const result = await ai.probeProvider(provider, key, model);
    assert.equal(result.ok, true, provider);
    assert.equal(result.model, model);
    const call = calls.at(-1);
    assert.ok(call.url.startsWith(expectedUrl), call.url);
    assert.ok(call.headers[header], `${provider} auth header missing`);
    assert.equal(JSON.stringify(result).includes(key), false, 'credential escaped in response');
  }
});

test('Test Connection calls selected xAI only; Save stores metadata, never the key', async () => {
  calls.length = 0;
  const testResponse = await route.onRequestPost({ request: post({ action: 'test', provider: 'xai' }), env });
  const tested = await testResponse.json();
  assert.equal(testResponse.status, 200);
  assert.equal(tested.tested, true);
  assert.equal(tested.provider, 'xai');
  assert.equal(calls.filter(c => c.url === 'https://api.grok.com/v1/language-models').length, 1);
  assert.equal(calls.filter(c => c.url.includes('api.groq.com')).length, 0);

  calls.length = 0;
  const saveResponse = await route.onRequestPost({ request: post({ action: 'save', provider: 'xai', model: 'grok-test-model' }), env });
  const saved = await saveResponse.json();
  assert.equal(saveResponse.status, 200);
  assert.equal(saved.connected, true);
  assert.equal(saved.provider, 'xai');
  const dbWrite = calls.find(c => c.url.includes('/rest/v1/hq_ai_provider_settings') && c.method === 'POST');
  assert.ok(dbWrite, 'selection metadata was not saved');
  assert.equal(dbWrite.body.includes(xaiKey), false);
  assert.equal(dbWrite.body.includes('key_enc'), false);
  assert.equal(JSON.stringify(saved).includes(xaiKey), false);
  assert.equal(calls.filter(c => c.url.includes('api.groq.com')).length, 0);

  calls.length = 0;
  const statusResponse = await route.onRequestGet({ request: getStatus(), env });
  const status = await statusResponse.json();
  assert.equal(status.connected, true);
  assert.equal(status.provider, 'xai');
  assert.equal(status.model, 'grok-test-model');
  assert.equal(JSON.stringify(status).includes(xaiKey), false);
  assert.ok(calls.some(c => c.url === 'https://api.grok.com/v1/language-models'));
});

test('AI generation follows the saved xAI selection, not a Groq key or endpoint', async () => {
  calls.length = 0;
  activeSelection = { id: 'active', provider: 'xai', model: 'grok-test-model' };
  const result = await agent.plan(env, { message: 'Give me a safe status summary.' });
  assert.equal(result.ok, true);
  assert.equal(result.provider, 'xai');
  assert.equal(result.model, 'grok-test-model');
  assert.ok(calls.some(c => c.url === 'https://api.grok.com/v1/responses'));
  assert.equal(calls.some(c => c.url.includes('api.groq.com')), false);
  activeSelection = null;
});

test('raw API keys are rejected by the admin setup endpoint', async () => {
  calls.length = 0;
  const response = await route.onRequestPost({ request: post({ action: 'save', provider: 'groq', api_key: groqKey }), env });
  const payload = await response.json();
  assert.equal(response.status, 400);
  assert.match(payload.error, /Cloudflare Pages secret/);
  assert.equal(JSON.stringify(payload).includes(groqKey), false);
  assert.equal(calls.some(c => c.url.includes('api.groq.com') || c.url.includes('api.grok.com')), false);
});
