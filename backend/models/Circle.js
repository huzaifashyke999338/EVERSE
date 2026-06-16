import mongoose from 'mongoose';

const circleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, maxlength: 500, default: '' },
    logo: { type: String, default: '' },
    banner: { type: String, default: '' },
    gameTags: [{ type: String }],
    region: { type: String, default: '' },

    privacy: { type: String, enum: ['public', 'private'], default: 'public' },

    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    moderators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    joinRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    tournaments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' }],
  },
  { timestamps: true }
);

circleSchema.index({ name: 'text', description: 'text' });
circleSchema.index({ privacy: 1, region: 1 });

export default mongoose.model('Circle', circleSchema);
