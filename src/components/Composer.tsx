// ============================================================
// Composer – multiline input with send/stop/character select
// ============================================================
'use client';
import { useState, useRef, KeyboardEvent } from 'react';
import { SendIcon, StopCircleIcon, ChevronDownIcon } from 'lucide-react';
import { useAppStore, useSettings, useCharacters } from '@/lib/store';
import { cn } from '@/lib/utils';
import { PROVIDER_REGISTRY } from '@/lib/providers/registry';
import { ProviderId } from '@/types';
import { useSound } from '@/hooks/useSound';

interface ComposerProps {
    chatId: string;
    isStreaming: boolean;
    onSend: (content: string) => void;
    onStop: () => void;
    characterId?: string;
}

export function Composer({ chatId, isStreaming, onSend, onStop, characterId }: ComposerProps) {
    const [text, setText] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const { playSend } = useSound();

    const handleSend = () => {
        const trimmed = text.trim();
        if (!trimmed || isStreaming) return;
        playSend();
        onSend(trimmed);
        setText('');
        // Reset height
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleInput = () => {
        const ta = textareaRef.current;
        if (!ta) return;
        ta.style.height = 'auto';
        ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
    };

    return (
        <div className="border-t border-white/5 bg-zinc-950 px-4 py-4">
            <div className="max-w-3xl mx-auto">
                <div className="relative bg-zinc-800/80 border border-white/10 rounded-2xl focus-within:border-indigo-500/50 transition-colors">
                    <textarea
                        ref={textareaRef}
                        value={text}
                        onChange={(e) => { setText(e.target.value); handleInput(); }}
                        onKeyDown={handleKeyDown}
                        placeholder="Send a message… (Enter to send, Shift+Enter for newline)"
                        rows={1}
                        className="w-full bg-transparent resize-none px-4 pt-3.5 pb-3 pr-14 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none max-h-[200px]"
                    />

                    {/* Send/Stop button */}
                    <div className="absolute right-2 bottom-2">
                        {isStreaming ? (
                            <button
                                onClick={onStop}
                                className="p-2 rounded-xl bg-red-600 hover:bg-red-500 text-white transition-colors"
                                title="Stop generation"
                            >
                                <StopCircleIcon className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                onClick={handleSend}
                                disabled={!text.trim()}
                                className={cn(
                                    'p-2 rounded-xl text-white transition-colors',
                                    text.trim()
                                        ? 'bg-indigo-600 hover:bg-indigo-500'
                                        : 'bg-zinc-700 cursor-not-allowed opacity-50',
                                )}
                                title="Send (Enter)"
                            >
                                <SendIcon className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
                <p className="text-xs text-zinc-700 mt-2 text-center">
                    Keys stored locally in your browser · Never sent to our servers
                </p>
            </div>
        </div>
    );
}
