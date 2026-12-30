import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { PanelLeft, Plus, Send, Trash2 } from "lucide-react";
import Notice from "../components/ui/Notice";
import Spinner, { PageLoader } from "../components/ui/Spinner";
import { LogoMark } from "../components/Logo";
import { errorMessage } from "../lib/errors";
import aiChatService from "../services/aiChatService";

const PROMPTS = [
  "How am I doing today?",
  "Suggest a high-protein dinner",
  "Plan my meals for tomorrow",
  "Log 2 boiled eggs for breakfast",
];
const MAX_LENGTH = 4000;

function Message({ role, content }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <p
          dir="auto"
          className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-ee-md bg-primary-500/20 px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere]"
        >
          {content}
        </p>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xs font-semibold text-primary-950"
      >
        AI
      </span>
      <div dir="auto" className="cx-markdown min-w-0 flex-1 pt-1">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
    </div>
  );
}

function Welcome({ onPrompt }) {
  return (
    <div className="flex flex-col items-center py-8 text-center sm:py-16">
      <LogoMark size={56} className="mb-4" />
      <h1 className="text-xl font-semibold">Your nutrition coach</h1>
      <p className="cx-muted mt-2 max-w-md text-sm">
        It knows your targets and what you logged today. Ask a question, or tell it what you ate and it logs the meal for
        you.
      </p>
      <div className="mt-8 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
        {PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPrompt(prompt)}
            className="rounded-xl border border-[var(--cx-border)] bg-[var(--cx-surface)] p-4 text-start text-sm font-medium transition-colors hover:border-primary-500/50 hover:bg-primary-500/5"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

function Composer({ value, onChange, onSend, busy }) {
  const ref = useRef(null);

  // Grow with the text, up to the CSS max-height.
  useEffect(() => {
    ref.current.style.height = "auto";
    ref.current.style.height = `${ref.current.scrollHeight}px`;
  }, [value]);

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSend();
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
      className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-2xl border border-[var(--cx-border)] bg-[var(--cx-surface)] p-2 focus-within:border-primary-500/60"
    >
      <textarea
        ref={ref}
        rows={1}
        dir="auto"
        aria-label="Message"
        value={value}
        maxLength={MAX_LENGTH}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Message your coach…"
        className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-[var(--cx-text-muted)]/70 sm:text-sm"
      />
      <button type="submit" disabled={busy || !value.trim()} aria-label="Send" className="cx-btn-primary !h-11 !w-11 !p-0">
        {busy ? <Spinner /> : <Send size={18} />}
      </button>
    </form>
  );
}

export default function AIChat() {
  const [sessions, setSessions] = useState(null); // null while loading
  const [activeId, setActiveId] = useState(null); // null: a new chat, created on the first message
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(null); // { sessionId, text } while waiting for a reply
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const endRef = useRef(null);
  const activeRef = useRef(null); // the chat on screen, for answers that arrive late

  const show = useCallback((id, list = []) => {
    activeRef.current = id;
    setActiveId(id);
    setMessages(list);
    setError("");
    setSidebarOpen(false);
  }, []);

  const openSession = useCallback(
    async (id) => {
      show(id);
      setOpening(true);
      try {
        const session = await aiChatService.getSession(id);
        if (activeRef.current === id) setMessages(session.messages);
      } catch (err) {
        if (activeRef.current === id) setError(errorMessage(err, "This chat could not be opened."));
      } finally {
        if (activeRef.current === id) setOpening(false);
      }
    },
    [show],
  );

  const loadSessions = useCallback(async () => {
    setError("");
    try {
      const list = await aiChatService.getSessions();
      setSessions(list);
      if (list.length) await openSession(list[0].id);
    } catch (err) {
      setSessions([]);
      setError(errorMessage(err, "Your chats could not be loaded."));
    }
  }, [openSession]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, sending]);

  const startNewChat = () => {
    show(null);
    setOpening(false);
  };

  const send = async (text = draft.trim()) => {
    if (!text || sending) return;
    setError("");
    setDraft("");
    setSending({ sessionId: activeId, text });

    let id = activeId;
    try {
      if (id === null) {
        const session = await aiChatService.createSession();
        id = session.id;
        setSessions((list) => [session, ...(list ?? [])]);
        if (activeRef.current === null) {
          activeRef.current = id;
          setActiveId(id);
        }
        setSending({ sessionId: id, text });
      }
      const { message, session } = await aiChatService.sendMessage(id, text);
      setSessions((list) => [session, ...list.filter((item) => item.id !== id)]);
      if (activeRef.current === id) {
        setMessages((list) => [...list, { id: `sent-${message.id}`, role: "user", content: text }, message]);
      }
    } catch (err) {
      // The server keeps nothing from a failed message, so give the text back.
      if (activeRef.current === id) {
        setError(errorMessage(err, "Your message could not be sent."));
        setDraft((current) => current || text);
      }
    } finally {
      setSending(null);
    }
  };

  const deleteSession = async (session) => {
    if (!window.confirm(`Delete "${session.title}"? This can't be undone.`)) return;
    try {
      await aiChatService.deleteSession(session.id);
      setSessions((list) => list.filter((item) => item.id !== session.id));
      if (activeRef.current === session.id) startNewChat();
    } catch (err) {
      setError(errorMessage(err, "The chat could not be deleted."));
    }
  };

  if (sessions === null) return <PageLoader label="Loading your chats…" />;

  const waiting = sending?.sessionId === activeId ? sending : null;
  return (
    <div className="relative flex h-[calc(100dvh-4rem-1px)]">
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 top-16 z-20 bg-black/60 md:hidden" aria-hidden="true" />
      )}
      <aside
        aria-label="Chats"
        className={`fixed bottom-0 start-0 top-16 z-30 w-72 flex-col border-e border-[var(--cx-border)] bg-[var(--cx-surface)] md:static md:flex md:w-64 ${
          sidebarOpen ? "flex" : "hidden"
        }`}
      >
        <div className="p-3">
          <button type="button" onClick={startNewChat} className="cx-btn-ghost w-full">
            <Plus size={16} aria-hidden="true" /> New chat
          </button>
        </div>
        <ul className="flex-1 space-y-1 overflow-y-auto p-3 pt-0">
          {sessions.map((session) => (
            <li
              key={session.id}
              className={`flex items-center rounded-lg transition-colors ${
                session.id === activeId
                  ? "bg-primary-500/10 text-primary-400"
                  : "text-[var(--cx-text-muted)] hover:bg-[var(--cx-surface-elevated)]"
              }`}
            >
              <button
                type="button"
                onClick={() => openSession(session.id)}
                aria-current={session.id === activeId}
                className="min-w-0 flex-1 truncate py-2.5 ps-3 text-start text-sm"
                dir="auto"
              >
                {session.title}
              </button>
              <button
                type="button"
                onClick={() => deleteSession(session)}
                aria-label={`Delete ${session.title}`}
                className="cx-icon-btn !h-9 !w-9 hover:!text-red-400"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
          {!sessions.length && <li className="cx-muted px-3 py-2 text-sm">Your chats appear here.</li>}
        </ul>
      </aside>

      <section aria-label="Conversation" className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-[var(--cx-border)] px-2 py-1.5 md:hidden">
          <button type="button" onClick={() => setSidebarOpen(true)} className="cx-icon-btn" aria-label="Show chats">
            <PanelLeft size={18} />
          </button>
          <p className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto">
            {sessions.find((session) => session.id === activeId)?.title ?? "New chat"}
          </p>
          <button type="button" onClick={startNewChat} className="cx-icon-btn" aria-label="New chat">
            <Plus size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-3xl space-y-6" aria-live="polite">
            {opening && (
              <p role="status" className="flex justify-center py-10">
                <Spinner size={24} className="text-primary-500" />
                <span className="sr-only">Opening chat</span>
              </p>
            )}
            {!opening && !messages.length && !waiting && !error && <Welcome onPrompt={send} />}
            {messages.map((message) => (
              <Message key={message.id} role={message.role} content={message.content} />
            ))}
            {waiting && (
              <>
                <Message role="user" content={waiting.text} />
                <p className="cx-muted flex items-center gap-2 text-sm">
                  <Spinner className="text-primary-400" /> Your coach is typing…
                </p>
              </>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--cx-border)] px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Notice className="mx-auto max-w-3xl">{error}</Notice>
          <Composer value={draft} onChange={setDraft} onSend={() => send()} busy={sending !== null} />
        </div>
      </section>
    </div>
  );
}
