import { useEffect, useRef, useState } from 'react';
import { sendChatMessage } from '../../services/chatService';
import ChatDraft from './ChatDraft';
import ChatSources from './ChatSources';
import './ChatWidget.css';

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 10;

const SUGGESTIONS = [
    'How much did I spend this month?',
    'Am I over any budget this month?',
    'Trưa nay ăn phở 50k'
];

// Local date as YYYY-MM-DD (not UTC), so "today" is right for the user
const localToday = () => new Date().toLocaleDateString('en-CA');

// The consent is remembered per account on this browser
const consentKey = (userId) => `chatConsent:${userId}`;

function ChatWidget({ userId, onTransactionSaved }) {
    const [open, setOpen] = useState(false);
    const [consented, setConsented] = useState(
        () => localStorage.getItem(consentKey(userId)) === 'yes'
    );

    // { id, role: 'user' | 'assistant', text, sources, drafts }
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const [remaining, setRemaining] = useState(null);

    const nextId = useRef(1);
    const inputRef = useRef(null);
    const toggleRef = useRef(null);
    const endRef = useRef(null);

    useEffect(() => {
        if (open && consented) {
            inputRef.current?.focus();
        }
    }, [open, consented]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: 'nearest' });
    }, [messages, sending, error, open]);

    const close = () => {
        setOpen(false);
        toggleRef.current?.focus();
    };

    const handleConsent = () => {
        localStorage.setItem(consentKey(userId), 'yes');
        setConsented(true);
    };

    const send = async (value) => {
        const text = value.trim();

        if (!text || sending) return;

        const history = messages
            .slice(-MAX_HISTORY_MESSAGES)
            .map((message) => ({ role: message.role, text: message.text }));

        const userMessage = { id: nextId.current++, role: 'user', text };

        setMessages((previous) => [...previous, userMessage]);
        setInput('');
        setError('');
        setSending(true);

        try {
            const response = await sendChatMessage(text, history, localToday());
            const { reply, sources, drafts, messages_remaining } = response.data;

            setMessages((previous) => [
                ...previous,
                { id: nextId.current++, role: 'assistant', text: reply, sources, drafts }
            ]);
            setRemaining(messages_remaining);
        } catch (err) {
            // Take the question back so it can be sent again
            setMessages((previous) =>
                previous.filter((message) => message.id !== userMessage.id)
            );
            setInput((current) => current || text);
            setError(
                err.response?.data?.message ||
                'Could not reach the assistant. Please try again.'
            );
        } finally {
            setSending(false);
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        send(input);
    };

    const handleInputKeyDown = (event) => {
        // isComposing: Enter is still finishing a word in a Vietnamese/IME keyboard
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            send(input);
        }
    };

    const handlePanelKeyDown = (event) => {
        if (event.key === 'Escape') {
            close();
        }
    };

    return (
        <>
            {/* Hidden rather than removed, so a draft being edited is not lost */}
            <section
                className="chat-panel"
                role="dialog"
                aria-label="SpendWise Assistant"
                hidden={!open}
                onKeyDown={handlePanelKeyDown}
            >
                <header className="chat-header">
                    <strong>SpendWise Assistant</strong>
                    <button
                        type="button"
                        className="chat-close"
                        onClick={close}
                        aria-label="Close assistant"
                    >
                        ×
                    </button>
                </header>

                {!consented ? (
                    <div className="chat-consent">
                        <p>
                            Ask about your spending and budgets, or add a transaction by
                            typing it.
                        </p>
                        <p>
                            To answer, SpendWise sends your messages and the related figures
                            (totals, budgets, transaction descriptions) to Google&apos;s AI
                            service. On the free tier Google may use them to improve its
                            products. SpendWise does not store your chats.
                        </p>
                        <button type="button" className="chat-primary" onClick={handleConsent}>
                            I understand, start
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="chat-messages" aria-live="polite">
                            {messages.length === 0 && !sending && (
                                <div className="chat-empty">
                                    <p>Try asking:</p>
                                    {SUGGESTIONS.map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            type="button"
                                            className="chat-suggestion"
                                            onClick={() => send(suggestion)}
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {messages.map((message) => (
                                <div key={message.id} className={`chat-message ${message.role}`}>
                                    <p className="chat-bubble">{message.text}</p>

                                    {message.sources?.length > 0 && (
                                        <ChatSources sources={message.sources} />
                                    )}

                                    {message.drafts?.map((draft, index) => (
                                        <ChatDraft
                                            key={index}
                                            draft={draft}
                                            onSaved={onTransactionSaved}
                                        />
                                    ))}
                                </div>
                            ))}

                            {sending && <p className="chat-typing">Thinking...</p>}
                            {error && <p className="chat-error" role="alert">{error}</p>}

                            <div ref={endRef} />
                        </div>

                        <form className="chat-form" onSubmit={handleSubmit}>
                            <textarea
                                ref={inputRef}
                                rows={2}
                                value={input}
                                maxLength={MAX_MESSAGE_LENGTH}
                                placeholder="Type a message..."
                                aria-label="Message"
                                onChange={(event) => setInput(event.target.value)}
                                onKeyDown={handleInputKeyDown}
                            />
                            <button
                                type="submit"
                                className="chat-primary"
                                disabled={!input.trim() || sending}
                            >
                                Send
                            </button>
                        </form>

                        <p className="chat-note">
                            AI can make mistakes. Check the figures.
                            {remaining !== null && ` Messages left today: ${remaining}`}
                        </p>
                    </>
                )}
            </section>

            <button
                ref={toggleRef}
                type="button"
                className="chat-toggle"
                onClick={() => (open ? close() : setOpen(true))}
                aria-expanded={open}
                aria-label={open ? 'Close assistant' : 'Open assistant'}
            >
                {open ? '×' : '💬'}
            </button>
        </>
    );
}

export default ChatWidget;
