import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },

    status: {
      type: String,
      enum: ['applied', 'approved', 'rejected', 'waitlisted', 'paid', 'expired'],
      default: 'applied',
    },

    // Payment
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'free'], default: 'unpaid' },
    stripeSessionId: { type: String },
    paidAt: { type: Date },

    // 24h payment window after approval
    paymentDeadline: { type: Date },

    seed: { type: Number }, // assigned at bracket generation
  },
  { timestamps: true }
);

registrationSchema.index({ tournament: 1, team: 1 }, { unique: true });
registrationSchema.index({ tournament: 1, status: 1 });
registrationSchema.index({ paymentDeadline: 1, status: 1 });

export default mongoose.model('Registration', registrationSchema);
