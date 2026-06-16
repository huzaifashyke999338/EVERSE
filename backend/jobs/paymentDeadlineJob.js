import cron from 'node-cron';
import Registration from '../models/Registration.js';
import Notification from '../models/Notification.js';
import { promoteNextWaitlisted } from '../utils/waitlist.js';

// Runs every minute: expire unpaid approved registrations past their 24h window,
// then auto-promote the next waitlisted team.
export const startPaymentDeadlineJob = (io) => {
  cron.schedule('* * * * *', async () => {
    try {
      const expired = await Registration.find({
        status: 'approved',
        paymentStatus: 'unpaid',
        paymentDeadline: { $lt: new Date() },
      }).populate('team', 'name captain');

      for (const reg of expired) {
        reg.status = 'expired';
        await reg.save();

        await Notification.create({
          user: reg.team.captain,
          type: 'registration',
          title: `Your slot expired — payment was not completed in time`,
          link: `/tournaments/${reg.tournament}`,
        });

        // free up the slot for the next waitlisted team
        await promoteNextWaitlisted(reg.tournament, io);
      }

      if (expired.length) {
        console.log(`[cron] Expired ${expired.length} unpaid registration(s)`);
      }
    } catch (err) {
      console.error('[cron] paymentDeadlineJob error:', err.message);
    }
  });
  console.log('[cron] Payment deadline job scheduled (every minute)');
};
