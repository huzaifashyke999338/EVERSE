import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    // Scope of the message: one of dm / team / circle / announcement
    scope: { type: String, enum: ['dm', 'team', 'circle', 'announcement'], required: true },

    // Room key, e.g. dm:userA-userB, team:<id>, circle:<id>
    room: { type: String, required: true },

    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Targets (used for indexing / lookups)
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    circle: { type: mongoose.Schema.Types.ObjectId, ref: 'Circle' },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // for DM

    content: { type: String, required: true, maxlength: 2000 },
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    pinned: { type: Boolean, default: false },
    deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    seenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

messageSchema.index({ room: 1, createdAt: -1 });

export default mongoose.model('Message', messageSchema);
