// ============================================================
// OpenAI Provider Adapter
// ============================================================
import { ChatRequest, ChatResponseChunk, AppError } from '@/types';

export async function* openaiStream(
    req: ChatRequest,
): AsyncGenerator<ChatResponseChunk> {
    const baseUrl = req.baseUrl ?? 'https://api.openai.com/v1';

    // Build messages array with optional system prompt
    const messages: { role: string; content: string }[] = [];
    if (req.systemPrompt) {
        messages.push({ role: 'system', content: req.systemPrompt });
    }
    for (const m of req.messages) {
        messages.push({ role: m.role, content: m.content });
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${req.apiKey}`,
        },
        body: JSON.stringify({
            model: req.model,
            messages,
            stream: true,
            temperature: req.temperature ?? 1,
        }),
        signal: req.signal,
    });

    if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const msg = body?.error?.message ?? response.statusText;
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
            if (!trimmed || !trimmed.startsWith('data: ')) continue;
            const data = trimmed.slice(6);
            if (data === '[DONE]') {
                yield { text: '', done: true, usage };
                return;
            }
            try {
                const parsed = JSON.parse(data);
                const delta = parsed.choices?.[0]?.delta?.content ?? '';
                // Capture usage if present
                if (parsed.usage) {
                    usage = {
                        promptTokens: parsed.usage.prompt_tokens,
                        completionTokens: parsed.usage.completion_tokens,
                        totalTokens: parsed.usage.total_tokens,
                    };
                }
                if (delta) yield { text: delta, done: false };
            } catch {
                // skip malformed chunks
            }
        }
    }

    yield { text: '', done: true, usage };
}
