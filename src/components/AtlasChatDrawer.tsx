import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Check,
  Compass,
  Copy,
  ExternalLink,
  Globe,
  LocateFixed,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';

export type ChatMode = 'general' | 'search' | 'maps' | 'fast';
export type StewardPersona = 'felix' | 'verya' | 'orion';

interface GroundingSource {
  kind: 'web' | 'maps' | 'review';
  title: string;
  uri: string;
  snippet?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  mode?: ChatMode;
  model?: string;
  sources?: GroundingSource[];
  isError?: boolean;
}

interface AtlasChatDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  disableEscape?: boolean;
  activeContextLabel?: string;
}

const PERSONA_OPTIONS: Array<{
  id: StewardPersona;
  label: string;
  subtitle: string;
}> = [
  {
    id: 'felix',
    label: 'felix.null',
    subtitle: 'Covenant & Telemetry Steward',
  },
  {
    id: 'verya',
    label: 'Verya Quill',
    subtitle: 'Archival & Research Chronicler',
  },
  {
    id: 'orion',
    label: 'Orion Vale',
    subtitle: 'Earth & Star-Line Cartographer',
  },
];

const MODE_OPTIONS: Array<{
  id: ChatMode;
  label: string;
  hint: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'general',
    label: 'Atlas',
    hint: 'gemini-4-hydrogen · Aeiloria canon & multi-turn guidance',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  {
    id: 'search',
    label: 'Web Search',
    hint: 'gemini-4-hydrogen · Live Google Search grounding',
    icon: <Globe className="w-3.5 h-3.5" />,
  },
  {
    id: 'maps',
    label: 'Earth Maps',
    hint: 'gemini-4-hydrogen · Live Google Maps place grounding',
    icon: <MapPin className="w-3.5 h-3.5" />,
  },
  {
    id: 'fast',
    label: 'Fast',
    hint: 'gemini-3.1-flash-lite · Rapid concise answers',
    icon: <Zap className="w-3.5 h-3.5" />,
  },
];

interface StarterPrompt {
  label: string;
  prompt: string;
  mode: ChatMode;
  persona: StewardPersona;
  contextual?: boolean;
}

const STARTER_PROMPTS: StarterPrompt[] = [
  {
    label: 'Point 0 & 13 Planets overview',
    prompt:
      'Summarize how Point 0 (Paramecia, Triquel, and Whisperwoods as separate islands) anchors the 13 cosmic planets and Andromeda M31*.',
    mode: 'general',
    persona: 'felix',
  },
  {
    label: 'Latest Andromeda M31 research',
    prompt: 'What are the latest astronomical findings about the Andromeda Galaxy (M31) double nucleus?',
    mode: 'search',
    persona: 'verya',
  },
  {
    label: 'Botanical sanctuaries nearby',
    prompt: 'Find notable botanical gardens, arboretums, or nature sanctuaries near my location.',
    mode: 'maps',
    persona: 'orion',
  },
];

function getContextualStarterPrompt(activeContextLabel?: string): StarterPrompt | null {
  if (!activeContextLabel) return null;
  const label = activeContextLabel.toLowerCase();
  if (label.includes('paramecia') || label.includes('emberstates')) {
    return {
      label: 'Explain Point 0 archipelago & branches',
      prompt:
        'Describe how Paramecia, the separate Triquel Sanctuary island, Whisperwoods, Rootspire, Emberstates, and the cautionary Hells Branch (18+) are laid out across Point 0.',
      mode: 'general',
      persona: 'felix',
      contextual: true,
    };
  }
  if (label.includes('kathara')) {
    return {
      label: 'Trace the 13 Kathara-Spine spheres',
      prompt:
        'Walk through how the 13 cosmic planets (P01–P13) align along the Kathara-Spine harmonic ladder up to Cyprea-Prime.',
      mode: 'general',
      persona: 'verya',
      contextual: true,
    };
  }
  if (label.includes('twin-core') || label.includes('twincore')) {
    return {
      label: 'Decode Twin-Core M31* dual lobes',
      prompt:
        'Explain the Amber-Basalt Reef, Shear-Span, Spire-Weave Atrium, and Spore Nursery inside the Andromeda M31* Twin-Core basin.',
      mode: 'general',
      persona: 'verya',
      contextual: true,
    };
  }
  if (label.includes('earth') || label.includes('relay')) {
    return {
      label: 'Earth Relay anchor sites',
      prompt:
        'Suggest notable coastal observatories, botanical sanctuaries, or astronomical sites on Earth suitable as Earth Relay anchor pins.',
      mode: 'maps',
      persona: 'orion',
      contextual: true,
    };
  }
  if (label.includes('directory') || label.includes('portal')) {
    return {
      label: 'Compare Star Gates SG-01 to SG-10',
      prompt:
        'Compare the canonical Star Gates (SG-01 through SG-10) and how travelers transit between Point 0 and the outer spheres.',
      mode: 'general',
      persona: 'felix',
      contextual: true,
    };
  }
  if (label.includes('realmspace') || label.includes('5e')) {
    return {
      label: 'Realmspace 5e isolation boundary',
      prompt:
        'Confirm how Realmspace 5e (Toril, Faerûn, and Wildspace) stays strictly isolated from Aeiloria canonical cosmology.',
      mode: 'fast',
      persona: 'verya',
      contextual: true,
    };
  }
  return null;
}

export function AtlasChatDrawer({
  isOpen,
  onToggle,
  disableEscape = false,
  activeContextLabel,
}: AtlasChatDrawerProps) {
  const [persona, setPersona] = useState<StewardPersona>('felix');
  const [mode, setMode] = useState<ChatMode>('general');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to the **Aeiloria Archivist Relay**. Switch between **Atlas**, **Web Search**, **Earth Maps**, or **Fast** modes above to ask about Point 0, the 13 planets, live web research, or real-world Earth locations.',
      mode: 'general',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen || disableEscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onToggle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, disableEscape, onToggle]);

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const suggestedPrompts = useMemo(() => {
    const contextual = getContextualStarterPrompt(activeContextLabel);
    if (!contextual) return STARTER_PROMPTS;
    return [contextual, ...STARTER_PROMPTS.slice(0, 2)];
  }, [activeContextLabel]);

  useEffect(() => {
    if (isOpen) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, sending]);

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('Geolocation is unavailable in this browser.');
      return;
    }
    setLocationNotice('Requesting location for Maps Grounding...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLocationNotice(
          `Location attached (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`
        );
      },
      () => {
        setLocationNotice('Location permission declined. Maps queries will use global scope.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const sendMessage = async (
    overrideText?: string,
    overrideMode?: ChatMode,
    overridePersona?: StewardPersona
  ) => {
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend || sending) return;

    const targetMode = overrideMode ?? mode;
    const targetPersona = overridePersona ?? persona;
    if (overrideMode) setMode(overrideMode);
    if (overridePersona) setPersona(overridePersona);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: textToSend,
      mode: targetMode,
    };

    const historyPayload: Array<{ role: 'user' | 'model'; text: string }> = [];
    for (const m of messages) {
      if (m.id === 'welcome' || m.isError) continue;
      if (historyPayload.length === 0 && m.role !== 'user') continue;
      if (historyPayload.length > 0 && historyPayload[historyPayload.length - 1].role === m.role) {
        historyPayload[historyPayload.length - 1] = { role: m.role, text: m.text };
      } else {
        historyPayload.push({ role: m.role, text: m.text });
      }
    }
    while (historyPayload.length > 0 && historyPayload[historyPayload.length - 1].role === 'user') {
      historyPayload.pop();
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
          mode: targetMode,
          persona: targetPersona,
          location: targetMode === 'maps' && userLocation ? userLocation : undefined,
        }),
      });

      const rawBody = await response.text();
      let data: {
        text?: string;
        model?: string;
        mode?: ChatMode;
        sources?: GroundingSource[];
        error?: string;
      } = {};
      if (rawBody) {
        try {
          data = JSON.parse(rawBody) as typeof data;
        } catch {
          data = {
            error: response.ok
              ? 'Received an unexpected non-JSON response from the Archivist relay.'
              : `Relay returned status ${response.status}. Please try again.`,
          };
        }
      }

      if (!response.ok || !data.text) {
        throw new Error(data.error || `Request failed (${response.status})`);
      }

      if (controller.signal.aborted) return;

      const safeSources = (data.sources ?? []).filter((src) =>
        /^https?:\/\//i.test(src.uri)
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.text!,
          mode: data.mode ?? targetMode,
          model: data.model,
          sources: safeSources,
        },
      ]);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      const errorText =
        err instanceof Error ? err.message : 'Unable to reach the Archivist service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text: `**Relay Error:** ${errorText}`,
          isError: true,
        },
      ]);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setSending(false);
      }
    }
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setSending(false);
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: 'Conversation reset. Ask about Aeiloria canon, toggle **Web Search** for live Google Search grounding, or select **Earth Maps** for live Google Maps place grounding.',
        mode,
      },
    ]);
  };

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];

  return (
    <>
      {/* Floating Archival Trigger Button (when drawer is closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Open Aeiloria Archivist Chat"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#145244] text-[#F8F9FA] border border-[#d4af37]/80 shadow-lg hover:bg-[#1a6655] transition-colors text-xs font-semibold cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#d4af37]" />
          <span>Archivist Chat</span>
        </button>
      )}

      {/* Slide-Over Archivist Multi-Turn Chat Panel */}
      {isOpen && (
        <aside
          aria-label="Aeiloria Archivist Multi-Turn Chat"
          className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] sm:w-[440px] h-[min(680px,calc(100vh-5.5rem))] bg-[#F8F9FA] text-[#144338] border border-[#d4af37] rounded-md shadow-[0_16px_42px_rgba(20,67,56,0.2)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#145244] text-[#F8F9FA] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#d4af37]">
                <Compass className="w-3 h-3 shrink-0" />
                <span>Aeiloria Archivist · Gemini Relay</span>
              </div>
              <h2 className="font-serif text-base font-semibold leading-tight truncate mt-0.5">
                {PERSONA_OPTIONS.find((p) => p.id === persona)?.label} ·{' '}
                <span className="font-sans text-xs font-normal text-[#b7d4cb]">
                  {PERSONA_OPTIONS.find((p) => p.id === persona)?.subtitle}
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClear}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="p-1.5 text-[#9cc9bf] hover:text-[#F8F9FA] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggle}
                aria-label="Close Archivist Chat"
                className="p-1.5 text-[#9cc9bf] hover:text-[#F8F9FA] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Persona & Grounding Mode Controls */}
          <div className="px-3.5 py-2.5 bg-[#FFFFFF] border-b border-[#dce5e1] flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#526e65] shrink-0">
                Role:
              </span>
              <div className="flex flex-wrap gap-1">
                {PERSONA_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPersona(option.id)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                      persona === option.id
                        ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                        : 'bg-[#F8F9FA] text-[#3d5950] border-[#dce5e1] hover:border-[#145244]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {MODE_OPTIONS.map((option) => {
                const active = mode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setMode(option.id)}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#d4af37] text-[#144338] border-[#d4af37] font-semibold'
                        : 'bg-[#F8F9FA] text-[#3d5950] border-[#dce5e1] hover:border-[#145244]'
                    }`}
                  >
                    {option.icon}
                    <span className="truncate">{option.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] text-[#526e65]">
              <span className="font-mono truncate">{activeModeMeta.hint}</span>
              {mode === 'maps' && (
                <button
                  type="button"
                  onClick={handleRequestLocation}
                  className="inline-flex items-center gap-1 text-[#144338] font-semibold hover:text-[#7c6318] whitespace-nowrap cursor-pointer shrink-0"
                >
                  <LocateFixed className="w-3 h-3 text-[#7c6318]" />
                  <span>{userLocation ? 'Update Location' : 'Use Location'}</span>
                </button>
              )}
            </div>

            {mode === 'maps' && locationNotice && (
              <div className="text-[10px] font-mono text-[#7c6318]">{locationNotice}</div>
            )}
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-md px-3 py-2 text-xs leading-relaxed border ${
                      isUser
                        ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                        : msg.isError
                        ? 'bg-amber-50 text-amber-950 border-amber-300'
                        : 'bg-[#FFFFFF] text-[#144338] border-[#dce5e1]'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <div className="space-y-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_a]:underline [&_a]:text-[#7c6318] [&_strong]:font-semibold [&_code]:font-mono [&_code]:text-[11px] [&_code]:bg-[#edf3f0] [&_code]:px-1 [&_code]:rounded">
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                    )}

                    {/* Grounding Links (Search & Maps URLs + Review Snippets) */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-[#ebf1ee] space-y-1">
                        <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#7c6318]">
                          {msg.mode === 'maps' ? 'Google Maps Sources' : 'Google Search Sources'}
                        </div>
                        <ul className="space-y-1">
                          {msg.sources.map((src, idx) => (
                            <li key={`${src.uri}-${idx}`} className="text-[11px]">
                              <a
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-start gap-1 text-[#144338] hover:text-[#7c6318] underline"
                              >
                                {src.kind === 'maps' || src.kind === 'review' ? (
                                  <MapPin className="w-3 h-3 shrink-0 mt-0.5 text-[#7c6318]" />
                                ) : (
                                  <ExternalLink className="w-3 h-3 shrink-0 mt-0.5 text-[#7c6318]" />
                                )}
                                <span className="leading-snug">{src.title}</span>
                              </a>
                              {src.snippet && (
                                <p className="text-[10px] text-[#526e65] pl-4 mt-0.5 leading-snug">
                                  “{src.snippet}”
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Reply Footer: Model Badge & One-Click Copy */}
                    {!isUser && !msg.isError && msg.id !== 'welcome' && (
                      <div className="mt-2 pt-1.5 border-t border-[#ebf1ee] flex items-center justify-between gap-2 text-[10px] text-[#526e65]">
                        <span className="font-mono truncate">
                          {msg.model ?? activeModeMeta.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.text)}
                          aria-label="Copy response"
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#144338] hover:border-[#145244] transition-colors cursor-pointer shrink-0"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#145244]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-[#7c6318]" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md px-3 py-2 text-xs text-[#48665c] font-mono">
                  Consulting {activeModeMeta.label} relay…
                </div>
              </div>
            )}

            {messages.length <= 1 && (
              <div className="pt-1 space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#526e65]">
                  Suggested Prompts{activeContextLabel ? ` · Viewing ${activeContextLabel}` : ''}
                </div>
                <div className="flex flex-col gap-1.5">
                  {suggestedPrompts.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => sendMessage(item.prompt, item.mode, item.persona)}
                      className={`text-left px-2.5 py-2 rounded border text-xs text-[#144338] transition-colors cursor-pointer ${
                        item.contextual
                          ? 'border-[#d4af37] bg-[#fffdf7] hover:border-[#145244]'
                          : 'border-[#dce5e1] bg-[#FFFFFF] hover:border-[#145244]'
                      }`}
                    >
                      <span className="font-semibold inline-flex items-center gap-1.5">
                        {item.contextual && (
                          <span className="text-[9px] font-mono uppercase tracking-wider px-1 py-0.25 rounded bg-[#f4ebd0] text-[#7c6318]">
                            Current View
                          </span>
                        )}
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-[#48665c] truncate mt-0.5">
                        {item.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={threadEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-[#FFFFFF] border-t border-[#dce5e1] flex items-end gap-2 shrink-0"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={
                mode === 'maps'
                  ? 'Ask about real-world places, sanctuaries, or coordinates...'
                  : mode === 'search'
                  ? 'Ask a live web research question...'
                  : 'Ask about Aeiloria, Point 0, or the 13 planets...'
              }
              aria-label="Message the Aeiloria Archivist"
              className="flex-1 resize-none rounded border border-[#dce5e1] bg-[#F8F9FA] px-2.5 py-2 text-xs text-[#144338] placeholder:text-[#7a9289] focus:outline-none focus:border-[#145244]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center px-3 py-2.5 rounded bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4 text-[#d4af37]" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
