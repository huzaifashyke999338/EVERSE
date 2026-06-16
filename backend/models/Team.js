import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    game: { type: String, required: true },
    region: { type: String, default: '' },
    description: { type: String, maxlength: 500, default: '' },
    logo: { type: String, default: '' },
    banner: { type: String, default: '' },

    captain: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    invites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    elo: { type: Number, default: 1000 }, // average of members, recomputed on changes
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    tournamentHistory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' }],
  },
  { timestamps: true }
);

teamSchema.index({ elo: -1 });
teamSchema.index({ game: 1, region: 1 });

export default mongoose.model('Team', teamSchema);
