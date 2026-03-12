// ============================================================
// useSound hook – notification sounds
// ============================================================
'use client';
import { useCallback, useRef } from 'react';
import { useAppStore } from '@/lib/store';

export function useSound() {
    const sendAudioRef = useRef<HTMLAudioElement | null>(null);
    const receiveAudioRef = useRef<HTMLAudioElement | null>(null);

    const ensureAudio = useCallback(
        (ref: React.MutableRefObject<HTMLAudioElement | null>, src: string) => {
            if (typeof window === 'undefined') return;
            if (!ref.current) {
                const audio = new Audio(src);
                audio.volume = 0.4;
                ref.current = audio;
            }
        },
        [],
    );

    const playSend = useCallback(() => {
        const { soundEnabled, sendSoundEnabled } = useAppStore.getState().settings;
        if (!soundEnabled || !sendSoundEnabled) return;
        ensureAudio(sendAudioRef, '/sounds/send.mp3');
        sendAudioRef.current?.play().catch(() => { });
    }, [ensureAudio]);

    const playReceive = useCallback(() => {
        const { soundEnabled } = useAppStore.getState().settings;
        if (!soundEnabled) return;
        ensureAudio(receiveAudioRef, '/sounds/receive.mp3');
        receiveAudioRef.current?.play().catch(() => { });
    }, [ensureAudio]);

    return { playSend, playReceive };
}
