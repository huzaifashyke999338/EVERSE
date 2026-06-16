import mongoose from 'mongoose';

// A single game within a Bo-series match
const gameSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
    gameNumber: { type: Number, required: true }, // 1-based index in the series

    teamA: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    teamB: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },

    scoreA: { type: Number, default: 0 }, // in-game score (kills/rounds/goals)
    scoreB: { type: Number, default: 0 },

    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    mvp: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

gameSchema.index({ match: 1, gameNumber: 1 }, { unique: true });

export default mongoose.model('Game', gameSchema);
