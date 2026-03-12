// ============================================================
// Anthropic Claude Provider Adapter
// ============================================================
import { ChatRequest, ChatResponseChunk, AppError } from '@/types';

export async function* anthropicStream(
    req: ChatRequest,
): AsyncGenerator<ChatResponseChunk> {
    // Build Anthropic messages (no system role in messages array)
    const messages: { role: string; content: string }[] = req.messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role, content: m.content }));

    const body: Record<string, unknown> = {
        model: req.model,
        max_tokens: 8096,
        messages,
        stream: true,
        temperature: req.temperature ?? 1,
    };
    if (req.systemPrompt) body.system = req.systemPrompt;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': req.apiKey,
            'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
        signal: req.signal,
    });

    if (!response.ok) {
        const b = await response.json().catch(() => ({}));
        const msg = b?.error?.message ?? response.statusText;
        if (response.status === 401) throw new AppError('invalid_api_key', msg, 401);
        if (response.status === 404) throw new AppError('model_not_found', msg, 404);
        if (response.status === 429) throw new AppError('rate_limit', msg, 429);
        if (response.status >= 500) throw new AppError('provider_outage', msg, response.status);
        throw new AppError('unknown', msg, response.status);
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let usage: ChatResponseChunk['usage'];

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            const data = trimmed.slice(6);
            try {
                const parsed = JSON.parse(data);
                if (parsed.type === 'content_block_delta') {
                    const text = parsed.delta?.text ?? '';
                    if (text) yield { text, done: false };
                } else if (parsed.type === 'message_delta' && parsed.usage) {
                    usage = {
                        promptTokens: parsed.usage.input_tokens,
                        completionTokens: parsed.usage.output_tokens,
                        totalTokens:
                            (parsed.usage.input_tokens ?? 0) + (parsed.usage.output_tokens ?? 0),
                    };
                } else if (parsed.type === 'message_stop') {
                    yield { text: '', done: true, usage };
                    return;
                }
            } catch {
                // skip malformed chunks
            }
        }
    }

    yield { text: '', done: true, usage };
}
