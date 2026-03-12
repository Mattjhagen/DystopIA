// ============================================================
// MessageItem – renders a single chat message
// ============================================================
'use client';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { CopyIcon, CheckIcon, PencilIcon, Trash2Icon, RefreshCwIcon, AlertCircleIcon } from 'lucide-react';
import { Message } from '@/types';
import { cn, formatTime } from '@/lib/utils';

interface MessageItemProps {
    message: Message;
    isLast: boolean;
    onEdit?: (content: string) => void;
    onDelete?: () => void;
    onRegenerate?: () => void;
    isStreaming?: boolean;
}

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };
    return (
        <button
            onClick={copy}
            className="p-1.5 rounded hover:bg-white/10 text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Copy"
        >
            {copied ? <CheckIcon className="w-3.5 h-3.5 text-green-400" /> : <CopyIcon className="w-3.5 h-3.5" />}
        </button>
    );
}

function CodeBlock({ children, className }: { children?: React.ReactNode; className?: string }) {
    const codeText = String(children ?? '').replace(/\n$/, '');
    const [copied, setCopied] = useState(false);

    const copy = () => {
        navigator.clipboard.writeText(codeText).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <div className="relative group rounded-lg overflow-hidden my-3 bg-zinc-950 border border-white/10">
            <div className="flex items-center justify-between px-4 py-1.5 bg-zinc-900/80 border-b border-white/5">
                <span className="text-xs text-zinc-500 font-mono">
                    {className?.replace('language-', '') ?? 'code'}
                </span>
                <button
                    onClick={copy}
                    className="text-xs flex items-center gap-1 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                    {copied ? <CheckIcon className="w-3 h-3 text-green-400" /> : <CopyIcon className="w-3 h-3" />}
                    {copied ? 'Copied!' : 'Copy'}
                </button>
            </div>
            <pre className="overflow-x-auto p-4">
                <code className={cn('text-sm', className)}>{children}</code>
            </pre>
        </div>
    );
}

export function MessageItem({
    message,
    isLast,
    onEdit,
    onDelete,
    onRegenerate,
    isStreaming,
}: MessageItemProps) {
    const [editMode, setEditMode] = useState(false);
    const [draft, setDraft] = useState(message.content);
    const isUser = message.role === 'user';

    const commitEdit = () => {
        const trimmed = draft.trim();
        if (trimmed && trimmed !== message.content) {
            onEdit?.(trimmed);
        }
        setEditMode(false);
    };

    return (
        <div
            className={cn(
                'group px-4 py-3 transition-colors',
                isUser ? 'bg-transparent' : 'bg-white/[0.02]',
            )}
        >
            <div className="max-w-3xl mx-auto flex gap-3">
                {/* Avatar */}
                <div
                    className={cn(
                        'w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold mt-0.5',
                        isUser ? 'bg-indigo-600 text-white' : 'bg-zinc-700 text-zinc-200',
                    )}
                >
                    {isUser ? 'U' : 'AI'}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-1">
                        <span className="text-xs font-medium text-zinc-300">
                            {isUser ? 'You' : (message.model ?? 'Assistant')}
                        </span>
                        <span className="text-xs text-zinc-600">{formatTime(message.timestamp)}</span>
                        {message.usage && (
                            <span className="text-xs text-zinc-600 ml-auto">
                                {message.usage.totalTokens
                                    ? `${message.usage.totalTokens} tokens`
                                    : null}
                            </span>
                        )}
                    </div>

                    {/* Error state */}
                    {message.error && (
                        <div className="flex items-start gap-2 text-red-400 text-sm bg-red-900/20 border border-red-800/30 rounded-lg p-3">
                            <AlertCircleIcon className="w-4 h-4 mt-0.5 shrink-0" />
                            <span>{message.error}</span>
                        </div>
                    )}

                    {/* Edit mode */}
                    {editMode ? (
                        <div className="space-y-2">
                            <textarea
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                className="w-full bg-zinc-800 border border-white/10 rounded-lg p-3 text-sm text-zinc-100 resize-none focus:outline-none focus:border-indigo-500 min-h-[80px]"
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commitEdit();
                                    if (e.key === 'Escape') setEditMode(false);
                                }}
                            />
                            <div className="flex gap-2">
                                <button
                                    onClick={commitEdit}
                                    className="px-3 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                                >
                                    Save & Resend
                                </button>
                                <button
                                    onClick={() => setEditMode(false)}
                                    className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Message content */}
                            {message.content && (
                                isUser ? (
                                    <p className="text-sm text-zinc-100 whitespace-pre-wrap leading-relaxed">
                                        {message.content}
                                    </p>
                                ) : (
                                    <div className="prose prose-invert prose-sm max-w-none text-zinc-100">
                                        <ReactMarkdown
                                            remarkPlugins={[remarkGfm]}
                                            rehypePlugins={[rehypeHighlight]}
                                            components={{
                                                code({ className, children, ...props }) {
                                                    const isBlock = className?.startsWith('language-');
                                                    if (isBlock) {
                                                        return (
                                                            <CodeBlock className={className}>{children}</CodeBlock>
                                                        );
                                                    }
                                                    return (
                                                        <code
                                                            className="bg-zinc-800 px-1 py-0.5 rounded text-xs font-mono"
                                                            {...props}
                                                        >
                                                            {children}
                                                        </code>
                                                    );
                                                },
                                                // Prevent unsafe HTML
                                                a: ({ href, children }) => (
                                                    <a
                                                        href={href}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-indigo-400 hover:underline"
                                                    >
                                                        {children}
                                                    </a>
                                                ),
                                            }}
                                        >
                                            {message.content}
                                        </ReactMarkdown>
                                    </div>
                                )
                            )}

                            {/* Streaming cursor */}
                            {message.streaming && !message.error && (
                                <span className="inline-block w-2 h-4 bg-zinc-400 animate-pulse ml-0.5 align-bottom" />
                            )}
                        </>
                    )}

                    {/* Action row */}
                    {!editMode && !message.streaming && (
                        <div className="flex items-center gap-0.5 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <CopyButton text={message.content} />
                            {isUser && onEdit && (
                                <button
                                    onClick={() => { setDraft(message.content); setEditMode(true); }}
                                    className="p-1.5 rounded hover:bg-white/10 text-zinc-500 hover:text-zinc-300 transition-colors"
                                    title="Edit & Resend"
                                >
                                    <PencilIcon className="w-3.5 h-3.5" />
                                </button>
                            )}
                            {!isUser && isLast && onRegenerate && (
                                <button
                                    onClick={onRegenerate}
                                    className="p-1.5 rounded hover:bg-white/10 text-zinc-500 hover:text-zinc-300 transition-colors"
                                    title="Regenerate"
                                >
                                    <RefreshCwIcon className="w-3.5 h-3.5" />
                                </button>
                            )}
                            {onDelete && (
                                <button
                                    onClick={onDelete}
                                    className="p-1.5 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-colors"
                                    title="Delete"
                                >
                                    <Trash2Icon className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
