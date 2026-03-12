// ============================================================
// utils – shared helpers
// ============================================================
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatTime(ts: number): string {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function maskApiKey(key: string): string {
    if (!key || key.length < 8) return '••••••••';
    return key.slice(0, 4) + '•'.repeat(Math.min(12, key.length - 8)) + key.slice(-4);
}
