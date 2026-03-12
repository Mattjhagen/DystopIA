// ============================================================
// ModelChat – Core Types
// ============================================================

export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'perplexity'
  | 'openrouter';

export type MessageRole = 'system' | 'user' | 'assistant';

// ── Message ──────────────────────────────────────────────────
export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  provider?: ProviderId;
  model?: string;
  /** Token counts returned by the provider, if available */
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  /** True while the assistant is still streaming this message */
  streaming?: boolean;
  /** Non-null if the message errored during streaming */
  error?: string;
}

// ── Chat ──────────────────────────────────────────────────────
export interface Chat {
  id: string;
  title: string;
  characterId?: string;
  /** Provider and model override for this specific chat */
  provider?: ProviderId;
  model?: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

// ── Character ─────────────────────────────────────────────────
export interface Character {
  id: string;
  name: string;
  description?: string;
  systemPrompt: string;
  avatarColor: string;   // hex colour used as avatar background
  avatarImageUrl?: string;
  temperature?: number;  // 0-2, default 1
  /** Optional per-character provider override */
  provider?: ProviderId;
  model?: string;
  createdAt: number;
  updatedAt: number;
}

// ── Provider Settings ──────────────────────────────────────────
export interface ProviderSettings {
  apiKey: string;
  baseUrl?: string;   // for OpenRouter / custom endpoints
  model: string;      // selected model
  enabled: boolean;
}

export type ProviderSettingsMap = Record<ProviderId, ProviderSettings>;

// ── App Settings ───────────────────────────────────────────────
export interface AppSettings {
  activeProvider: ProviderId;
  providers: ProviderSettingsMap;
  soundEnabled: boolean;
  sendSoundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  theme: 'dark'; // future: 'light' | 'system'
}

// ── Provider Adapter Interface ─────────────────────────────────
export interface ChatRequest {
  messages: Pick<Message, 'role' | 'content'>[];
  model: string;
  apiKey: string;
  baseUrl?: string;
  systemPrompt?: string;
  temperature?: number;
  signal?: AbortSignal;
}

export interface ChatResponseChunk {
  text: string;
  done: boolean;
  usage?: Message['usage'];
  error?: string;
}

// ── Provider Metadata ──────────────────────────────────────────
export interface ProviderInfo {
  id: ProviderId;
  label: string;
  defaultModel: string;
  defaultBaseUrl?: string;
  models: ModelInfo[];
  supportsStreaming: boolean;
  requiresBaseUrl?: boolean;
}

export interface ModelInfo {
  id: string;
  label: string;
}

// ── Error ──────────────────────────────────────────────────────
export type AppErrorType =
  | 'invalid_api_key'
  | 'model_not_found'
  | 'rate_limit'
  | 'provider_outage'
  | 'malformed_response'
  | 'network_timeout'
  | 'unknown';

export class AppError extends Error {
  constructor(
    public type: AppErrorType,
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
