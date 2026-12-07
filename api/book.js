import { neon } from '@neondatabase/serverless';

const PROMO_PACKAGES = {
  promo_20: { label: 'Exclusive Promo (Up to 20 Pax + Rooms)', rate: 12000, isNightly: true },
  promo_25: { label: 'Exclusive Promo (Up to 25 Pax + Rooms)', rate: 13500, isNightly: true },
  promo_30: { label: 'Exclusive Promo (Up to 30 Pax + Rooms)', rate: 15000, isNightly: true },
  promo_35: { label: 'Exclusive Promo (Up to 35 Pax + Rooms)', rate: 16500, isNightly: true },
  promo_40: { label: 'Exclusive Promo (Up to 40 Pax + Rooms)', rate: 18000, isNightly: true },
  promo_45: { label: 'Exclusive Promo (Up to 45 Pax + Rooms)', rate: 19500, isNightly: true },
  promo_50: { label: 'Exclusive Promo (Up to 50 Pax + Rooms)', rate: 22000, isNightly: true },
  promo_55: { label: 'Exclusive Promo (Up to 55 Pax + Rooms)', rate: 23500, isNightly: true },
  promo_60: { label: 'Exclusive Promo (Up to 60 Pax + Rooms)', rate: 25000, isNightly: true },
  promo_65: { label: 'Exclusive Promo (Up to 65 Pax + Rooms)', rate: 26500, isNightly: true },
  promo_70: { label: 'Exclusive Promo (Up to 70 Pax + Rooms)', rate: 28000, isNightly: true },
  promo_75: { label: 'Exclusive Promo (Up to 75 Pax + Rooms)', rate: 29500, isNightly: true },
  promo_80: { label: 'Exclusive Promo (Up to 80 Pax + Rooms)', rate: 31000, isNightly: true },
  promo_85: { label: 'Exclusive Promo (Up to 85 Pax + Rooms)', rate: 32500, isNightly: true }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      bookingType,
      checkInDate,
      nights = 1,
      adults = 1,
      kids = 0,
      fullName,
      phone,
      gcashRef = '',
      notes = ''
    } = req.body || {};

    if (!fullName || !phone || !checkInDate || !bookingType) {
      return res.status(400).json({ error: 'Missing required booking fields.' });
    }

    const parsedNights = Math.max(1, Math.min(30, parseInt(nights, 10) || 1));
    const parsedAdults = Math.max(1, Math.min(100, parseInt(adults, 10) || 1));
    const parsedKids = Math.max(0, Math.min(60, parseInt(kids, 10) || 0));

    let packageLabel = '';
    let totalAmountPHP = 0;

    if (PROMO_PACKAGES[bookingType]) {
      const pkg = PROMO_PACKAGES[bookingType];
      packageLabel = pkg.label;
      totalAmountPHP = parsedNights * pkg.rate;
    } else if (bookingType === 'overnight_ac') {
      packageLabel = 'Overnight Air-Con Room';
      totalAmountPHP = parsedNights * 3500;
    } else if (bookingType === 'overnight_fan') {
      packageLabel = 'Overnight Fan Cottage';
      totalAmountPHP = parsedNights * 2000;
    } else if (bookingType === 'day_swim') {
      packageLabel = 'Day Swim (9 AM - 5 PM)';
      totalAmountPHP = parsedAdults * 200 + parsedKids * 150;
    } else if (bookingType === 'night_swim') {
      packageLabel = 'Night Swim (6 PM - 12 AM)';
      totalAmountPHP = parsedAdults * 200 + parsedKids * 150;
    } else {
      return res.status(400).json({ error: 'Invalid package selected.' });
    }

    const refSuffix = Math.floor(1000 + Math.random() * 9000);
    const referenceId = `MM-2026-${refSuffix}`;

    const sql = neon(process.env.DATABASE_URL);
    await sql`
      INSERT INTO bookings (
        reference_id, full_name, phone, booking_type, package_label,
        check_in_date, nights, adults, kids, total_amount_php,
        gcash_ref, notes, status
      ) VALUES (
        ${referenceId}, ${fullName.trim()}, ${phone.trim()}, ${bookingType}, ${packageLabel},
        ${checkInDate}, ${parsedNights}, ${parsedAdults}, ${parsedKids}, ${totalAmountPHP},
        ${gcashRef.trim() || 'N/A'}, ${notes.trim() || 'None'}, 'PENDING'
      )
    `;

    return res.status(200).json({
      booking: {
        referenceId,
        guest: { fullName: fullName.trim(), phone: phone.trim() },
        schedule: {
          packageLabel,
          checkInDate,
          guests: `${parsedAdults} Adult(s), ${parsedKids} Kid(s) • ${parsedNights} Night(s)`
        },
        payment: {
          totalAmountPHP,
          gcashReference: gcashRef.trim() || 'N/A'
        },
        notes: notes.trim() || 'None'
      }
    });
  } catch (err) {
    console.error('Booking error:', err);
    return res.status(500).json({ error: 'Server error while saving booking.' });
  }
}