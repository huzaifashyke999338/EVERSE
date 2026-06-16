import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const feedPostSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, maxlength: 2000, default: '' },
    image: { type: String, default: '' },

    // activity type for auto-generated posts
    type: {
      type: String,
      enum: ['post', 'tournament_win', 'new_badge', 'circle_update'],
      default: 'post',
    },
    game: { type: String, default: '' },
    region: { type: String, default: '' },
    circle: { type: mongoose.Schema.Types.ObjectId, ref: 'Circle' },

    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [commentSchema],

    hidden: { type: Boolean, default: false }, // admin moderation
  },
  { timestamps: true }
);

feedPostSchema.index({ createdAt: -1 });
feedPostSchema.index({ game: 1, region: 1 });

export default mongoose.model('FeedPost', feedPostSchema);
