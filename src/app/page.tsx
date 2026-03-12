// ============================================================
// Main App Page – client component with full layout
// ============================================================
'use client';
import { useEffect, useState } from 'react';
import { useAppStore, useUI } from '@/lib/store';
import { Sidebar } from '@/components/Sidebar';
import { ChatPanel } from '@/components/ChatPanel';
import { SettingsModal } from '@/components/SettingsModal';
import { CharacterModal } from '@/components/CharacterModal';
import { cn } from '@/lib/utils';

export default function HomePage() {
  const store = useAppStore();
  const ui = useUI();
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on first render
  useEffect(() => {
    store.hydrate();
    // Use requestAnimationFrame or just ignore the linter if it's overzealous, 
    // but setting it in a separate effect or after other logic can help.
    // Defer to avoid linter warning and potential performance hit during hydration
    requestAnimationFrame(() => setHydrated(true));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .catch((err) => console.warn('SW registration failed:', err));
    }
  }, [store]);

  if (!hydrated) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-950">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  const activeChat = store.chats.find((c) => c.id === ui.activeChatId) ?? null;

  const handleSelectChat = (id: string) => {
    store.setActiveChat(id);
    store.setSidebarOpen(false);
  };

  const handleStartChatWithCharacter = (chatId: string) => {
    store.setActiveChat(chatId);
  };

  return (
    <div className="h-screen flex overflow-hidden bg-zinc-950">
      {/* Sidebar backdrop (mobile) */}
      {ui.sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => store.setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-72 transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0 md:flex-shrink-0',
          ui.sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <Sidebar
          onSelectChat={handleSelectChat}
          onOpenSettings={() => store.setSettingsOpen(true)}
          onOpenCharacters={() => store.setCharacterModal(true)}
        />
      </div>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {activeChat ? (
          <ChatPanel
            chat={activeChat}
            onToggleSidebar={() => store.setSidebarOpen(!ui.sidebarOpen)}
          />
        ) : (
          <WelcomeScreen
            onNewChat={() => {
              const chat = store.createChat();
              store.setActiveChat(chat.id);
            }}
            onOpenSettings={() => store.setSettingsOpen(true)}
            onOpenCharacters={() => store.setCharacterModal(true)}
            onToggleSidebar={() => store.setSidebarOpen(!ui.sidebarOpen)}
          />
        )}
      </main>

      {/* Modals */}
      {ui.settingsOpen && (
        <SettingsModal onClose={() => store.setSettingsOpen(false)} />
      )}
      {ui.characterModalOpen && (
        <CharacterModal
          editId={ui.editingCharacterId}
          onClose={() => store.setCharacterModal(false)}
          onStartChat={handleStartChatWithCharacter}
        />
      )}
    </div>
  );
}

function WelcomeScreen({
  onNewChat,
  onOpenSettings,
  onOpenCharacters,
  onToggleSidebar,
}: {
  onNewChat: () => void;
  onOpenSettings: () => void;
  onOpenCharacters: () => void;
  onToggleSidebar: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors md:hidden"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <span className="font-semibold text-zinc-200">ModelChat</span>
      </header>

      {/* Welcome content */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 mx-auto flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Welcome to ModelChat</h1>
          <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
            A minimal multi-provider AI chat. Bring your own API keys for OpenAI, Anthropic,
            Google Gemini, Perplexity, or OpenRouter.
          </p>
          <div className="flex flex-col gap-3 items-center">
            <button
              onClick={onNewChat}
              className="w-full max-w-xs px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors"
            >
              Start a New Chat
            </button>
            <button
              onClick={onOpenSettings}
              className="w-full max-w-xs px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-sm transition-colors"
            >
              Add API Keys →
            </button>
            <button
              onClick={onOpenCharacters}
              className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
            >
              Create a Character
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
