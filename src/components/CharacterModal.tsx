// ============================================================
// Character Modal – create / edit / delete characters
// ============================================================
'use client';
import { useState } from 'react';
import { XIcon, Trash2Icon } from 'lucide-react';
import { useAppStore, useCharacters } from '@/lib/store';
import { Character } from '@/types';
import { cn } from '@/lib/utils';
import { ALL_PROVIDERS } from '@/lib/providers/registry';
import { PROVIDER_REGISTRY } from '@/lib/providers/registry';

interface CharacterModalProps {
    editId?: string | null;
    onClose: () => void;
    onStartChat: (characterId: string) => void;
}

const AVATAR_COLORS = [
    '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
    '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6',
];

const INITIALS_FROM_NAME = (name: string) =>
    name
        .trim()
        .split(' ')
        .map((w) => w[0]?.toUpperCase() ?? '')
        .slice(0, 2)
        .join('');

function CharacterCard({
    character,
    onEdit,
    onChat,
    onDelete,
}: {
    character: Character;
    onEdit: () => void;
    onChat: () => void;
    onDelete: () => void;
}) {
    return (
        <div className="flex items-start gap-3 p-3 rounded-xl bg-zinc-800/60 border border-white/5 hover:border-white/10 transition-colors">
            <div
                className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-sm font-bold text-white"
                style={{ backgroundColor: character.avatarColor || '#6366f1' }}
            >
                {INITIALS_FROM_NAME(character.name)}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-200 truncate">{character.name}</p>
                {character.description && (
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{character.description}</p>
                )}
                <p className="text-xs text-zinc-600 mt-1 truncate">
                    {character.systemPrompt.slice(0, 80)}{character.systemPrompt.length > 80 ? '…' : ''}
                </p>
            </div>
            <div className="flex gap-1 shrink-0">
                <button
                    onClick={onChat}
                    className="px-2.5 py-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                >
                    Chat
                </button>
                <button
                    onClick={onEdit}
                    className="px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-white/5 transition-colors"
                >
                    Edit
                </button>
                <button
                    onClick={onDelete}
                    className="p-1 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                    <Trash2Icon className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    );
}

function CharacterForm({
    initial,
    onSave,
    onCancel,
}: {
    initial?: Partial<Character>;
    onSave: (data: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>) => void;
    onCancel: () => void;
}) {
    const [name, setName] = useState(initial?.name ?? '');
    const [description, setDescription] = useState(initial?.description ?? '');
    const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt ?? '');
    const [avatarColor, setAvatarColor] = useState(initial?.avatarColor ?? AVATAR_COLORS[0]);
    const [temperature, setTemperature] = useState<string>(
        String(initial?.temperature ?? 1),
    );
    const [provider, setProvider] = useState<string>(initial?.provider ?? '');
    const [model, setModel] = useState<string>(initial?.model ?? '');

    const handleSave = () => {
        if (!name.trim()) return;
        onSave({
            name: name.trim(),
            description: description.trim() || undefined,
            systemPrompt: systemPrompt.trim(),
            avatarColor,
            temperature: parseFloat(temperature) || 1,
            provider: (provider as Character['provider']) || undefined,
            model: model.trim() || undefined,
        });
    };

    return (
        <div className="space-y-4">
            {/* Avatar color */}
            <div>
                <label className="text-xs text-zinc-500 block mb-2">Avatar Color</label>
                <div className="flex gap-2">
                    {AVATAR_COLORS.map((c) => (
                        <button
                            key={c}
                            onClick={() => setAvatarColor(c)}
                            className={cn(
                                'w-7 h-7 rounded-full ring-2 ring-offset-2 ring-offset-zinc-900 transition-transform hover:scale-110',
                                avatarColor === c ? 'ring-white' : 'ring-transparent',
                            )}
                            style={{ backgroundColor: c }}
                        />
                    ))}
                    <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: avatarColor }}
                    >
                        {INITIALS_FROM_NAME(name || 'A')}
                    </div>
                </div>
            </div>

            <div>
                <label className="text-xs text-zinc-500 block mb-1">Name *</label>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Character name"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                />
            </div>

            <div>
                <label className="text-xs text-zinc-500 block mb-1">Description</label>
                <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief description (optional)"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                />
            </div>

            <div>
                <label className="text-xs text-zinc-500 block mb-1">System Prompt</label>
                <textarea
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    placeholder="You are…"
                    rows={5}
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 resize-none"
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs text-zinc-500 block mb-1">Temperature (0–2)</label>
                    <input
                        type="number"
                        value={temperature}
                        onChange={(e) => setTemperature(e.target.value)}
                        min={0}
                        max={2}
                        step={0.1}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
                    />
                </div>
                <div>
                    <label className="text-xs text-zinc-500 block mb-1">Provider Override</label>
                    <select
                        value={provider}
                        onChange={(e) => setProvider(e.target.value)}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
                    >
                        <option value="">Default</option>
                        {ALL_PROVIDERS.map((pid) => (
                            <option key={pid} value={pid}>{PROVIDER_REGISTRY[pid].label}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div>
                <label className="text-xs text-zinc-500 block mb-1">Model Override</label>
                <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Default model (leave blank for provider default)"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                />
            </div>

            <div className="flex gap-3 pt-2">
                <button
                    onClick={handleSave}
                    disabled={!name.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm rounded-lg transition-colors"
                >
                    Save Character
                </button>
                <button
                    onClick={onCancel}
                    className="px-4 py-2 text-zinc-400 hover:text-zinc-200 text-sm transition-colors"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
}

export function CharacterModal({ editId, onClose, onStartChat }: CharacterModalProps) {
    const store = useAppStore();
    const characters = useCharacters();
    const [creating, setCreating] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(editId ?? null);

    const editingChar = editingId ? characters.find((c) => c.id === editingId) : null;

    const handleSaveNew = (data: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>) => {
        const char = store.createCharacter(data);
        setCreating(false);
    };

    const handleSaveEdit = (data: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>) => {
        if (!editingId) return;
        store.updateCharacter(editingId, data);
        setEditingId(null);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 shrink-0">
                    <h2 className="text-base font-semibold text-white">
                        {creating ? 'New Character' : editingChar ? 'Edit Character' : 'Characters'}
                    </h2>
                    <div className="flex items-center gap-2">
                        {!creating && !editingId && (
                            <button
                                onClick={() => setCreating(true)}
                                className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                            >
                                + New
                            </button>
                        )}
                        <button onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5">
                            <XIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-4">
                    {creating && (
                        <CharacterForm
                            onSave={handleSaveNew}
                            onCancel={() => setCreating(false)}
                        />
                    )}
                    {editingId && editingChar && (
                        <CharacterForm
                            initial={editingChar}
                            onSave={handleSaveEdit}
                            onCancel={() => setEditingId(null)}
                        />
                    )}
                    {!creating && !editingId && (
                        <div className="space-y-2">
                            {characters.length === 0 ? (
                                <p className="text-zinc-500 text-sm text-center py-8">
                                    No characters yet. Create one to get started!
                                </p>
                            ) : (
                                characters.map((c) => (
                                    <CharacterCard
                                        key={c.id}
                                        character={c}
                                        onEdit={() => setEditingId(c.id)}
                                        onChat={() => {
                                            const chat = store.createChat(c.id);
                                            onStartChat(chat.id);
                                            onClose();
                                        }}
                                        onDelete={() => {
                                            if (confirm(`Delete character "${c.name}"?`)) {
                                                store.deleteCharacter(c.id);
                                            }
                                        }}
                                    />
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
