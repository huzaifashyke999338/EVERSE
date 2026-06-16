import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import { Avatar } from '../components/ui.jsx';

const EditProfile = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: user.username,
    bio: user.bio || '',
    gamerTag: user.gamerTag || '',
    region: user.region || '',
    socialLinks: user.socialLinks || { twitter: '', twitch: '', youtube: '', discord: '' },
  });
  const [avatar, setAvatar] = useState(user.avatar);
  const [banner, setBanner] = useState(user.banner);
  const [saving, setSaving] = useState(false);

  const uploadImage = async (file, type) => {
    const fd = new FormData();
    fd.append('image', file);
    try {
      const { data } = await api.put(`/users/${type}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (type === 'avatar') {
        setAvatar(data.avatar);
        updateUser({ avatar: data.avatar });
      } else {
        setBanner(data.banner);
        updateUser({ banner: data.banner });
      }
      toast.success(`${type} updated`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', form);
      updateUser(data);
      toast.success('Profile saved');
      navigate(`/profile/${user._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-white">Edit Profile</h1>

      <div className="card space-y-4">
        <div className="relative h-32 overflow-hidden rounded-xl bg-gradient-to-r from-neon-blue/30 to-neon-purple/30">
          {banner && <img src={banner} alt="" className="h-full w-full object-cover" />}
          <label className="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-base/80 px-3 py-1.5 text-xs font-semibold text-white">
            Change banner
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && uploadImage(e.target.files[0], 'banner')} />
          </label>
        </div>
        <div className="flex items-center gap-4">
          <Avatar src={avatar} name={form.username} size={64} ring />
          <label className="btn-ghost cursor-pointer py-2 text-sm">
            Change avatar
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && uploadImage(e.target.files[0], 'avatar')} />
          </label>
        </div>
      </div>

      <form onSubmit={save} className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Username</label>
            <input className="input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div>
            <label className="label">Gamer tag</label>
            <input className="input" value={form.gamerTag} onChange={(e) => setForm({ ...form, gamerTag: e.target.value })} />
          </div>
          <div>
            <label className="label">Region</label>
            <input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="NA / EU / Asia…" />
          </div>
        </div>
        <div>
          <label className="label">Bio</label>
          <textarea
            className="input min-h-[90px]"
            maxLength={300}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Tell the community about yourself…"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {['twitter', 'twitch', 'youtube', 'discord'].map((s) => (
            <div key={s}>
              <label className="label capitalize">{s}</label>
              <input
                className="input"
                value={form.socialLinks[s] || ''}
                onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, [s]: e.target.value } })}
              />
            </div>
          ))}
        </div>
        <button disabled={saving} className="btn-primary w-full">
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export default EditProfile;
