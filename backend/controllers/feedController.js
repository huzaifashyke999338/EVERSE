import asyncHandler from 'express-async-handler';
import FeedPost from '../models/FeedPost.js';

// @route POST /api/feed  { content, image, game, region, circle }
export const createPost = asyncHandler(async (req, res) => {
  const { content, image, game, region, circle } = req.body;
  if (!content && !image) {
    res.status(400);
    throw new Error('Post must have content or an image');
  }
  const post = await FeedPost.create({
    author: req.user._id,
    content,
    image: image || (req.file ? req.file.path : ''),
    game,
    region,
    circle,
    type: 'post',
  });
  const populated = await post.populate('author', 'username avatar');
  res.status(201).json(populated);
});

// @route GET /api/feed?game=&region=&circle=
export const getFeed = asyncHandler(async (req, res) => {
  const filter = { hidden: false };
  if (req.query.game) filter.game = req.query.game;
  if (req.query.region) filter.region = req.query.region;
  if (req.query.circle) filter.circle = req.query.circle;
  const page = Number(req.query.page) || 1;
  const limit = 20;
  const posts = await FeedPost.find(filter)
    .populate('author', 'username avatar')
    .populate('comments.author', 'username avatar')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  res.json(posts);
});

// @route POST /api/feed/:id/like
export const toggleLike = asyncHandler(async (req, res) => {
  const post = await FeedPost.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }
  const liked = post.likes.some((u) => String(u) === String(req.user._id));
  if (liked) post.likes.pull(req.user._id);
  else post.likes.addToSet(req.user._id);
  await post.save();
  res.json({ likes: post.likes.length, liked: !liked });
});

// @route POST /api/feed/:id/comment  { text }
export const addComment = asyncHandler(async (req, res) => {
  const post = await FeedPost.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }
  if (!req.body.text) {
    res.status(400);
    throw new Error('Comment text required');
  }
  post.comments.push({ author: req.user._id, text: req.body.text });
  await post.save();
  const populated = await post.populate('comments.author', 'username avatar');
  res.status(201).json(populated.comments[populated.comments.length - 1]);
});

// @route DELETE /api/feed/:id  (author or admin)
export const deletePost = asyncHandler(async (req, res) => {
  const post = await FeedPost.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }
  if (String(post.author) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized');
  }
  await post.deleteOne();
  res.json({ message: 'Post deleted' });
});
