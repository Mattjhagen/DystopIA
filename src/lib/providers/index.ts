// ============================================================
// Provider Dispatcher – routes requests to the correct adapter
// ============================================================
import { ChatRequest, ChatResponseChunk, ProviderId } from '@/types';
import { openaiStream } from './openai';
import { anthropicStream } from './anthropic';
import { geminiStream } from './gemini';
import { perplexityStream } from './perplexity';
import { openrouterStream } from './openrouter';

type StreamFn = (req: ChatRequest) => AsyncGenerator<ChatResponseChunk>;

const ADAPTERS: Record<ProviderId, StreamFn> = {
    openai: openaiStream,
    anthropic: anthropicStream,
    gemini: geminiStream,
    perplexity: perplexityStream,
    openrouter: openrouterStream,
};

export function getAdapter(providerId: ProviderId): StreamFn {
    const adapter = ADAPTERS[providerId];
    if (!adapter) throw new Error(`Unknown provider: ${providerId}`);
    return adapter;
}
