/* ============================================================================
   DevChazers HQ — provider routing (server only)

   API keys are read ONLY from provider-specific Cloudflare Pages secrets.
   Supabase stores provider/model selection metadata only (never a key).
   A provider is never inferred from a key prefix and never tried at another
   provider's endpoint.
   ========================================================================== */
import { svc } from './_shared.js';

export const SETTINGS_ROW_ID = 'active';
export const PROVIDERS = ['gemini', 'xai', 'groq'];
export const DEFAULT_MODELS = {
  gemini: ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'],
  xai: ['grok-4.7', 'latest'],
  groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant']
};
export const PROVIDER_LABEL = {
  gemini: 'Google Gemini',
  xai: 'xAI Grok',
  groq: 'Groq'
};
export const PROVIDER_SECRET = {
  gemini: 'GEMINI_API_KEY',
  xai: 'XAI_API_KEY',
  groq: 'GROQ_API_KEY'
};

const normaliseProvider = value => {
  const p = String(value || '').trim().toLowerCase();
  if (p === 'google' || p === 'google-gemini') return 'gemini';
  if (p === 'grok' || p === 'xai-grok' || p === 'x.ai') return 'xai';
  return PROVIDERS.includes(p) ? p : '';
};

function cleanSecret(value) {
  return String(value || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
}

/** Provider-specific bindings only. AI_API_KEY remains a Gemini-only legacy alias. */
export function providerKey(env, provider) {
  const p = normaliseProvider(provider);
  if (!p) return '';
  const names = p === 'gemini'
    ? ['GEMINI_API_KEY', 'GOOGLE_GEMINI_API_KEY', 'AI_API_KEY']
    : p === 'xai'
      ? ['XAI_API_KEY', 'XAI_GROK_API_KEY']
      : ['GROQ_API_KEY'];
  for (const name of names) {
    const key = cleanSecret(env && env[name]);
    if (key) return key;
  }
  return '';
}

/** Kept for older callers, but now explicit deployment config only; no key sniffing. */
export function resolveProvider(env, _key) {
  const explicit = normaliseProvider(env && env.AI_PROVIDER);
  if (explicit) return explicit;
  return providerKey(env, 'gemini') ? 'gemini' : '';
}

async function readSelection(env) {
  try {
    const rows = await svc(env, 'hq_ai_provider_settings?id=eq.' + SETTINGS_ROW_ID + '&select=provider,model,verified_at,updated_at&limit=1');
    const row = rows && rows[0];
    return { ready: true, row: row || null };
  } catch (error) {
    return { ready: false, row: null, error: String((error && error.message) || error).slice(0, 180) };
  }
}

export async function saveSelection(env, provider, model, verifiedAt) {
  const p = normaliseProvider(provider);
  if (!p || !String(model || '').trim()) throw new Error('Provider aur verified model zaroori hain.');
  await svc(env, 'hq_ai_provider_settings', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([{
      id: SETTINGS_ROW_ID,
      provider: p,
      model: String(model).trim().slice(0, 160),
      verified_at: verifiedAt || new Date().toISOString(),
      updated_at: new Date().toISOString()
    }])
  });
  return { provider: p, model: String(model).trim() };
}

/** Disconnect by selecting `none`; provider secrets remain in Cloudflare and are never deleted here. */
export async function disconnectSelection(env) {
  await svc(env, 'hq_ai_provider_settings', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([{
      id: SETTINGS_ROW_ID,
      provider: 'none',
      model: null,
      verified_at: null,
      updated_at: new Date().toISOString()
    }])
  });
}

export async function aiKeyState(env) {
  const selection = await readSelection(env);
  let provider = '';
  let model = '';
  let selected = false;

  if (selection.row) {
    selected = true;
    if (selection.row.provider === 'none') {
      return {
        key: '', provider: 'none', model: '', source: 'none', configured: false,
        selectionReady: selection.ready, selected: true, verifiedAt: '',
        note: 'AI is disconnected. Cloudflare secrets have not been deleted.'
      };
    }
    provider = normaliseProvider(selection.row.provider);
    model = String(selection.row.model || '').trim();
  } else {
    /* Backward-compatible env-only Gemini configuration; never inspect a DB key. */
    provider = normaliseProvider(env && env.AI_PROVIDER) || (providerKey(env, 'gemini') ? 'gemini' : '');
    model = String(env && env.AI_MODEL || '').trim();
  }

  if (!provider) {
    return {
      key: '', provider: 'none', model: '', source: 'none', configured: false,
      selectionReady: selection.ready, selected: false, verifiedAt: '',
      note: 'No AI provider selected.'
    };
  }
  const key = providerKey(env, provider);
  return {
    key,
    provider,
    model: model || String(env && env.AI_MODEL || '').trim(),
    source: key ? 'cloudflare-secret' : 'none',
    configured: !!key,
    selectionReady: selection.ready,
    selected,
    verifiedAt: selection.row && selection.row.verified_at || '',
    note: key ? 'Provider-specific Cloudflare secret is available.' : PROVIDER_SECRET[provider] + ' is missing in Cloudflare Pages secrets.'
  };
}

function fetchT(url, init, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || 12000);
  return fetch(url, Object.assign({}, init, { signal: ctrl.signal })).finally(() => clearTimeout(timer));
}

const modelScore = name => {
  const n = String(name || '').toLowerCase();
  if (/embed|image|tts|audio|speech|transcri|moderation|realtime|computer|search/.test(n)) return -1000;
  if (/flash/.test(n)) return 60;
  if (/mini|small|instant/.test(n)) return 35;
  if (/latest/.test(n)) return 15;
  if (/preview|exp|experimental/.test(n)) return -5;
  return 0;
};

function providerModelsUrl(provider) {
  if (provider === 'gemini') return 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100';
  if (provider === 'xai') return 'https://api.grok.com/v1/language-models';
  if (provider === 'groq') return 'https://api.groq.com/openai/v1/models';
  return '';
}

/** Live, provider-specific models API test. `key` is always selected server-side. */
export async function probeProvider(provider, key, requestedModel) {
  const p = normaliseProvider(provider);
  if (!p) return { ok: false, code: 'unsupported_provider', error: 'Unsupported AI provider.' };
  if (!key) return { ok: false, code: 'missing_secret', error: PROVIDER_SECRET[p] + ' Cloudflare secret is not configured.' };
  const url = providerModelsUrl(p);
  const headers = p === 'gemini' ? { 'x-goog-api-key': key } : { authorization: 'Bearer ' + key };
  try {
    const response = await fetchT(url, { headers }, 12000);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = body && body.error && (body.error.message || body.error) || ('HTTP ' + response.status);
      const safeDetail = String(detail).split(key).join('[redacted]');
      const code = response.status === 401 || response.status === 403 ? 'bad_key'
        : response.status === 429 ? 'rate_limited'
          : response.status >= 500 ? 'provider_error' : 'provider_rejected';
      return { ok: false, code, status: response.status, error: safeDetail.slice(0, 200) };
    }

    let models = [];
    if (p === 'gemini') {
      models = (Array.isArray(body.models) ? body.models : [])
        .filter(m => !Array.isArray(m.supportedGenerationMethods) || m.supportedGenerationMethods.includes('generateContent'))
        .map(m => String(m.name || '').replace(/^models\//, ''))
        .filter(n => /flash|pro/i.test(n) && modelScore(n) > -500);
    } else if (p === 'xai') {
      models = (Array.isArray(body.models) ? body.models : [])
        .filter(m => Array.isArray(m.output_modalities) && m.output_modalities.includes('text'))
        .filter(m => !Array.isArray(m.input_modalities) || m.input_modalities.includes('text'))
        .flatMap(m => [m.id, ...(Array.isArray(m.aliases) ? m.aliases : [])])
        .map(m => String(m || '').trim())
        .filter(Boolean);
    } else {
      models = (Array.isArray(body.data) ? body.data : [])
        .map(m => String(m.id || ''))
        .filter(Boolean)
        .filter(n => !/whisper|guard|embed|audio/i.test(n));
    }
    models = [...new Set(models)].sort((a, b) => {
      const ai = DEFAULT_MODELS[p].indexOf(a), bi = DEFAULT_MODELS[p].indexOf(b);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return modelScore(b) - modelScore(a) || a.localeCompare(b);
    });

    const wanted = String(requestedModel || '').trim();
    if (wanted && !models.includes(wanted)) {
      return { ok: false, code: 'model_unavailable', status: 400, provider: p, models: models.slice(0, 100), error: 'Selected model is not listed as available for this provider key.' };
    }
    const model = wanted || models[0] || '';
    if (!model) return { ok: false, code: 'no_models', provider: p, models: [], error: 'Provider key responded, but no supported text-generation models were returned.' };
    return { ok: true, provider: p, model, models: models.slice(0, 100), testedAt: new Date().toISOString() };
  } catch (error) {
    const timeout = /abort/i.test(String((error && error.message) || error));
    return { ok: false, code: timeout ? 'timeout' : 'unreachable', error: timeout ? 'Provider timed out during the live connection test.' : 'Could not reach the selected provider endpoint.' };
  }
}

/** Confirm current secret still works; callers must use `probeProvider` before showing Connected. */
export async function liveAiConnection(env) {
  const state = await aiKeyState(env);
  if (!state.key || !PROVIDERS.includes(state.provider)) return { ...state, connected: false, models: [] };
  const probe = await probeProvider(state.provider, state.key, state.model || undefined);
  return {
    ...state,
    connected: !!probe.ok,
    model: probe.ok ? probe.model : state.model,
    models: probe.ok ? probe.models : [],
    connectionError: probe.ok ? '' : probe.error,
    testedAt: probe.ok ? probe.testedAt : ''
  };
}
