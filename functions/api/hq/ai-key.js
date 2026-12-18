/* ============================================================================
   /api/hq/ai-key — provider connection control (admin session)

   POST {action:'test'|'save', provider, model?}
   DELETE — disconnect selection only; never deletes Cloudflare secrets.

   Raw API keys are intentionally not accepted or stored. Each provider can only
   read its own Cloudflare secret and call its own provider endpoint.
   ========================================================================== */
import { json, fail, requireAdmin, rate } from './_shared.js';
import {
  aiKeyState, liveAiConnection, providerKey, probeProvider, saveSelection,
  disconnectSelection, PROVIDERS, PROVIDER_LABEL, PROVIDER_SECRET, DEFAULT_MODELS
} from './_ai.js';

const SETTINGS_SQL = 'supabase/optional-modules/05-ai-provider-settings.sql';

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return fail(auth.error, auth.status);
  const [state, connection] = await Promise.all([
    aiKeyState(env),
    liveAiConnection(env)
  ]);
  const providers = PROVIDERS.map(id => ({
    id,
    label: PROVIDER_LABEL[id],
    secretName: PROVIDER_SECRET[id],
    secretConfigured: !!providerKey(env, id),
    defaultModels: DEFAULT_MODELS[id]
  }));
  return json({
    ok: true,
    connected: !!connection.connected,
    configured: !!connection.connected,
    provider: state.provider,
    providerLabel: PROVIDER_LABEL[state.provider] || 'Not connected',
    model: connection.connected ? connection.model : (state.model || ''),
    source: state.source,
    selected: !!state.selected,
    verifiedAt: connection.testedAt || '',
    error: connection.connectionError || '',
    secretConfigured: !!state.key,
    providers,
    settingsReady: !!state.selectionReady,
    settingsSql: state.selectionReady ? '' : SETTINGS_SQL,
    selectionTableError: state.selectionReady ? '' : (state.note || 'Provider selection table is not ready.'),
    models: connection.models || [],
    note: connection.connected
      ? 'Live provider API test succeeded. This provider/model is active.'
      : !state.key
        ? (state.provider !== 'none' ? PROVIDER_SECRET[state.provider] + ' is missing in Cloudflare Pages secrets.' : 'No provider is connected. Add provider secrets in Cloudflare, select a provider, then test it.')
        : (connection.connectionError || 'The provider has not passed a live connection test.')
  });
}

export async function onRequestPost({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return fail(auth.error, auth.status);
  if (!rate('aiprovider:' + (auth.user.id || 'x'), 15, 60_000)) return fail('Too many provider checks. Wait one minute and retry.', 429);

  let body = {};
  try { body = await request.json(); } catch (e) { return fail('Request body must be JSON.', 400); }
  if (Object.prototype.hasOwnProperty.call(body, 'api_key') || Object.prototype.hasOwnProperty.call(body, 'key')) {
    return fail('Raw API keys are not accepted here. Add the selected provider key as a Cloudflare Pages secret, then test again.', 400);
  }
  const action = String(body.action || '').trim().toLowerCase();
  const provider = String(body.provider || '').trim().toLowerCase();
  if (!PROVIDERS.includes(provider)) return fail('Choose Google Gemini, xAI Grok, or Groq.', 400);
  const key = providerKey(env, provider);
  if (!key) return json({
    ok: false, connected: false, saved: false, provider,
    code: 'missing_secret',
    error: PROVIDER_SECRET[provider] + ' is not configured in Cloudflare Pages → Settings → Variables and Secrets.'
  }, 400);

  if (action === 'test') {
    const test = await probeProvider(provider, key, body.model || '');
    if (!test.ok) return json({
      ok: false, connected: false, saved: false, provider,
      providerLabel: PROVIDER_LABEL[provider], code: test.code,
      error: test.error, models: test.models || []
    }, test.status && test.status >= 500 ? 502 : 400);
    return json({
      ok: true, connected: false, tested: true, saved: false,
      provider, providerLabel: PROVIDER_LABEL[provider], model: test.model,
      models: test.models, testedAt: test.testedAt,
      note: 'Live provider endpoint test passed. Select a model if needed, then Save & Use.'
    });
  }

  if (action === 'save') {
    const test = await probeProvider(provider, key, body.model || '');
    if (!test.ok) return json({
      ok: false, connected: false, saved: false, provider,
      providerLabel: PROVIDER_LABEL[provider], code: test.code,
      error: test.error, models: test.models || []
    }, test.status && test.status >= 500 ? 502 : 400);
    try {
      await saveSelection(env, provider, test.model, test.testedAt);
      return json({
        ok: true, connected: true, saved: true,
        provider, providerLabel: PROVIDER_LABEL[provider], model: test.model,
        source: 'cloudflare-secret', verifiedAt: test.testedAt,
        note: 'Live API test passed. Provider/model selection saved; API key remains only in Cloudflare.'
      });
    } catch (error) {
      return fail('Connection test passed, but provider/model selection could not be saved. Apply ' + SETTINGS_SQL + ' in Supabase, then retry. ' + String((error && error.message) || error).slice(0, 160), 500);
    }
  }

  return fail('Use action "test" or "save".', 400);
}

export async function onRequestDelete({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (!auth.ok) return fail(auth.error, auth.status);
  if (!rate('aiprovider:' + (auth.user.id || 'x'), 8, 60_000)) return fail('Too many requests. Wait a minute and retry.', 429);
  try {
    await disconnectSelection(env);
    return json({
      ok: true, connected: false, configured: false, provider: 'none', model: '',
      note: 'Disconnected. The Cloudflare provider secrets remain stored until you remove them in Cloudflare settings.'
    });
  } catch (error) {
    return fail('Disconnect selection could not be saved. Apply ' + SETTINGS_SQL + ' in Supabase, then retry. ' + String((error && error.message) || error).slice(0, 160), 500);
  }
}

export async function onRequest({ request, env }) {
  return fail('Method not allowed.', 405);
}
