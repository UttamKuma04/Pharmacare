import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { sendChatMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { cx } from './ui';

const LANGUAGES = ['English', 'Hindi', 'Hinglish'];

const QUICK_REPLIES = [
  'Track my order',
  'Is this medicine safe with food?',
  'Refill my prescription',
  'Talk to a pharmacist',
];

const GREETING = {
  role: 'bot',
  text:
    'Hi! I am the PharmaCare assistant. Ask me about a medicine, your order, or ' +
    'upload a prescription and I will read it for you.',
  at: Date.now(),
};

const now = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function ChatWidget() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ ...GREETING, time: now() }]);
  const [draft, setDraft] = useState('');
  const [language, setLanguage] = useState('English');
  const [file, setFile] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [recording, setRecording] = useState(false);

  const logRef = useRef(null);
  const fileRef = useRef(null);
  const recorderRef = useRef(null);
  const audioRef = useRef(null);

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    if (!open) return;
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, thinking, open]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const append = (message) =>
    setMessages((current) => [...current, { ...message, time: now() }]);

  const send = async (text) => {
    const body = (text ?? draft).trim();
    if ((!body && !file) || thinking) return;

    append({ role: 'user', text: body || 'Sent an attachment', file: file?.name });
    setDraft('');
    const attachment = file;
    setFile(null);
    setThinking(true);

    try {
      const reply = await sendChatMessage({ message: body, language, file: attachment });
      append({ role: 'bot', text: reply });
    } catch (err) {
      append({
        role: 'bot',
        text: `Sorry — I could not answer that. ${err.message}`,
        failed: true,
      });
    } finally {
      setThinking(false);
    }
  };

  const speak = async (text) => {
    try {
      const response = await fetch('/chatbot/api/tts/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await response.json();
      if (!response.ok || !data.audio) throw new Error(data.error || 'No audio returned');

      if (audioRef.current) audioRef.current.pause();
      audioRef.current = new Audio(`data:audio/wav;base64,${data.audio}`);
      await audioRef.current.play();
    } catch (err) {
      toast.error(`Could not play that reply: ${err.message}`);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error('Voice input is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        await transcribe(new Blob(chunks, { type: 'audio/webm' }));
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      toast.error('Microphone permission was denied.');
    }
  };

  const transcribe = async (blob) => {
    setThinking(true);
    try {
      const form = new FormData();
      form.append('audio', blob, 'recording.webm');
      form.append('language', language);

      const response = await fetch('/chatbot/api/transcribe/', {
        method: 'POST',
        credentials: 'same-origin',
        body: form,
      });
      const data = await response.json();
      if (!response.ok || !data.text) throw new Error(data.error || 'Nothing was heard');

      setThinking(false);
      await send(data.text);
    } catch (err) {
      setThinking(false);
      toast.error(`Could not transcribe that: ${err.message}`);
    }
  };

  if (!open) {
    return (
      <div className="chat-launcher">
        <span className="chat-launcher__hint">Need help?</span>
        <button
          type="button"
          className="chat-launcher__btn"
          onClick={() => setOpen(true)}
          aria-label="Open the PharmaCare assistant"
        >
          <Icon name="chat" size={23} />
        </button>
      </div>
    );
  }

  return (
    <div className="chat-panel" role="dialog" aria-label="PharmaCare assistant">
      <header className="chat-panel__header">
        <span className="chat-panel__avatar">
          <Icon name="stethoscope" size={19} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="chat-panel__title">PharmaCare assistant</div>
          <div className="chat-panel__status">Online · replies in seconds</div>
        </div>
        <select
          className="chat-panel__lang"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          aria-label="Assistant language"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="chat-panel__close"
          onClick={() => setOpen(false)}
          aria-label="Close assistant"
        >
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className="chat-log scroll-rail" ref={logRef}>
        {messages.map((message, index) => (
          <div key={index} className={cx('chat-msg', `chat-msg--${message.role}`)}>
            <div className="chat-msg__bubble">
              {message.text}
              {message.file && (
                <span className="chat-msg__attachment">
                  <Icon name="paperclip" size={12} />
                  {message.file}
                </span>
              )}
            </div>
            <div className="chat-msg__meta">
              <span>{message.time}</span>
              {message.role === 'bot' && !message.failed && (
                <button
                  type="button"
                  className="chat-msg__speak"
                  onClick={() => speak(message.text)}
                  aria-label="Read this reply aloud"
                >
                  <Icon name="speaker" size={13} />
                </button>
              )}
            </div>
          </div>
        ))}

        {thinking && (
          <div className="chat-typing" aria-label="Assistant is typing">
            <span />
            <span />
            <span />
          </div>
        )}

        {messages.length === 1 && !thinking && (
          <div className="chat-quick">
            {QUICK_REPLIES.map((reply) => (
              <button key={reply} type="button" onClick={() => send(reply)}>
                {reply}
              </button>
            ))}
          </div>
        )}
      </div>

      {file && (
        <div className="chat-attachment">
          <Icon name="paperclip" size={13} />
          <span className="truncate">{file.name}</span>
          <button type="button" onClick={() => setFile(null)} aria-label="Remove attachment">
            <Icon name="close" size={13} />
          </button>
        </div>
      )}

      <div className="chat-composer">
        <input
          ref={fileRef}
          type="file"
          hidden
          accept=".txt,.pdf,.jpg,.jpeg,.png"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          className="chat-composer__icon-btn"
          onClick={() => fileRef.current?.click()}
          aria-label="Attach a file"
        >
          <Icon name="paperclip" size={17} />
        </button>
        <button
          type="button"
          className={cx(
            'chat-composer__icon-btn',
            recording && 'chat-composer__icon-btn--recording',
          )}
          onClick={toggleRecording}
          aria-label={recording ? 'Stop recording' : 'Record a voice message'}
        >
          <Icon name="mic" size={17} />
        </button>
        <input
          className="chat-composer__input"
          value={draft}
          placeholder="Type your question…"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          aria-label="Message"
        />
        <button
          type="button"
          className="chat-composer__send"
          onClick={() => send()}
          disabled={thinking || (!draft.trim() && !file)}
          aria-label="Send message"
        >
          <Icon name="send" size={16} />
        </button>
      </div>
    </div>
  );
}
