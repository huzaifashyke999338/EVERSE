import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },

    round: { type: Number, required: true }, // 1 = first round
    matchNumber: { type: Number, required: true }, // index within the round

    teamA: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    teamB: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },

    scoreA: { type: Number, default: 0 }, // games won by A
    scoreB: { type: Number, default: 0 },

    games: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Game' }],

    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    loser: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },

    // Bracket linkage for single elimination
    nextMatch: { type: mongoose.Schema.Types.ObjectId, ref: 'Match' },
    nextSlot: { type: String, enum: ['A', 'B'] }, // which slot the winner fills in nextMatch

    status: { type: String, enum: ['upcoming', 'ongoing', 'completed'], default: 'upcoming' },

    eloApplied: { type: Boolean, default: false }, // guard against double-applying ELO
    eloChange: {
      teamA: { type: Number, default: 0 },
      teamB: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

matchSchema.index({ tournament: 1, round: 1, matchNumber: 1 });

export default mongoose.model('Match', matchSchema);
