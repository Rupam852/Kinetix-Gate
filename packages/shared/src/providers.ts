import type { ProviderId } from "./index";

export interface OpenAIChatRequest {
  model: string;
  messages: Array<{ role: string; content: string }>;
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

export interface ProviderEndpointConfig {
  id: ProviderId;
  name: string;
  chatCompletionsUrl: (accountId?: string) => string;
  defaultModel: string;
  costPer1MTokensUsd: number;
}

export const PROVIDER_REGISTRY: Record<ProviderId, ProviderEndpointConfig> = {
  cloudflare: {
    id: "cloudflare",
    name: "Cloudflare Workers AI",
    chatCompletionsUrl: (accountId = "ACCOUNT_ID") =>
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`,
    defaultModel: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    costPer1MTokensUsd: 0.25,
  },
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    chatCompletionsUrl: () =>
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    defaultModel: "gemini-3-flash-preview",
    costPer1MTokensUsd: 1.25,
  },
  grok: {
    id: "grok",
    name: "Grok (xAI)",
    chatCompletionsUrl: () => "https://api.x.ai/v1/chat/completions",
    defaultModel: "grok-3-fast",
    costPer1MTokensUsd: 2.0,
  },
  groq: {
    id: "groq",
    name: "Groq",
    chatCompletionsUrl: () => "https://api.groq.com/openai/v1/chat/completions",
    defaultModel: "openai/gpt-oss-120b",
    costPer1MTokensUsd: 0.2,
  },
  openrouter: {
    id: "openrouter",
    name: "OpenRouter",
    chatCompletionsUrl: () => "https://openrouter.ai/api/v1/chat/completions",
    defaultModel: "anthropic/claude-3.7-sonnet",
    costPer1MTokensUsd: 3.0,
  },
  nvidia: {
    id: "nvidia",
    name: "NVIDIA NIM",
    chatCompletionsUrl: () =>
      "https://integrate.api.nvidia.com/v1/chat/completions",
    defaultModel: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    costPer1MTokensUsd: 0.8,
  },
  custom: {
    id: "custom",
    name: "Custom OpenAI-Compatible",
    chatCompletionsUrl: (baseUrl = "https://api.openai.com/v1") =>
      `${baseUrl.replace(/\/$/, "")}/chat/completions`,
    defaultModel: "gpt-4o-mini",
    costPer1MTokensUsd: 0.6,
  },
};

export function estimateCostUsd(
  providerId: ProviderId,
  totalTokens: number
): number {
  const rate = PROVIDER_REGISTRY[providerId]?.costPer1MTokensUsd ?? 1.0;
  return Number(((totalTokens / 1_000_000) * rate).toFixed(6));
}
