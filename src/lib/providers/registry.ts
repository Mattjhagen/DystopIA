// ============================================================
// Provider Registry – metadata about all supported providers
// ============================================================

import { ProviderInfo, ProviderId } from '@/types';

export const PROVIDER_REGISTRY: Record<ProviderId, ProviderInfo> = {
    openai: {
        id: 'openai',
        label: 'OpenAI',
        defaultModel: 'gpt-4o',
        supportsStreaming: true,
        models: [
            { id: 'gpt-4o', label: 'GPT-4o' },
            { id: 'gpt-4o-mini', label: 'GPT-4o Mini' },
            { id: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
            { id: 'gpt-4', label: 'GPT-4' },
            { id: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
            { id: 'o1', label: 'o1' },
            { id: 'o1-mini', label: 'o1 Mini' },
            { id: 'o3-mini', label: 'o3 Mini' },
        ],
    },
    anthropic: {
        id: 'anthropic',
        label: 'Anthropic',
        defaultModel: 'claude-3-5-sonnet-20241022',
        supportsStreaming: true,
        models: [
            { id: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
            { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
            { id: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
            { id: 'claude-3-sonnet-20240229', label: 'Claude 3 Sonnet' },
            { id: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku' },
        ],
    },
    gemini: {
        id: 'gemini',
        label: 'Google Gemini',
        defaultModel: 'gemini-1.5-pro-latest',
        supportsStreaming: true,
        models: [
            { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
            { id: 'gemini-1.5-pro-latest', label: 'Gemini 1.5 Pro' },
            { id: 'gemini-1.5-flash-latest', label: 'Gemini 1.5 Flash' },
            { id: 'gemini-1.0-pro', label: 'Gemini 1.0 Pro' },
        ],
    },
    perplexity: {
        id: 'perplexity',
        label: 'Perplexity',
        defaultModel: 'llama-3.1-sonar-large-128k-online',
        supportsStreaming: true,
        models: [
            { id: 'llama-3.1-sonar-huge-128k-online', label: 'Sonar Huge 128k Online' },
            { id: 'llama-3.1-sonar-large-128k-online', label: 'Sonar Large 128k Online' },
            { id: 'llama-3.1-sonar-small-128k-online', label: 'Sonar Small 128k Online' },
            { id: 'llama-3.1-sonar-large-128k-chat', label: 'Sonar Large 128k Chat' },
            { id: 'llama-3.1-sonar-small-128k-chat', label: 'Sonar Small 128k Chat' },
        ],
    },
    openrouter: {
        id: 'openrouter',
        label: 'OpenRouter',
        defaultModel: 'anthropic/claude-3.5-sonnet',
        defaultBaseUrl: 'https://openrouter.ai/api/v1',
        supportsStreaming: true,
        requiresBaseUrl: true,
        models: [
            { id: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet (via OR)' },
            { id: 'openai/gpt-4o', label: 'GPT-4o (via OR)' },
            { id: 'google/gemini-pro-1.5', label: 'Gemini 1.5 Pro (via OR)' },
            { id: 'meta-llama/llama-3.1-405b', label: 'Llama 3.1 405B (via OR)' },
            { id: 'mistralai/mistral-large', label: 'Mistral Large (via OR)' },
            { id: 'deepseek/deepseek-chat', label: 'DeepSeek Chat (via OR)' },
        ],
    },
};

export const ALL_PROVIDERS: ProviderId[] = [
    'openai',
    'anthropic',
    'gemini',
    'perplexity',
    'openrouter',
];

export function getProviderInfo(id: ProviderId): ProviderInfo {
    return PROVIDER_REGISTRY[id];
}
