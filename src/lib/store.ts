// ============================================================
// App Store (Zustand) – chats, characters, settings, UI state
// ============================================================
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { subscribeWithSelector } from 'zustand/middleware';
import {
    Chat,
    Character,
    AppSettings,
    Message,
    ProviderId,
} from '@/types';
import {
    loadChats,
    saveChats,
    loadCharacters,
    saveCharacters,
    loadSettings,
    saveSettings,
    loadActiveChatId,
    saveActiveChatId,
} from '@/lib/storage';
import { nanoid } from 'nanoid';

// ── UI State ───────────────────────────────────────────────────
interface UIState {
    sidebarOpen: boolean;
    settingsOpen: boolean;
    characterModalOpen: boolean;
    editingCharacterId: string | null;
    activeChatId: string | null;
}

// ── Main Store Interface ───────────────────────────────────────
interface AppStore {
    // Data
    chats: Chat[];
    characters: Character[];
    settings: AppSettings;
    // UI
    ui: UIState;

    // ── Chat actions ──────────────────────────────────────────
    createChat: (characterId?: string) => Chat;
    deleteChat: (id: string) => void;
    renameChat: (id: string, title: string) => void;
    setActiveChat: (id: string | null) => void;
    duplicateChat: (id: string) => Chat;
    addMessage: (chatId: string, msg: Message) => void;
    updateMessage: (chatId: string, msgId: string, patch: Partial<Message>) => void;
    deleteMessage: (chatId: string, msgId: string) => void;
    clearMessages: (chatId: string) => void;
    importChats: (chats: Chat[]) => void;

    // ── Character actions ─────────────────────────────────────
    createCharacter: (data: Omit<Character, 'id' | 'createdAt' | 'updatedAt'>) => Character;
    updateCharacter: (id: string, data: Partial<Character>) => void;
    deleteCharacter: (id: string) => void;
    importCharacters: (chars: Character[]) => void;

    // ── Settings actions ──────────────────────────────────────
    updateSettings: (patch: Partial<AppSettings>) => void;
    updateProviderSettings: (
        id: ProviderId,
        patch: Partial<AppSettings['providers'][ProviderId]>,
    ) => void;

    // ── UI actions ────────────────────────────────────────────
    setSidebarOpen: (open: boolean) => void;
    setSettingsOpen: (open: boolean) => void;
    setCharacterModal: (open: boolean, editId?: string | null) => void;

    // ── Hydrate from localStorage ─────────────────────────────
    hydrate: () => void;
}

function autoTitle(messages: Pick<Message, 'content' | 'role'>[]): string {
    const first = messages.find((m) => m.role === 'user');
    if (!first) return 'New Chat';
    const text = first.content.trim();
    return text.length > 48 ? text.slice(0, 48) + '…' : text;
}

export const useAppStore = create<AppStore>()(
    subscribeWithSelector(
        immer((set, get) => ({
            chats: [],
            characters: [],
            settings: loadSettings(),
            ui: {
                sidebarOpen: false,
                settingsOpen: false,
                characterModalOpen: false,
                editingCharacterId: null,
                activeChatId: null,
            },

            // ── Chat actions ────────────────────────────────────────
            createChat: (characterId) => {
                const chat: Chat = {
                    id: nanoid(),
                    title: 'New Chat',
                    characterId,
                    messages: [],
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                };
                set((s) => {
                    s.chats.unshift(chat);
                    s.ui.activeChatId = chat.id;
                });
                saveChats(get().chats);
                saveActiveChatId(chat.id);
                return chat;
            },

            deleteChat: (id) => {
                set((s) => {
                    s.chats = s.chats.filter((c) => c.id !== id);
                    if (s.ui.activeChatId === id) {
                        s.ui.activeChatId = s.chats[0]?.id ?? null;
                    }
                });
                saveChats(get().chats);
                saveActiveChatId(get().ui.activeChatId);
            },

            renameChat: (id, title) => {
                set((s) => {
                    const chat = s.chats.find((c) => c.id === id);
                    if (chat) {
                        chat.title = title || 'Untitled';
                        chat.updatedAt = Date.now();
                    }
                });
                saveChats(get().chats);
            },

            setActiveChat: (id) => {
                set((s) => { s.ui.activeChatId = id; });
                saveActiveChatId(id);
            },

            duplicateChat: (id) => {
                const src = get().chats.find((c) => c.id === id);
                if (!src) throw new Error('Chat not found');
                const copy: Chat = {
                    ...src,
                    id: nanoid(),
                    title: src.title + ' (copy)',
                    messages: src.messages.map((m) => ({ ...m, id: nanoid() })),
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                };
                set((s) => {
                    const idx = s.chats.findIndex((c) => c.id === id);
                    s.chats.splice(idx + 1, 0, copy);
                    s.ui.activeChatId = copy.id;
                });
                saveChats(get().chats);
                saveActiveChatId(copy.id);
                return copy;
            },

            addMessage: (chatId, msg) => {
                set((s) => {
                    const chat = s.chats.find((c) => c.id === chatId);
                    if (!chat) return;
                    chat.messages.push(msg);
                    chat.updatedAt = Date.now();
                    // Auto-title after first user message
                    if (chat.title === 'New Chat' && msg.role === 'user') {
                        chat.title = autoTitle(chat.messages);
                    }
                });
                saveChats(get().chats);
            },

            updateMessage: (chatId, msgId, patch) => {
                set((s) => {
                    const chat = s.chats.find((c) => c.id === chatId);
                    if (!chat) return;
                    const msg = chat.messages.find((m) => m.id === msgId);
                    if (msg) Object.assign(msg, patch);
                    chat.updatedAt = Date.now();
                });
                saveChats(get().chats);
            },

            deleteMessage: (chatId, msgId) => {
                set((s) => {
                    const chat = s.chats.find((c) => c.id === chatId);
                    if (chat) {
                        chat.messages = chat.messages.filter((m) => m.id !== msgId);
                        chat.updatedAt = Date.now();
                    }
                });
                saveChats(get().chats);
            },

            clearMessages: (chatId) => {
                set((s) => {
                    const chat = s.chats.find((c) => c.id === chatId);
                    if (chat) {
                        chat.messages = [];
                        chat.updatedAt = Date.now();
                    }
                });
                saveChats(get().chats);
            },

            importChats: (chats) => {
                set((s) => {
                    // Merge by ID – avoid duplicates
                    const existingIds = new Set(s.chats.map((c) => c.id));
                    for (const c of chats) {
                        if (!existingIds.has(c.id)) s.chats.push(c);
                    }
                });
                saveChats(get().chats);
            },

            // ── Character actions ───────────────────────────────────
            createCharacter: (data) => {
                const char: Character = {
                    ...data,
                    id: nanoid(),
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                };
                set((s) => { s.characters.push(char); });
                saveCharacters(get().characters);
                return char;
            },

            updateCharacter: (id, data) => {
                set((s) => {
                    const c = s.characters.find((x) => x.id === id);
                    if (c) Object.assign(c, { ...data, updatedAt: Date.now() });
                });
                saveCharacters(get().characters);
            },

            deleteCharacter: (id) => {
                set((s) => { s.characters = s.characters.filter((c) => c.id !== id); });
                saveCharacters(get().characters);
            },

            importCharacters: (chars) => {
                set((s) => {
                    const existingIds = new Set(s.characters.map((c) => c.id));
                    for (const c of chars) {
                        if (!existingIds.has(c.id)) s.characters.push(c);
                    }
                });
                saveCharacters(get().characters);
            },

            // ── Settings actions ────────────────────────────────────
            updateSettings: (patch) => {
                set((s) => { Object.assign(s.settings, patch); });
                saveSettings(get().settings);
            },

            updateProviderSettings: (id, patch) => {
                set((s) => {
                    Object.assign(s.settings.providers[id], patch);
                });
                saveSettings(get().settings);
            },

            // ── UI actions ──────────────────────────────────────────
            setSidebarOpen: (open) => set((s) => { s.ui.sidebarOpen = open; }),
            setSettingsOpen: (open) => set((s) => { s.ui.settingsOpen = open; }),
            setCharacterModal: (open, editId = null) =>
                set((s) => {
                    s.ui.characterModalOpen = open;
                    s.ui.editingCharacterId = editId ?? null;
                }),

            // ── Hydrate ─────────────────────────────────────────────
            hydrate: () => {
                const chats = loadChats();
                const characters = loadCharacters();
                const settings = loadSettings();
                const activeChatId = loadActiveChatId();
                set((s) => {
                    s.chats = chats;
                    s.characters = characters;
                    s.settings = settings;
                    s.ui.activeChatId =
                        activeChatId && chats.some((c) => c.id === activeChatId)
                            ? activeChatId
                            : chats[0]?.id ?? null;
                });
            },
        })),
    ),
);

// Convenience selector hooks
export const useChats = () => useAppStore((s) => s.chats);
export const useActiveChat = () => {
    const id = useAppStore((s) => s.ui.activeChatId);
    return useAppStore((s) => s.chats.find((c) => c.id === id) ?? null);
};
export const useCharacters = () => useAppStore((s) => s.characters);
export const useSettings = () => useAppStore((s) => s.settings);
export const useUI = () => useAppStore((s) => s.ui);
