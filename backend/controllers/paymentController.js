import asyncHandler from 'express-async-handler';
import stripe from '../config/stripe.js';
import Registration from '../models/Registration.js';
import Tournament from '../models/Tournament.js';
import Team from '../models/Team.js';
import Notification from '../models/Notification.js';

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0];

// @route POST /api/payments/checkout  { registrationId }
export const createCheckoutSession = asyncHandler(async (req, res) => {
  const reg = await Registration.findById(req.body.registrationId).populate('team', 'name captain');
  if (!reg) {
    res.status(404);
    throw new Error('Registration not found');
  }
  if (String(reg.team.captain) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the team captain can pay');
  }
  if (reg.status !== 'approved') {
    res.status(400);
    throw new Error('Registration is not awaiting payment');
  }
  if (reg.paymentDeadline && reg.paymentDeadline < new Date()) {
    res.status(400);
    throw new Error('Payment window has expired');
  }

  const tournament = await Tournament.findById(reg.tournament);
  if (!tournament || tournament.entryFee <= 0) {
    res.status(400);
    throw new Error('This tournament has no entry fee');
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'usd',
          product_data: { name: `${tournament.name} entry — ${reg.team.name}` },
          unit_amount: Math.round(tournament.entryFee * 100),
        },
        quantity: 1,
      },
    ],
    success_url: `${clientUrl()}/tournaments/${tournament._id}?payment=success`,
    cancel_url: `${clientUrl()}/tournaments/${tournament._id}?payment=cancel`,
    metadata: { registrationId: String(reg._id) },
  });

  reg.stripeSessionId = session.id;
  await reg.save();
  res.json({ url: session.url, id: session.id });
});

// Shared logic to confirm a paid registration (called by webhook)
export const confirmPaidRegistration = async (registrationId, io) => {
  const reg = await Registration.findById(registrationId).populate('team', 'name captain');
  if (!reg || reg.paymentStatus === 'paid') return;
  reg.status = 'paid';
  reg.paymentStatus = 'paid';
  reg.paidAt = new Date();
  reg.paymentDeadline = undefined;
  await reg.save();

  const tournament = await Tournament.findById(reg.tournament);
  await Notification.create({
    user: tournament.organizer,
    type: 'payment',
    title: `${reg.team.name} paid the entry fee for ${tournament.name}`,
    link: `/tournaments/${tournament._id}`,
  });
  await Notification.create({
    user: reg.team.captain,
    type: 'payment',
    title: `Payment confirmed for ${tournament.name}`,
    link: `/tournaments/${tournament._id}`,
  });
  io?.to(`tournament:${tournament._id}`).emit('payment-confirmed', { registration: reg._id });
  io?.to(`user:${reg.team.captain}`).emit('payment-confirmed', { registration: reg._id });
};

// @route GET /api/payments/verify/:sessionId  (fallback manual verify after redirect)
export const verifySession = asyncHandler(async (req, res) => {
  const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
  const registrationId = session.metadata?.registrationId;
  if (!registrationId) {
    return res.json({ paid: false });
  }

  // Only the paying team's captain (or an admin) may confirm this session.
  const reg = await Registration.findById(registrationId).populate('team', 'captain');
  if (!reg) {
    res.status(404);
    throw new Error('Registration not found');
  }
  if (String(reg.team.captain) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to verify this payment');
  }

  if (session.payment_status === 'paid') {
    await confirmPaidRegistration(registrationId, req.app.get('io'));
    return res.json({ paid: true });
  }
  res.json({ paid: false });
});
