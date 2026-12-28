export * from "./crypto";
export * from "./providers";

export type ProviderId = 'cloudflare' | 'gemini' | 'grok' | 'groq' | 'openrouter' | 'nvidia' | 'custom';

export type RoutingStrategy = 'speed-availability' | 'least-loaded' | 'weighted-round-robin' | 'round-robin';

export type KeyHealthState = 'HEALTHY' | 'COOLDOWN' | 'DEGRADED';

export interface ProviderSummary {
  id: ProviderId;
  name: string;
  model: string;
  healthyKeys: number;
  totalKeys: number;
  p50LatencyMs: number;
  uptimePct: number;
  status: KeyHealthState;
}

export interface ApiKeyPoolEntry {
  id: string;
  label: string;
  providerId: ProviderId;
  maskedKey: string;
  model?: string | null;
  environment: 'PROD' | 'BURST' | 'STAGING' | 'FALLBACK';
  rpmUsed: number;
  rpmLimit: number;
  weightPct: number;
  state: KeyHealthState;
  cooldownRemainingSec?: number;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  model: string;
  providerRoute: string;
  maskedKey: string;
  statusCode: number;
  recoveredFrom?: number;
  failoverHops: number;
  latencyMs: number;
  tokens: number;
  costUsd: number;
  virtualKeyId?: string | null;
}

export interface VirtualKeyEntry {
  id: string;
  name: string;
  keyPrefix: string;
  rateLimitRpm: number;
  isActive: boolean;
  createdAt: string | number;
}
