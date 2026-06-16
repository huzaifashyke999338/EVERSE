import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from './ui.jsx';
import { timeAgo } from '../utils/formatDate.js';
import useAuth from '../hooks/useAuth.js';
import api from '../api/axios.js';
import toast from 'react-hot-toast';

const typeBadge = {
  tournament_win: { label: '🏆 Tournament Win', cls: 'text-yellow-300' },
  new_badge: { label: '🎖️ New Badge', cls: 'text-neon-purple' },
  circle_update: { label: '🌐 Circle', cls: 'text-neon-cyan' },
};

const FeedPost = ({ post }) => {
  const { user } = useAuth();
  const [likes, setLikes] = useState(post.likes?.length || 0);
  const [liked, setLiked] = useState(user ? post.likes?.some((u) => String(u) === String(user._id)) : false);
  const [comments, setComments] = useState(post.comments || []);
  const [text, setText] = useState('');
  const [showComments, setShowComments] = useState(false);

  const like = async () => {
    if (!user) return toast.error('Login to like posts');
    try {
      const { data } = await api.post(`/feed/${post._id}/like`);
      setLikes(data.likes);
      setLiked(data.liked);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const comment = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const { data } = await api.post(`/feed/${post._id}/comment`, { text });
      setComments((c) => [...c, data]);
      setText('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const badge = typeBadge[post.type];

  return (
    <div className="card animate-fade-in">
      <div className="flex items-center gap-3">
        <Avatar src={post.author?.avatar} name={post.author?.username} size={42} />
        <div className="flex-1">
          <Link to={`/profile/${post.author?._id}`} className="font-semibold text-white hover:underline">
            {post.author?.username || 'Unknown'}
          </Link>
          <p className="text-xs text-gray-500">
            {timeAgo(post.createdAt)} {post.game && `· ${post.game}`}
          </p>
        </div>
        {badge && <span className={`text-xs font-semibold ${badge.cls}`}>{badge.label}</span>}
      </div>

      {post.content && <p className="mt-3 whitespace-pre-wrap text-gray-200">{post.content}</p>}
      {post.image && <img src={post.image} alt="" className="mt-3 max-h-96 w-full rounded-xl object-cover" />}

      <div className="mt-4 flex items-center gap-4 text-sm text-gray-400">
        <button onClick={like} className={`flex items-center gap-1.5 hover:text-neon-pink ${liked ? 'text-neon-pink' : ''}`}>
          {liked ? '❤️' : '🤍'} {likes}
        </button>
        <button onClick={() => setShowComments((s) => !s)} className="flex items-center gap-1.5 hover:text-neon-blue">
          💬 {comments.length}
        </button>
      </div>

      {showComments && (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          {comments.map((c, i) => (
            <div key={c._id || i} className="flex items-start gap-2">
              <Avatar src={c.author?.avatar} name={c.author?.username} size={28} />
              <div className="rounded-xl bg-card px-3 py-2 text-sm">
                <span className="font-semibold text-gray-200">{c.author?.username || 'You'}</span>
                <p className="text-gray-400">{c.text}</p>
              </div>
            </div>
          ))}
          {user && (
            <form onSubmit={comment} className="flex gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a comment…"
                className="input py-2 text-sm"
              />
              <button className="btn-primary py-2 text-sm">Post</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default FeedPost;
