import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import sendEmail, { emailTemplate } from '../utils/sendEmail.js';

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0];

const publicUser = (u) => ({
  _id: u._id,
  username: u.username,
  email: u.email,
  role: u.role,
  avatar: u.avatar,
  banner: u.banner,
  bio: u.bio,
  gamerTag: u.gamerTag,
  region: u.region,
  elo: u.elo,
  wins: u.wins,
  losses: u.losses,
  isVerified: u.isVerified,
  tier: u.tier,
});

// @route POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password) {
    res.status(400);
    throw new Error('Please provide username, email and password');
  }

  const exists = await User.findOne({ $or: [{ email }, { username }] });
  if (exists) {
    res.status(400);
    throw new Error('User with that email or username already exists');
  }

  const safeRole = ['player', 'organizer'].includes(role) ? role : 'player';
  const user = await User.create({ username, email, password, role: safeRole });

  const rawToken = user.generateToken('verify');
  await user.save();

  const verifyUrl = `${clientUrl()}/verify-email/${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your E-Verse account',
    text: `Verify your account: ${verifyUrl}`,
    html: emailTemplate(
      'Verify your email',
      'Welcome to E-Verse! Confirm your email to start competing.',
      { url: verifyUrl, label: 'Verify Email' }
    ),
  });

  res.status(201).json({
    user: publicUser(user),
    token: generateToken(user._id),
    message: 'Registered. Check your email to verify your account.',
  });
});

// @route POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }
  if (user.isSuspended) {
    res.status(403);
    throw new Error('Your account has been suspended');
  }
  res.json({ user: publicUser(user), token: generateToken(user._id) });
});

// @route GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json(req.user);
});

// @route GET /api/auth/verify-email/:token
export const verifyEmail = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    verifyToken: hashed,
    verifyTokenExpire: { $gt: Date.now() },
  });
  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired verification token');
  }
  user.isVerified = true;
  user.verifyToken = undefined;
  user.verifyTokenExpire = undefined;
  await user.save();
  res.json({ message: 'Email verified successfully' });
});

// @route POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  // Always respond success to avoid email enumeration
  if (user) {
    const rawToken = user.generateToken('reset');
    await user.save();
    const resetUrl = `${clientUrl()}/reset-password/${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Reset your E-Verse password',
      text: `Reset your password: ${resetUrl}`,
      html: emailTemplate('Password reset', 'Click below to reset your password. This link expires in 1 hour.', {
        url: resetUrl,
        label: 'Reset Password',
      }),
    });
  }
  res.json({ message: 'If that email exists, a reset link has been sent.' });
});

// @route POST /api/auth/reset-password/:token
export const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetToken: hashed,
    resetTokenExpire: { $gt: Date.now() },
  });
  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired reset token');
  }
  if (!req.body.password || req.body.password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }
  user.password = req.body.password;
  user.resetToken = undefined;
  user.resetTokenExpire = undefined;
  await user.save();
  res.json({ message: 'Password reset successful. You can now log in.' });
});

// @route POST /api/auth/resend-verification
export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.isVerified) return res.json({ message: 'Already verified' });
  const rawToken = user.generateToken('verify');
  await user.save();
  const verifyUrl = `${clientUrl()}/verify-email/${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your E-Verse account',
    text: `Verify: ${verifyUrl}`,
    html: emailTemplate('Verify your email', 'Confirm your email to start competing.', {
      url: verifyUrl,
      label: 'Verify Email',
    }),
  });
  res.json({ message: 'Verification email resent' });
});

export { publicUser };
