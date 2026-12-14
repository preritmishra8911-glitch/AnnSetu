const cron = require('node-cron');
const FoodListing = require('../models/FoodListing');
const Reservation = require('../models/Reservation');
const Delivery = require('../models/Delivery');
const { usersNear } = require('./geo');
const { notify, notifyMany, broadcast } = require('./notify');

const LIVE = ['available', 'partially_reserved', 'reserved'];

// every 5 minutes: warn about food expiring within the hour
async function expiryAlerts() {
  const now = new Date();
  const soon = new Date(now.getTime() + 60 * 60 * 1000);
  const listings = await FoodListing.find({ status: { $in: LIVE }, expiresAt: { $gt: now, $lte: soon }, expiryAlerted: false });

  for (const l of listings) {
    l.expiryAlerted = true;
    await l.save();
    const mins = Math.max(1, Math.round((l.expiresAt - now) / 60000));
    await notify(l.donor, 'expiry', `"${l.title}" expires in ${mins} min.`, '/donor');

    if (l.availableQuantity > 0) {
      const ngos = await usersNear('ngo', l.location.coordinates, 10);
      await notifyMany(ngos, 'expiry', `Last call: ${l.availableQuantity} portions of "${l.title}" expire in ${mins} min`, '/browse');
    }
    // NGOs that reserved but nobody picked up yet
    const pending = await Reservation.find({ listing: l._id, status: 'reserved' });
    for (const r of pending)
      await notify(r.ngo, 'expiry', `Pickup of "${l.title}" is still pending and the food expires in ${mins} min.`, '/reservations');
  }
}

// every 5 minutes: close listings that passed their expiry time
async function expireListings() {
  const now = new Date();
  const listings = await FoodListing.find({ status: { $in: ['available', 'partially_reserved', 'reserved'] }, expiresAt: { $lte: now } });
  for (const l of listings) {
    const hadPickedUp = await Reservation.countDocuments({ listing: l._id, status: 'picked_up' });
    // anything not yet picked up is lost
    const lost = await Reservation.find({ listing: l._id, status: 'reserved' });
    for (const r of lost) {
      r.status = 'expired';
      await r.save();
      await notify(r.ngo, 'expiry', `"${l.title}" expired before pickup.`, '/reservations');
    }
    await Delivery.updateMany({ listing: l._id, status: { $in: ['open', 'assigned'] } }, { status: 'cancelled' });
    if (hadPickedUp && l.availableQuantity === 0) l.status = 'completed';
    else l.status = 'expired';
    await l.save();
    broadcast('listing:update', l);
    if (l.status === 'expired' && l.availableQuantity > 0)
      await notify(l.donor, 'expiry', `"${l.title}" expired with ${l.availableQuantity} portions unclaimed.`, '/donor');
  }
}

module.exports = () => {
  cron.schedule('*/5 * * * *', () => expiryAlerts().catch((e) => console.error('expiryAlerts', e.message)));
  cron.schedule('*/5 * * * *', () => expireListings().catch((e) => console.error('expireListings', e.message)));
  console.log('Cron jobs scheduled (expiry alerts + auto-expire)');
};
