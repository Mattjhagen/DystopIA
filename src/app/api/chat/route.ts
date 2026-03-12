// ============================================================
// POST /api/chat – Streaming chat route
// ============================================================
import { NextRequest } from 'next/server';
import { getAdapter } from '@/lib/providers';
import { AppError, ProviderId } from '@/types';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
    let body: {
        provider: ProviderId;
        model: string;
        apiKey: string;
        baseUrl?: string;
        systemPrompt?: string;
        temperature?: number;
        messages: { role: string; content: string }[];
    };

    try {
        body = await req.json();
    } catch {
        return new Response('Invalid JSON', { status: 400 });
    }

    const { provider, model, apiKey, baseUrl, systemPrompt, temperature, messages } = body;

    // Basic validation
    if (!provider || !model || !apiKey) {
        return new Response('Missing required fields: provider, model, apiKey', { status: 400 });
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return new Response('messages must be a non-empty array', { status: 400 });
    }

    // Validate message roles
    for (const m of messages) {
        if (!['system', 'user', 'assistant'].includes(m.role)) {
            return new Response(`Invalid role: ${m.role}`, { status: 400 });
        }
        if (typeof m.content !== 'string') {
            return new Response('Message content must be a string', { status: 400 });
        }
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
        async start(controller) {
            const abortController = new AbortController();

            // Abort if client disconnects
            req.signal.addEventListener('abort', () => abortController.abort());

            try {
                const adapter = getAdapter(provider);
                const gen = adapter({
                    messages: messages as { role: 'system' | 'user' | 'assistant'; content: string }[],
                    model,
                    apiKey,
                    baseUrl,
                    systemPrompt,
                    temperature,
                    signal: abortController.signal,
                });

                for await (const chunk of gen) {
                    const data = `data: ${JSON.stringify(chunk)}\n\n`;
                    controller.enqueue(encoder.encode(data));
                    if (chunk.done) break;
                }
            } catch (err) {
                if (err instanceof AppError) {
                    const errChunk = {
                        text: '',
                        done: true,
                        error: err.message,
                        errorType: err.type,
                    };
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(errChunk)}\n\n`));
                } else {
                    const errChunk = {
                        text: '',
                        done: true,
                        error: err instanceof Error ? err.message : 'Unknown error',
                        errorType: 'unknown',
                    };
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(errChunk)}\n\n`));
                }
            } finally {
                controller.close();
            }
        },
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
        },
    });
}
