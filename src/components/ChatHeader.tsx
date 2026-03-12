// ============================================================
// ChatHeader – provider/model indicator + controls
// ============================================================
'use client';
import { useState } from 'react';
import {
    MenuIcon,
    ChevronDownIcon,
    Trash2Icon,
    DownloadIcon,
} from 'lucide-react';
import { useAppStore, useSettings } from '@/lib/store';
import { Chat, ProviderId } from '@/types';
import { PROVIDER_REGISTRY, ALL_PROVIDERS } from '@/lib/providers/registry';
import { cn } from '@/lib/utils';
import { exportData } from '@/lib/storage';

interface ChatHeaderProps {
    chat: Chat;
    onToggleSidebar: () => void;
}

export function ChatHeader({ chat, onToggleSidebar }: ChatHeaderProps) {
    const store = useAppStore();
    const settings = useSettings();
    const [providerOpen, setProviderOpen] = useState(false);
    const [modelOpen, setModelOpen] = useState(false);

    const effectiveProvider = (chat.provider ?? settings.activeProvider) as ProviderId;
    const providerInfo = PROVIDER_REGISTRY[effectiveProvider];
    const effectiveModel =
        chat.model ?? settings.providers[effectiveProvider]?.model ?? providerInfo.defaultModel;

    const handleProviderChange = (pid: ProviderId) => {
        store.updateSettings({ activeProvider: pid });
        setProviderOpen(false);
        setModelOpen(false);
    };

    const handleModelChange = (model: string) => {
        store.updateProviderSettings(effectiveProvider, { model });
        setModelOpen(false);
    };

    const handleExport = () => {
        const json = exportData();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `modelchat-export-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <header className="flex items-center gap-3 px-4 py-3 border-b border-white/5 bg-zinc-950/80 backdrop-blur-sm z-10">
            {/* Sidebar toggle */}
            <button
                onClick={onToggleSidebar}
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            >
                <MenuIcon className="w-4 h-4" />
            </button>

            {/* Chat title */}
            <span className="text-sm font-medium text-zinc-200 flex-1 truncate">
                {chat.title}
            </span>

            {/* Provider picker */}
            <div className="relative">
                <button
                    onClick={() => { setProviderOpen(!providerOpen); setModelOpen(false); }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 transition-colors"
                >
                    <span>{providerInfo.label}</span>
                    <ChevronDownIcon className="w-3 h-3 text-zinc-500" />
                </button>
                {providerOpen && (
                    <div className="absolute right-0 top-full mt-1 w-44 bg-zinc-800 border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
                        {ALL_PROVIDERS.map((pid) => {
                            const info = PROVIDER_REGISTRY[pid];
                            const hasKey = !!settings.providers[pid]?.apiKey;
                            return (
                                <button
                                    key={pid}
                                    onClick={() => handleProviderChange(pid)}
                                    className={cn(
                                        'w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between',
                                        pid === effectiveProvider
                                            ? 'bg-indigo-600/20 text-indigo-300'
                                            : 'text-zinc-300 hover:bg-white/5',
                                    )}
                                >
                                    <span>{info.label}</span>
                                    {!hasKey && <span className="text-zinc-600 text-[10px]">no key</span>}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Model picker */}
            <div className="relative">
                <button
                    onClick={() => { setModelOpen(!modelOpen); setProviderOpen(false); }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 transition-colors max-w-[160px]"
                >
                    <span className="truncate">{effectiveModel}</span>
                    <ChevronDownIcon className="w-3 h-3 text-zinc-500 shrink-0" />
                </button>
                {modelOpen && (
                    <div className="absolute right-0 top-full mt-1 w-56 bg-zinc-800 border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden max-h-64 overflow-y-auto">
                        {providerInfo.models.map((m) => (
                            <button
                                key={m.id}
                                onClick={() => handleModelChange(m.id)}
                                className={cn(
                                    'w-full text-left px-3 py-2 text-xs transition-colors',
                                    m.id === effectiveModel
                                        ? 'bg-indigo-600/20 text-indigo-300'
                                        : 'text-zinc-300 hover:bg-white/5',
                                )}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Export */}
            <button
                onClick={handleExport}
                title="Export chats"
                className="p-2 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors"
            >
                <DownloadIcon className="w-4 h-4" />
            </button>

            {/* Delete chat */}
            <button
                onClick={() => {
                    if (confirm('Delete this chat?')) store.deleteChat(chat.id);
                }}
                title="Delete chat"
                className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
                <Trash2Icon className="w-4 h-4" />
            </button>
        </header>
    );
}
