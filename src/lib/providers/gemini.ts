// ============================================================
// Google Gemini Provider Adapter
// ============================================================
import { ChatRequest, ChatResponseChunk, AppError } from '@/types';

export async function* geminiStream(
    req: ChatRequest,
): AsyncGenerator<ChatResponseChunk> {
    const baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
    const url = `${baseUrl}/models/${req.model}:streamGenerateContent?key=${req.apiKey}&alt=sse`;

    // Convert messages to Gemini format
    const contents: { role: string; parts: { text: string }[] }[] = [];
    let systemInstruction: string | undefined;

    if (req.systemPrompt) {
        systemInstruction = req.systemPrompt;
    }

    for (const m of req.messages) {
        if (m.role === 'system') continue;
        contents.push({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
        });
    }

    const body: Record<string, unknown> = {
        contents,
        generationConfig: {
            temperature: req.temperature ?? 1,
        },
    };
    if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: req.signal,
    });

    if (!response.ok) {
        const b = await response.json().catch(() => ({}));
        const msg = b?.error?.message ?? response.statusText;
        if (response.status === 400) throw new AppError('invalid_api_key', msg, 400);
        if (response.status === 403) throw new AppError('invalid_api_key', msg, 403);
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
                const text =
                    parsed.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
                if (text) yield { text, done: false };

                if (parsed.usageMetadata) {
                    usage = {
                        promptTokens: parsed.usageMetadata.promptTokenCount,
                        completionTokens: parsed.usageMetadata.candidatesTokenCount,
                        totalTokens: parsed.usageMetadata.totalTokenCount,
                    };
                }
            } catch {
                // skip
            }
        }
    }

    yield { text: '', done: true, usage };
}
