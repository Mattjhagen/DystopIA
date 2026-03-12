// ============================================================
// ChatPanel – main chat area component
// ============================================================
'use client';
import { useEffect, useRef } from 'react';
import { useAppStore, useCharacters, useSettings } from '@/lib/store';
import { Chat } from '@/types';
import { MessageItem } from './MessageItem';
import { Composer } from './Composer';
import { ChatHeader } from './ChatHeader';
import { useChat } from '@/hooks/useChat';

interface ChatPanelProps {
    chat: Chat;
    onToggleSidebar: () => void;
}

export function ChatPanel({ chat, onToggleSidebar }: ChatPanelProps) {
    const store = useAppStore();
    const settings = useSettings();
    const characters = useCharacters();
    const endRef = useRef<HTMLDivElement>(null);
    const { sendMessage, stopGeneration, regenerate, isStreaming } = useChat({
        chatId: chat.id,
    });

    // Resolve character
    const character = chat.characterId
        ? characters.find((c) => c.id === chat.characterId)
        : null;

    // Build system prompt from character
    const systemPrompt = character?.systemPrompt || undefined;
    const temperature = character?.temperature;

    // Auto-scroll to bottom on new messages
    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chat.messages]);

    const handleSend = (content: string) => {
        sendMessage(content, {
            systemPrompt,
            temperature,
            providerId: character?.provider ?? undefined,
            model: character?.model ?? undefined,
        });
    };

    const handleEditAndResend = (msgId: string, content: string) => {
        sendMessage(content, {
            systemPrompt,
            temperature,
            replaceUserMsgId: msgId,
        });
    };

    return (
        <div className="flex flex-col h-full">
            <ChatHeader chat={chat} onToggleSidebar={onToggleSidebar} />

            {/* Character banner */}
            {character && (
                <div
                    className="flex items-center gap-3 px-4 py-2.5 border-b border-white/5 text-sm"
                    style={{ backgroundColor: character.avatarColor + '18' }}
                >
                    <div
                        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: character.avatarColor }}
                    >
                        {character.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                        <span className="text-zinc-200 font-medium">{character.name}</span>
                        {character.description && (
                            <span className="text-zinc-500 ml-2 text-xs">{character.description}</span>
                        )}
                    </div>
                </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto">
                {chat.messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-center px-6">
                        <div className="max-w-sm">
                            {character ? (
                                <>
                                    <div
                                        className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-2xl font-bold text-white mb-4"
                                        style={{ backgroundColor: character.avatarColor }}
                                    >
                                        {character.name.slice(0, 2).toUpperCase()}
                                    </div>
                                    <h2 className="text-lg font-semibold text-zinc-100 mb-2">{character.name}</h2>
                                    {character.description && (
                                        <p className="text-zinc-400 text-sm mb-4">{character.description}</p>
                                    )}
                                    {character.systemPrompt && (
                                        <p className="text-zinc-600 text-xs italic">
                                            &ldquo;{character.systemPrompt.slice(0, 120)}
                                            {character.systemPrompt.length > 120 ? '…' : ''}&rdquo;
                                        </p>
                                    )}
                                </>
                            ) : (
                                <>
                                    <div className="w-12 h-12 rounded-full bg-indigo-600/20 mx-auto flex items-center justify-center mb-4">
                                        <span className="text-2xl">💬</span>
                                    </div>
                                    <h2 className="text-lg font-semibold text-zinc-100 mb-2">Start a conversation</h2>
                                    <p className="text-zinc-500 text-sm">
                                        Send a message below. Use the provider/model selectors above to choose which AI to use.
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        {chat.messages.map((msg, idx) => (
                            <MessageItem
                                key={msg.id}
                                message={msg}
                                isLast={idx === chat.messages.length - 1}
                                onEdit={
                                    msg.role === 'user'
                                        ? (content) => handleEditAndResend(msg.id, content)
                                        : undefined
                                }
                                onDelete={() => store.deleteMessage(chat.id, msg.id)}
                                onRegenerate={
                                    msg.role === 'assistant' && idx === chat.messages.length - 1
                                        ? regenerate
                                        : undefined
                                }
                                isStreaming={isStreaming && idx === chat.messages.length - 1}
                            />
                        ))}
                        <div ref={endRef} />
                    </>
                )}
            </div>

            <Composer
                chatId={chat.id}
                isStreaming={isStreaming}
                onSend={handleSend}
                onStop={stopGeneration}
                characterId={chat.characterId}
            />
        </div>
    );
}
