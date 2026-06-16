import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 24 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ['player', 'organizer', 'admin', 'spectator'],
      default: 'player',
    },

    // Profile
    avatar: { type: String, default: '' },
    banner: { type: String, default: '' },
    bio: { type: String, maxlength: 300, default: '' },
    gamerTag: { type: String, default: '' },
    region: { type: String, default: '' },
    socialLinks: {
      twitter: { type: String, default: '' },
      twitch: { type: String, default: '' },
      youtube: { type: String, default: '' },
      discord: { type: String, default: '' },
    },

    // Competitive stats
    elo: { type: Number, default: 1000 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    tournamentHistory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' }],
    teams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
    badges: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Achievement' }],
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Account state
    isVerified: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },

    // Tokens (not returned by default)
    verifyToken: { type: String, select: false },
    verifyTokenExpire: { type: Date, select: false },
    resetToken: { type: String, select: false },
    resetTokenExpire: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.index({ elo: -1 });
userSchema.index({ region: 1 });

// ELO tier helper
userSchema.virtual('tier').get(function () {
  if (this.elo > 1500) return 'Platinum';
  if (this.elo >= 1200) return 'Gold';
  if (this.elo >= 1000) return 'Silver';
  return 'Bronze';
});

userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

// Generate a hashed token + return the raw token to email
userSchema.methods.generateToken = function (type) {
  const raw = crypto.randomBytes(32).toString('hex');
  const hashed = crypto.createHash('sha256').update(raw).digest('hex');
  if (type === 'verify') {
    this.verifyToken = hashed;
    this.verifyTokenExpire = Date.now() + 24 * 60 * 60 * 1000;
  } else {
    this.resetToken = hashed;
    this.resetTokenExpire = Date.now() + 60 * 60 * 1000;
  }
  return raw;
};

export default mongoose.model('User', userSchema);
