import mongoose from 'mongoose';

const tournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    game: { type: String, required: true },
    banner: { type: String, default: '' },
    description: { type: String, default: '' },
    rules: { type: String, default: '' },

    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    circle: { type: mongoose.Schema.Types.ObjectId, ref: 'Circle' }, // optional

    slots: { type: Number, required: true, min: 2 },
    format: { type: String, enum: ['single_elimination', 'round_robin'], default: 'single_elimination' },
    roundFormat: { type: String, enum: ['Bo1', 'Bo3', 'Bo5'], default: 'Bo1' },

    entryFee: { type: Number, default: 0 }, // in smallest currency unit decision left to FE; treat as dollars
    prizePool: { type: Number, default: 0 },

    schedule: { type: Date },
    region: { type: String, default: '' },
    isOnline: { type: Boolean, default: true },
    location: { type: String, default: '' }, // offline venue

    status: {
      type: String,
      enum: ['upcoming', 'registration', 'ongoing', 'completed', 'cancelled'],
      default: 'upcoming',
    },

    // Bracket state
    bracketLocked: { type: Boolean, default: false },
    seeded: { type: Boolean, default: false },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },

    approvedTeams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
  },
  { timestamps: true }
);

tournamentSchema.index({ status: 1 });
tournamentSchema.index({ game: 1, region: 1 });
tournamentSchema.index({ organizer: 1 });
tournamentSchema.index({ schedule: 1 });

export default mongoose.model('Tournament', tournamentSchema);
