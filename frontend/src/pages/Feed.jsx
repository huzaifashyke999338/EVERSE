import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import FeedPost from '../components/FeedPost.jsx';
import { SectionTitle, EmptyState, Skeleton, Avatar } from '../components/ui.jsx';

const Feed = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState(null);
  const [content, setContent] = useState('');
  const [filters, setFilters] = useState({ game: '', region: '' });

  const load = () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.get('/feed', { params }).then(({ data }) => setPosts(data)).catch(() => setPosts([]));
  };
  useEffect(load, [filters.game, filters.region]); // eslint-disable-line

  const post = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      const { data } = await api.post('/feed', { content, game: filters.game, region: filters.region });
      setPosts((p) => [data, ...p]);
      setContent('');
      toast.success('Posted!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SectionTitle>Community Feed</SectionTitle>

      <div className="flex gap-2">
        <input className="input" placeholder="Filter by game" value={filters.game} onChange={(e) => setFilters({ ...filters, game: e.target.value })} />
        <input className="input" placeholder="Filter by region" value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} />
      </div>

      {user && (
        <form onSubmit={post} className="card">
          <div className="flex gap-3">
            <Avatar src={user.avatar} name={user.username} size={40} />
            <textarea
              className="input min-h-[60px] flex-1"
              placeholder="Share something with the community…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
          <div className="mt-3 text-right">
            <button className="btn-primary py-2 text-sm">Post</button>
          </div>
        </form>
      )}

      {posts === null ? (
        <Skeleton className="h-40 w-full" />
      ) : posts.length === 0 ? (
        <EmptyState icon="📰" title="No posts yet" subtitle="Be the first to share." />
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <FeedPost key={p._id} post={p} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Feed;
