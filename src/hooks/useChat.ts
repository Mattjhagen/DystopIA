// ============================================================
// useChat hook – streaming, stop, regenerate
// ============================================================
'use client';
import { useState, useRef, useCallback } from 'react';
import { nanoid } from 'nanoid';
import { Message, ProviderId } from '@/types';
import { useAppStore } from '@/lib/store';
import { useSound } from './useSound';

interface UseChatOptions {
    chatId: string;
}

export function useChat({ chatId }: UseChatOptions) {
    const [isStreaming, setIsStreaming] = useState(false);
    const abortRef = useRef<AbortController | null>(null);
    const store = useAppStore();
    const { playReceive } = useSound();

    const sendMessage = useCallback(
        async (
            userContent: string,
            opts?: {
                providerId?: ProviderId;
                model?: string;
                systemPrompt?: string;
                temperature?: number;
                replaceUserMsgId?: string; // for edit-and-resend
            },
        ) => {
            const settings = store.settings;
            const chat = store.chats.find((c) => c.id === chatId);
            if (!chat) return;

            // Resolve provider & model
            const providerId = opts?.providerId ?? chat.provider ?? settings.activeProvider;
            const providerSettings = settings.providers[providerId];
            const model = opts?.model ?? chat.model ?? providerSettings.model;
            const apiKey = providerSettings.apiKey;

            if (!apiKey) {
                store.addMessage(chatId, {
                    id: nanoid(),
                    role: 'assistant',
                    content: '',
                    timestamp: Date.now(),
                    error: 'No API key set for this provider. Go to Settings to add one.',
                });
                return;
            }

            // Handle edit-and-resend: remove old message and all after it
            let messages = chat.messages;
            if (opts?.replaceUserMsgId) {
                const idx = messages.findIndex((m) => m.id === opts.replaceUserMsgId);
                if (idx >= 0) {
                    // Remove replaced message and everything after it
                    messages = messages.slice(0, idx);
                }
            }

            // Add user message
            const userMsg: Message = {
                id: nanoid(),
                role: 'user',
                content: userContent,
                timestamp: Date.now(),
                provider: providerId,
                model,
            };
            store.addMessage(chatId, userMsg);

            // Prepare assistant message placeholder
            const assistantMsgId = nanoid();
            const assistantMsg: Message = {
                id: assistantMsgId,
                role: 'assistant',
                content: '',
                timestamp: Date.now(),
                provider: providerId,
                model,
                streaming: true,
            };
            store.addMessage(chatId, assistantMsg);

            setIsStreaming(true);
            abortRef.current = new AbortController();

            try {
                const historyMessages = [
                    ...messages,
                    userMsg,
                ].map((m) => ({ role: m.role, content: m.content }));

                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        provider: providerId,
                        model,
                        apiKey,
                        baseUrl: providerSettings.baseUrl || undefined,
                        systemPrompt: opts?.systemPrompt,
                        temperature: opts?.temperature,
                        messages: historyMessages,
                    }),
                    signal: abortRef.current.signal,
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

                const reader = response.body!.getReader();
                const decoder = new TextDecoder();
                let buffer = '';
                let accumulated = '';

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop() ?? '';

                    for (const line of lines) {
                        const trimmed = line.trim();
                        if (!trimmed.startsWith('data: ')) continue;
                        try {
                            const chunk = JSON.parse(trimmed.slice(6));
                            if (chunk.error) {
                                store.updateMessage(chatId, assistantMsgId, {
                                    streaming: false,
                                    error: chunk.error,
                                });
                                setIsStreaming(false);
                                return;
                            }
                            if (chunk.text) {
                                accumulated += chunk.text;
                                store.updateMessage(chatId, assistantMsgId, {
                                    content: accumulated,
                                });
                            }
                            if (chunk.done) {
                                store.updateMessage(chatId, assistantMsgId, {
                                    streaming: false,
                                    usage: chunk.usage,
                                });
                                setIsStreaming(false);
                                playReceive();
                                return;
                            }
                        } catch {
                            // skip
                        }
                    }
                }

                store.updateMessage(chatId, assistantMsgId, { streaming: false });
                setIsStreaming(false);
                playReceive();
            } catch (err) {
                const isAbort =
                    err instanceof DOMException && err.name === 'AbortError';
                store.updateMessage(chatId, assistantMsgId, {
                    streaming: false,
                    error: isAbort ? undefined : (err as Error).message,
                });
                setIsStreaming(false);
                if (!isAbort) playReceive();
            }
        },
        [chatId, store, playReceive],
    );

    const stopGeneration = useCallback(() => {
        abortRef.current?.abort();
    }, []);

    const regenerate = useCallback(async () => {
        const chat = store.chats.find((c) => c.id === chatId);
        if (!chat) return;
        // Find last user message
        const lastUser = [...chat.messages].reverse().find((m) => m.role === 'user');
        if (!lastUser) return;
        // Remove last assistant message if present
        const lastMsg = chat.messages[chat.messages.length - 1];
        if (lastMsg?.role === 'assistant') {
            store.deleteMessage(chatId, lastMsg.id);
        }
        // Replay last user message
        await sendMessage(lastUser.content, {
            replaceUserMsgId: lastUser.id,
        });
    }, [chatId, store, sendMessage]);

    return { sendMessage, stopGeneration, regenerate, isStreaming };
}
