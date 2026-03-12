// ============================================================
// localStorage Storage Utilities
// ============================================================
import { Chat, Character, AppSettings, ProviderId, ProviderSettingsMap } from '@/types';
import { PROVIDER_REGISTRY, ALL_PROVIDERS } from '@/lib/providers/registry';

const KEYS = {
    CHATS: 'mc_chats',
    CHARACTERS: 'mc_characters',
    SETTINGS: 'mc_settings',
    ACTIVE_CHAT: 'mc_active_chat',
} as const;

// ── Generic helpers ───────────────────────────────────────────
function load<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

function save<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        console.error('localStorage write failed:', key);
    }
}

// ── Default settings ──────────────────────────────────────────
function buildDefaultProviders(): ProviderSettingsMap {
    const map = {} as ProviderSettingsMap;
    for (const id of ALL_PROVIDERS) {
        const info = PROVIDER_REGISTRY[id];
        map[id] = {
            apiKey: '',
            baseUrl: info.defaultBaseUrl ?? '',
            model: info.defaultModel,
            enabled: false,
        };
    }
    return map;
}

export const DEFAULT_SETTINGS: AppSettings = {
    activeProvider: 'openai' as ProviderId,
    providers: buildDefaultProviders(),
    soundEnabled: true,
    sendSoundEnabled: true,
    browserNotificationsEnabled: false,
    theme: 'dark',
};

// ── Chats ─────────────────────────────────────────────────────
export function loadChats(): Chat[] {
    return load<Chat[]>(KEYS.CHATS, []);
}

export function saveChats(chats: Chat[]): void {
    save(KEYS.CHATS, chats);
}

// ── Characters ────────────────────────────────────────────────
export function loadCharacters(): Character[] {
    return load<Character[]>(KEYS.CHARACTERS, []);
}

export function saveCharacters(chars: Character[]): void {
    save(KEYS.CHARACTERS, chars);
}

// ── Settings ──────────────────────────────────────────────────
export function loadSettings(): AppSettings {
    const saved = load<Partial<AppSettings>>(KEYS.SETTINGS, {});
    // Deep merge providers to handle new providers added in updates
    const providers = buildDefaultProviders();
    if (saved.providers) {
        for (const id of ALL_PROVIDERS) {
            if (saved.providers[id]) {
                providers[id] = { ...providers[id], ...saved.providers[id] };
            }
        }
    }
    return { ...DEFAULT_SETTINGS, ...saved, providers };
}

export function saveSettings(settings: AppSettings): void {
    save(KEYS.SETTINGS, settings);
}

// ── Active chat ID ────────────────────────────────────────────
export function loadActiveChatId(): string | null {
    return load<string | null>(KEYS.ACTIVE_CHAT, null);
}

export function saveActiveChatId(id: string | null): void {
    save(KEYS.ACTIVE_CHAT, id);
}

// ── Clear all data ────────────────────────────────────────────
export function clearAllData(): void {
    if (typeof window === 'undefined') return;
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

// ── Export/Import ─────────────────────────────────────────────
export function exportData(): string {
    const data = {
        chats: loadChats(),
        characters: loadCharacters(),
        exportedAt: Date.now(),
        version: 1,
    };
    return JSON.stringify(data, null, 2);
}

export function importData(json: string): { chats: Chat[]; characters: Character[] } {
    try {
        const data = JSON.parse(json);

        // Simple validation
        if (!data || typeof data !== 'object') {
            throw new Error('Invalid JSON data structure');
        }

        const chats = Array.isArray(data.chats) ? data.chats : [];
        const characters = Array.isArray(data.characters) ? data.characters : [];

        // Basic item validation (ensure id exists)
        const validChats = chats.filter((c: Chat) => typeof c.id === 'string');
        const validCharacters = characters.filter((c: Character) => typeof c.id === 'string');

        return {
            chats: validChats,
            characters: validCharacters
        };
    } catch (e) {
        console.error('Import failed:', e);
        throw e;
    }
}

