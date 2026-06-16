import { useEffect, useRef, useState } from 'react';
import { Avatar } from './ui.jsx';
import { timeAgo } from '../utils/formatDate.js';
import useAuth from '../hooks/useAuth.js';
import useSocket from '../hooks/useSocket.js';
import api from '../api/axios.js';
import toast from 'react-hot-toast';

/**
 * Real-time chat window. Loads history via REST and relays live messages via socket.
 * props:
 *  - title, scope ('dm'|'team'|'circle'|'announcement')
 *  - historyUrl: REST endpoint returning { room, messages }
 *  - sendMeta: extra fields merged into the outgoing message (team/circle/recipient)
 *  - readOnly: hide composer (e.g. announcement channel for non-mods)
 */
const ChatWindow = ({ title, scope, historyUrl, sendMeta = {}, readOnly = false }) => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  // load history
  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(historyUrl)
      .then(({ data }) => {
        if (!active) return;
        setRoom(data.room);
        setMessages(data.messages);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [historyUrl]);

  // join room + subscribe
  useEffect(() => {
    if (!socket || !room) return;
    socket.emit('join-room', room);
    const onMsg = (m) => {
      if (m.room === room) setMessages((prev) => [...prev, m]);
    };
    const onTyping = ({ room: r, userId }) => {
      if (r === room && userId !== user?._id) {
        setTypingUser(userId);
        setTimeout(() => setTypingUser(null), 1500);
      }
    };
    socket.on('new-message', onMsg);
    socket.on('announcement', onMsg);
    socket.on('typing', onTyping);
    return () => {
      socket.emit('leave-room', room);
      socket.off('new-message', onMsg);
      socket.off('announcement', onMsg);
      socket.off('typing', onTyping);
    };
  }, [socket, room, user?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const content = text.trim();
    setText('');
    // mentions: @username tokens
    const mentions = [];
    try {
      // Prefer REST (authoritative + persisted); socket broadcast happens server-side.
      await api.post('/messages', { scope, room, content, mentions, ...sendMeta });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onType = () => {
    if (socket && room) socket.emit('typing', { room });
  };

  return (
    <div className="flex h-[70vh] flex-col rounded-2xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="font-bold text-white">{title}</h3>
        <span className="text-xs text-gray-500">{messages.length} messages</span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {loading ? (
          <p className="text-center text-sm text-gray-500">Loading…</p>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">No messages yet. Say hi 👋</p>
        ) : (
          messages.map((m) => {
            const mine = String(m.sender?._id || m.sender) === String(user?._id);
            return (
              <div key={m._id} className={`flex gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
                <Avatar src={m.sender?.avatar} name={m.sender?.username} size={30} />
                <div className={`max-w-[70%] ${mine ? 'items-end text-right' : ''}`}>
                  <div
                    className={`rounded-2xl px-3 py-2 text-sm ${
                      mine ? 'bg-gradient-to-r from-neon-blue to-neon-purple text-white' : 'bg-card text-gray-200'
                    }`}
                  >
                    {!mine && <p className="text-xs font-semibold text-neon-cyan">{m.sender?.username}</p>}
                    {m.content}
                  </div>
                  <p className="mt-0.5 text-[10px] text-gray-600">{timeAgo(m.createdAt)}</p>
                </div>
              </div>
            );
          })
        )}
        {typingUser && <p className="text-xs italic text-gray-500">typing…</p>}
        <div ref={bottomRef} />
      </div>

      {!readOnly && (
        <form onSubmit={send} className="flex gap-2 border-t border-border p-3">
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              onType();
            }}
            placeholder="Type a message…"
            className="input"
          />
          <button className="btn-primary">Send</button>
        </form>
      )}
    </div>
  );
};

export default ChatWindow;
