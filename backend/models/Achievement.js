import mongoose from 'mongoose';

// An awarded achievement instance (one per user per badge key)
const achievementSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    key: {
      type: String,
      enum: ['first_tournament', 'tournament_winner', 'mvp', 'winning_streak', 'active_participant'],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    icon: { type: String, default: '' },
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' },
  },
  { timestamps: true }
);

achievementSchema.index({ user: 1, key: 1 }, { unique: true });

export default mongoose.model('Achievement', achievementSchema);
