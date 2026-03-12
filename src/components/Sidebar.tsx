// ============================================================
// Sidebar Component
// ============================================================
'use client';
import { useState, useRef } from 'react';
import {
    PlusIcon,
    MessageSquareIcon,
    Settings2Icon,
    Trash2Icon,
    PencilIcon,
    ChevronLeftIcon,
    UserCircle2Icon,
    CheckIcon,
    XIcon,
    CopyIcon,
} from 'lucide-react';
import { useAppStore, useChats, useUI } from '@/lib/store';
import { Chat } from '@/types';
import { cn } from '@/lib/utils';

interface SidebarProps {
    onSelectChat: (id: string) => void;
    onOpenSettings: () => void;
    onOpenCharacters: () => void;
}

function ChatItem({
    chat,
    isActive,
    onSelect,
}: {
    chat: Chat;
    isActive: boolean;
    onSelect: () => void;
}) {
    const store = useAppStore();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(chat.title);
    const inputRef = useRef<HTMLInputElement>(null);

    const startEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        setDraft(chat.title);
        setEditing(true);
        setTimeout(() => inputRef.current?.focus(), 10);
    };

    const commitEdit = () => {
        store.renameChat(chat.id, draft.trim() || 'Untitled');
        setEditing(false);
    };

    const cancelEdit = () => {
        setDraft(chat.title);
        setEditing(false);
    };

    return (
        <div
            className={cn(
                'group relative flex items-center gap-2 rounded-lg px-3 py-2 cursor-pointer text-sm transition-colors',
                isActive
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200',
            )}
            onClick={onSelect}
        >
            <MessageSquareIcon className="w-4 h-4 shrink-0 opacity-60" />
            <div className="flex-1 min-w-0">
                {editing ? (
                    <input
                        ref={inputRef}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') cancelEdit();
                        }}
                        onBlur={commitEdit}
                        className="w-full bg-transparent border-none outline-none text-white"
                        onClick={(e) => e.stopPropagation()}
                    />
                ) : (
                    <span className="block truncate">{chat.title}</span>
                )}
            </div>

            {/* Action buttons */}
            {!editing && (
                <div className="hidden group-hover:flex items-center gap-1 shrink-0">
                    <button
                        onClick={startEdit}
                        title="Rename"
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
                    >
                        <PencilIcon className="w-3 h-3" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            store.duplicateChat(chat.id);
                        }}
                        title="Duplicate"
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
                    >
                        <CopyIcon className="w-3 h-3" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Delete this chat?')) store.deleteChat(chat.id);
                        }}
                        title="Delete"
                        className="p-1 rounded hover:bg-red-500/20 text-zinc-400 hover:text-red-400"
                    >
                        <Trash2Icon className="w-3 h-3" />
                    </button>
                </div>
            )}

            {editing && (
                <div className="flex items-center gap-1 shrink-0">
                    <button
                        onClick={(e) => { e.stopPropagation(); commitEdit(); }}
                        className="p-1 rounded hover:bg-white/10 text-green-400"
                    >
                        <CheckIcon className="w-3 h-3" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); cancelEdit(); }}
                        className="p-1 rounded hover:bg-white/10 text-zinc-400"
                    >
                        <XIcon className="w-3 h-3" />
                    </button>
                </div>
            )}
        </div>
    );
}

export function Sidebar({ onSelectChat, onOpenSettings, onOpenCharacters }: SidebarProps) {
    const chats = useChats();
    const ui = useUI();
    const store = useAppStore();

    const handleNewChat = () => {
        const chat = store.createChat();
        onSelectChat(chat.id);
    };

    return (
        <aside className="flex flex-col h-full bg-zinc-900 border-r border-white/5">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-white/5">
                <span className="font-semibold text-white tracking-tight text-sm">ModelChat</span>
                <button
                    onClick={() => store.setSidebarOpen(false)}
                    className="md:hidden p-1 rounded text-zinc-400 hover:text-white hover:bg-white/10"
                >
                    <ChevronLeftIcon className="w-4 h-4" />
                </button>
            </div>

            {/* New Chat Button */}
            <div className="px-3 py-3">
                <button
                    onClick={handleNewChat}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
                >
                    <PlusIcon className="w-4 h-4" />
                    New Chat
                </button>
            </div>

            {/* Chat list */}
            <div className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5 scrollbar-thin">
                {chats.length === 0 ? (
                    <p className="text-zinc-600 text-xs px-3 py-4">No chats yet. Start one!</p>
                ) : (
                    chats.map((chat) => (
                        <ChatItem
                            key={chat.id}
                            chat={chat}
                            isActive={chat.id === ui.activeChatId}
                            onSelect={() => {
                                store.setActiveChat(chat.id);
                                onSelectChat(chat.id);
                                store.setSidebarOpen(false);
                            }}
                        />
                    ))
                )}
            </div>

            {/* Bottom actions */}
            <div className="border-t border-white/5 px-3 py-3 space-y-1">
                <button
                    onClick={onOpenCharacters}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-400 hover:bg-white/5 hover:text-zinc-200 text-sm transition-colors"
                >
                    <UserCircle2Icon className="w-4 h-4" />
                    Characters
                </button>
                <button
                    onClick={onOpenSettings}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-400 hover:bg-white/5 hover:text-zinc-200 text-sm transition-colors"
                >
                    <Settings2Icon className="w-4 h-4" />
                    Settings
                </button>
            </div>
        </aside>
    );
}
