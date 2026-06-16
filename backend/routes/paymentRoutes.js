import express from 'express';
import stripe from '../config/stripe.js';
import {
  createCheckoutSession,
  verifySession,
  confirmPaidRegistration,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/checkout', protect, createCheckoutSession);
router.get('/verify/:sessionId', protect, verifySession);

// Stripe webhook handler (mounted with express.raw in server.js BEFORE json parsing)
export const webhookHandler = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    if (process.env.STRIPE_WEBHOOK_SECRET) {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } else {
      // dev fallback: trust the body (NOT for production)
      event = JSON.parse(req.body.toString());
    }
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const regId = session.metadata?.registrationId;
    if (regId) {
      try {
        await confirmPaidRegistration(regId, req.app.get('io'));
      } catch (e) {
        console.error('Failed to confirm registration:', e.message);
      }
    }
  }

  res.json({ received: true });
};

export default router;
