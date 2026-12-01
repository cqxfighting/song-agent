/**
 * Pluggable LLM Router for Open Agentic Web MVP Spec 0.3
 * Supports:
 *  1) Built-in Deterministic Local Engine (Zero API Key)
 *  2) BYOK OpenAI-compatible Endpoints (Mozilla Otari, OpenAI, OpenRouter, Local Ollama, Custom)
 */

export const PROVIDER_PRESETS = [
  {
    id: 'deterministic',
    label: 'Built-in Deterministic Engine (Zero Key)',
    baseUrl: 'local://deterministic',
    model: 'song-local-arbiter-v1'
  },
  {
    id: 'otari',
    label: 'Mozilla Otari',
    baseUrl: 'https://api.otari.ai/api/v1',
    model: 'alibaba/qwen3.8-flash'
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini'
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini'
  },
  {
    id: 'ollama',
    label: 'Local Ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b'
  }
];

export async function callByokCompletion({ routerConfig, systemPrompt, userPrompt, fallbackFn }) {
  if (!routerConfig || routerConfig.providerId === 'deterministic' || !routerConfig.apiKey?.trim()) {
    return {
      mode: 'deterministic',
      data: fallbackFn()
    };
  }

  const endpoint = `${routerConfig.baseUrl.replace(/\/$/, '')}/chat/completions`;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${routerConfig.apiKey.trim()}`
      },
      body: JSON.stringify({
        model: routerConfig.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${routerConfig.providerId}`);
    }
    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty completion content.');
    const parsed = JSON.parse(content);
    return {
      mode: `byok:${routerConfig.providerId}`,
      data: parsed
    };
  } catch (err) {
    // Graceful fallback to deterministic engine if CORS / quota / key error occurs
    return {
      mode: `fallback(${err?.message || 'network'})`,
      data: fallbackFn()
    };
  }
}
