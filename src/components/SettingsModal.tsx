// ============================================================
// Settings Modal/Drawer
// ============================================================
'use client';
import { useState, useRef } from 'react';
import {
    XIcon,
    EyeIcon,
    EyeOffIcon,
    AlertCircleIcon,
    TrashIcon,
    UploadIcon,
    DownloadIcon,
} from 'lucide-react';
import { useAppStore, useSettings } from '@/lib/store';
import { ProviderId } from '@/types';
import { PROVIDER_REGISTRY, ALL_PROVIDERS } from '@/lib/providers/registry';
import { maskApiKey, cn } from '@/lib/utils';
import { clearAllData, importData, exportData } from '@/lib/storage';

interface SettingsModalProps {
    onClose: () => void;
}

function ProviderCard({ providerId }: { providerId: ProviderId }) {
    const store = useAppStore();
    const settings = useSettings();
    const ps = settings.providers[providerId];
    const info = PROVIDER_REGISTRY[providerId];
    const [showKey, setShowKey] = useState(false);
    const [testResult, setTestResult] = useState<string | null>(null);
    const [testing, setTesting] = useState(false);

    const update = (patch: Partial<typeof ps>) =>
        store.updateProviderSettings(providerId, patch);

    const testConnection = async () => {
        if (!ps.apiKey) { setTestResult('❌ No API key set'); return; }
        setTesting(true);
        setTestResult(null);
        try {
            const resp = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: providerId,
                    model: ps.model,
                    apiKey: ps.apiKey,
                    baseUrl: ps.baseUrl || undefined,
                    messages: [{ role: 'user', content: 'Reply with just the word "ok".' }],
                    temperature: 0,
                }),
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const reader = resp.body!.getReader();
            await reader.read();
            reader.cancel();
            setTestResult('✅ Connection successful');
        } catch (e) {
            setTestResult(`❌ ${(e as Error).message}`);
        } finally {
            setTesting(false);
        }
    };

    return (
        <div className="rounded-xl bg-zinc-800/60 border border-white/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-200">{info.label}</h3>
                <span className="text-xs text-zinc-600 truncate max-w-[120px]">{ps.model}</span>
            </div>

            {/* API Key */}
            <div>
                <label className="text-xs text-zinc-500 block mb-1">API Key</label>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <input
                            type={showKey ? 'text' : 'password'}
                            value={ps.apiKey}
                            onChange={(e) => update({ apiKey: e.target.value })}
                            placeholder="Enter your API key…"
                            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 pr-10"
                        />
                        <button
                            type="button"
                            onClick={() => setShowKey(!showKey)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                        >
                            {showKey ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                        </button>
                    </div>
                    <button
                        onClick={testConnection}
                        disabled={testing || !ps.apiKey}
                        className="px-3 py-2 text-xs bg-zinc-700 hover:bg-zinc-600 disabled:opacity-40 text-zinc-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                        {testing ? 'Testing…' : 'Test'}
                    </button>
                </div>
                {testResult && <p className="text-xs mt-1 text-zinc-400">{testResult}</p>}
                {ps.apiKey && !showKey && (
                    <p className="text-xs mt-1 text-zinc-600">Saved: {maskApiKey(ps.apiKey)}</p>
                )}
            </div>

            {/* Base URL */}
            {info.requiresBaseUrl && (
                <div>
                    <label className="text-xs text-zinc-500 block mb-1">Base URL</label>
                    <input
                        type="url"
                        value={ps.baseUrl ?? info.defaultBaseUrl ?? ''}
                        onChange={(e) => update({ baseUrl: e.target.value })}
                        placeholder={info.defaultBaseUrl ?? 'https://…'}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                    />
                </div>
            )}

            {/* Model */}
            <div>
                <label className="text-xs text-zinc-500 block mb-1">Model</label>
                <select
                    value={ps.model}
                    onChange={(e) => update({ model: e.target.value })}
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500 mb-2"
                >
                    {info.models.map((m) => (
                        <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                </select>
                <input
                    type="text"
                    value={ps.model}
                    onChange={(e) => update({ model: e.target.value })}
                    placeholder="Or type a custom model ID…"
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                />
            </div>
        </div>
    );
}

function Toggle({
    checked,
    onChange,
    label,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
}) {
    return (
        <label className="flex items-center gap-3 cursor-pointer">
            <button
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={cn(
                    'relative w-10 h-5 rounded-full transition-colors shrink-0',
                    checked ? 'bg-indigo-600' : 'bg-zinc-700',
                )}
            >
                <span
                    className={cn(
                        'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform',
                        checked ? 'translate-x-5' : '',
                    )}
                />
            </button>
            <span className="text-sm text-zinc-300">{label}</span>
        </label>
    );
}

export function SettingsModal({ onClose }: SettingsModalProps) {
    const store = useAppStore();
    const settings = useSettings();
    const fileRef = useRef<HTMLInputElement>(null);
    const [tab, setTab] = useState<'providers' | 'preferences' | 'data'>('providers');

    const handleExport = () => {
        const json = exportData();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `modelchat-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const content = ev.target?.result as string;
                if (!content) throw new Error('File is empty');

                const { chats, characters } = importData(content);

                if (chats.length === 0 && characters.length === 0) {
                    alert('No valid chats or characters found in the file.');
                    return;
                }

                store.importChats(chats);
                store.importCharacters(characters);

                alert(`Successfully imported ${chats.length} chats and ${characters.length} characters.`);

                // Clear the input so the same file can be selected again
                if (fileRef.current) fileRef.current.value = '';
            } catch (err) {
                console.error('Import error:', err);
                alert(`Failed to import: ${(err as Error).message || 'Invalid file format'}`);
            }
        };
        reader.onerror = () => alert('Failed to read file.');
        reader.readAsText(file);
    };

    const tabs = [
        { id: 'providers', label: 'Providers' },
        { id: 'preferences', label: 'Preferences' },
        { id: 'data', label: 'Data' },
    ] as const;

    return (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 shrink-0">
                    <h2 className="text-base font-semibold text-white">Settings</h2>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5"
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex gap-1 px-6 pt-4 shrink-0">
                    {tabs.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id)}
                            className={cn(
                                'px-4 py-1.5 rounded-full text-sm transition-colors',
                                tab === t.id ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200',
                            )}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                    {tab === 'providers' && (
                        <>
                            <div className="flex items-start gap-2 bg-amber-900/20 border border-amber-800/30 rounded-lg p-3">
                                <AlertCircleIcon className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                                <p className="text-xs text-amber-300">
                                    API keys are stored only in your browser&apos;s localStorage on this device.
                                    They are never transmitted to or stored on any server.
                                </p>
                            </div>
                            {ALL_PROVIDERS.map((pid) => (
                                <ProviderCard key={pid} providerId={pid} />
                            ))}
                        </>
                    )}

                    {tab === 'preferences' && (
                        <div className="space-y-6">
                            <div>
                                <label className="text-xs text-zinc-500 block mb-3">Default Provider</label>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {ALL_PROVIDERS.map((pid) => (
                                        <button
                                            key={pid}
                                            onClick={() => store.updateSettings({ activeProvider: pid })}
                                            className={cn(
                                                'px-3 py-2 rounded-lg text-sm border transition-colors',
                                                settings.activeProvider === pid
                                                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                                                    : 'border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200',
                                            )}
                                        >
                                            {PROVIDER_REGISTRY[pid].label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-3">
                                <p className="text-xs text-zinc-500">Sounds</p>
                                <Toggle
                                    checked={settings.soundEnabled}
                                    onChange={(v) => store.updateSettings({ soundEnabled: v })}
                                    label="Receive sound (on assistant reply)"
                                />
                                <Toggle
                                    checked={settings.sendSoundEnabled}
                                    onChange={(v) => store.updateSettings({ sendSoundEnabled: v })}
                                    label="Send sound"
                                />
                            </div>

                            <div className="space-y-3">
                                <p className="text-xs text-zinc-500">Notifications</p>
                                <Toggle
                                    checked={settings.browserNotificationsEnabled}
                                    onChange={async (v) => {
                                        if (v && 'Notification' in window) {
                                            const perm = await Notification.requestPermission();
                                            store.updateSettings({
                                                browserNotificationsEnabled: perm === 'granted',
                                            });
                                        } else {
                                            store.updateSettings({ browserNotificationsEnabled: false });
                                        }
                                    }}
                                    label="Browser notifications when tab is in background"
                                />
                                <p className="text-xs text-zinc-600">
                                    Chrome, Edge, and Firefox on desktop support background notifications.
                                    iOS Safari has limited support.
                                </p>
                            </div>
                        </div>
                    )}

                    {tab === 'data' && (
                        <div className="space-y-4">
                            <div className="rounded-xl bg-zinc-800/60 border border-white/5 p-4 space-y-3">
                                <h3 className="text-sm font-semibold text-zinc-200">Import / Export</h3>
                                <p className="text-xs text-zinc-500">
                                    Export your chats and characters as JSON. Import will merge without overwriting.
                                </p>
                                <div className="flex gap-3 flex-wrap">
                                    <button
                                        onClick={handleExport}
                                        className="flex items-center gap-2 px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-sm text-zinc-200 rounded-lg transition-colors"
                                    >
                                        <DownloadIcon className="w-4 h-4" />
                                        Export JSON
                                    </button>
                                    <button
                                        onClick={() => fileRef.current?.click()}
                                        className="flex items-center gap-2 px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-sm text-zinc-200 rounded-lg transition-colors"
                                    >
                                        <UploadIcon className="w-4 h-4" />
                                        Import JSON
                                    </button>
                                    <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
                                </div>
                            </div>

                            <div className="rounded-xl bg-red-900/20 border border-red-800/30 p-4 space-y-3">
                                <h3 className="text-sm font-semibold text-red-300">Danger Zone</h3>
                                <button
                                    onClick={() => {
                                        if (confirm('Delete ALL chats, characters, and settings? This cannot be undone.')) {
                                            clearAllData();
                                            window.location.reload();
                                        }
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 bg-red-800/40 hover:bg-red-700/50 text-sm text-red-300 rounded-lg transition-colors"
                                >
                                    <TrashIcon className="w-4 h-4" />
                                    Clear All Local Data
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
