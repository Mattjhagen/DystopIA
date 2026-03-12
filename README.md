# ModelChat

A minimal, production-ready multi-provider AI chat app. Bring your own API keys.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm / yarn / pnpm
- API key(s) for at least one supported provider

### Local Development

```bash
cd modelchat
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Add Your API Keys

1. Click **Settings** in the sidebar
2. Select the **Providers** tab
3. Paste your API key for each provider you want to use
4. Keys are stored only in your browser's `localStorage` — never sent to any server

---

## 🔑 Provider API Keys

| Provider | Where to get a key |
|---|---|
| OpenAI | [platform.openai.com](https://platform.openai.com/api-keys) |
| Anthropic | [console.anthropic.com](https://console.anthropic.com/) |
| Google Gemini | [aistudio.google.com](https://aistudio.google.com/app/apikey) |
| Perplexity | [perplexity.ai/settings/api](https://www.perplexity.ai/settings/api) |
| OpenRouter | [openrouter.ai/keys](https://openrouter.ai/keys) |

**Security note:** Keys are stored in `localStorage` on your device. They transit through the app's server-side API route to the provider — never logged or stored server-side.

---

## 🏗 Architecture

```
src/
  app/
    api/chat/route.ts     Edge streaming route
    layout.tsx            PWA metadata, fonts
    page.tsx              Main SPA page
    globals.css
  components/
    Sidebar.tsx           Chat list, nav
    ChatPanel.tsx         Message list + composer
    ChatHeader.tsx        Provider/model picker
    MessageItem.tsx       Markdown, code blocks
    Composer.tsx          Textarea, send/stop
    SettingsModal.tsx     API keys, preferences
    CharacterModal.tsx    Character CRUD
  lib/
    store.ts              Zustand app state
    storage.ts            localStorage CRUD
    utils.ts              Helpers
    providers/
      registry.ts         Provider metadata
      openai.ts           OpenAI adapter
      anthropic.ts        Anthropic adapter
      gemini.ts           Google Gemini adapter
      perplexity.ts       Perplexity adapter
      openrouter.ts       OpenRouter adapter
      index.ts            Dispatcher
  hooks/
    useChat.ts            Streaming + stop + regenerate
    useSound.ts           Audio notifications
  types/
    index.ts              All TypeScript types
public/
  manifest.json           PWA manifest
  sw.js                   Service worker
  icons/                  App icons
  sounds/                 Audio assets
```

---

## ☁️ Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy (from project root)
vercel

# Or connect via GitHub:
# 1. Push to GitHub
# 2. Import project in vercel.com
# 3. No environment variables required (keys stored client-side)
```

**Vercel settings:**
- Framework: Next.js (auto-detected)
- Build command: `npm run build` (default)
- Output directory: `.next` (default)
- No env vars required for MVP

---

## 📱 PWA / Mobile

The app is installable on mobile:

### Android (Chrome)
1. Open in Chrome
2. Tap the three-dot menu → "Add to Home Screen"

### iOS (Safari)
1. Open in Safari
2. Tap the Share button → "Add to Home Screen"

**PWA Limitations:**
- Background push notifications are NOT supported on iOS without native app wrapper
- Service worker notifications require browser permission (desktop Chrome/Firefox works best)
- Audio autoplay requires user interaction first (tap anything before first sound plays)
- Model API calls require internet — the offline shell shows the UI but cannot generate responses

---

## 🔔 Notifications

- **In-app sounds**: Play when a response completes. Toggle in Settings → Preferences
- **Browser notifications**: Available on desktop Chrome/Firefox/Edge when the tab is in the background
- iOS Safari has very limited notification support

---

## ⚠️ Known Limitations (v1)

1. No authentication — single-user, local-only
2. No server-side storage — all data in `localStorage` (cleared when clearing browser data)
3. No file/image uploads
4. No conversation search
5. No markdown export
6. Image generation not supported
7. Tool/function calling not exposed in UI
8. Context window management is not automatic (long chats will hit provider limits)

---

## 🔮 Next Steps

- User auth + cloud sync (Supabase / Clerk)
- File and image uploads
- Tool/function calling UI
- Context window auto-truncation
- Model parameter fine-tuning per chat
- Conversation branching
- Shared conversations (read-only links)
- Prompt library

---

## 🛠 Environment Variables

No environment variables are required for the MVP. All API keys are provided by the user via the Settings UI.

If you want to pre-populate a default API key server-side (not recommended for public deployments), you can set:

```env
# .env.local (optional, not committed)
# These are NOT used by the app currently — placeholder for future
NEXT_PUBLIC_DEFAULT_PROVIDER=openai
```
