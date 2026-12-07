import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!process.env.DATABASE_URL) {
    return res.status(500).json({ error: 'Database configuration missing on server.' });
  }

  try {
    const {
      fullName,
      phone,
      email,
      bookingType,
      checkInDate,
      nights,
      adults,
      kids,
      gcashRef,
      notes
    } = req.body;

    if (!fullName || !phone || !bookingType || !checkInDate) {
      return res.status(400).json({ error: 'Please fill in all required fields.' });
    }

    const numAdults = Math.max(1, parseInt(adults || 1, 10));
    const numKids = Math.max(0, parseInt(kids || 0, 10));
    const numNights = bookingType.startsWith('overnight')
      ? Math.max(1, parseInt(nights || 1, 10))
      : 0;

    let totalAmount = 0;
    let packageLabel = '';

    switch (bookingType) {
      case 'day_swim':
        packageLabel = 'Day Swim Walk-In (9:00 AM – 5:00 PM)';
        totalAmount = numAdults * 200 + numKids * 150;
        break;
      case 'night_swim':
        packageLabel = 'Night Swim Walk-In (6:00 PM – 12:00 AM)';
        totalAmount = numAdults * 200 + numKids * 150;
        break;
      case 'overnight_fan':
        packageLabel = `Overnight Fan Cottage (${numNights} night/s, No Entrance/Corkage Fee)`;
        totalAmount = 2000 * numNights;
        break;
      case 'overnight_ac':
        packageLabel = `Overnight Air-Conditioned Room (${numNights} night/s, No Entrance/Corkage Fee)`;
        totalAmount = 3500 * numNights;
        break;
      default:
        return res.status(400).json({ error: 'Invalid booking type selected.' });
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const referenceId = `MM-${new Date().getFullYear()}-${randomCode}`;
    const status = gcashRef?.trim()
      ? 'PENDING_PAYMENT_VERIFICATION'
      : 'RESERVED_PAY_ON_ARRIVAL';

    const sql = neon(process.env.DATABASE_URL);

    const [inserted] = await sql`
      INSERT INTO bookings (
        reference_id,
        status,
        full_name,
        phone,
        email,
        package_type,
        package_label,
        check_in_date,
        nights,
        adults,
        kids,
        total_amount_php,
        gcash_ref,
        notes
      ) VALUES (
        ${referenceId},
        ${status},
        ${fullName.trim()},
        ${phone.trim()},
        ${email ? email.trim() : null},
        ${bookingType},
        ${packageLabel},
        ${checkInDate},
        ${numNights},
        ${numAdults},
        ${numKids},
        ${totalAmount},
        ${gcashRef ? gcashRef.trim() : null},
        ${notes ? notes.trim() : null}
      )
      RETURNING id, reference_id, status, created_at;
    `;

    const bookingRecord = {
      id: inserted.id,
      referenceId: inserted.reference_id,
      status: inserted.status,
      resort: 'Montaña Mistica Private Resort - Malagundi Point, Lobo, Batangas',
      guest: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email || 'N/A'
      },
      schedule: {
        packageLabel,
        checkInDate,
        nights: numNights,
        guests: `${numAdults} Adult(s), ${numKids} Kid(s) (3ft & below free)`
      },
      payment: {
        totalAmountPHP: totalAmount,
        gcashReference: gcashRef?.trim() || 'Not provided (Pay at Resort / Follow up via SMS)'
      },
      notes: notes?.trim() || 'None',
      createdAt: inserted.created_at
    };

    return res.status(200).json({
      success: true,
      booking: bookingRecord
    });
  } catch (err) {
    console.error('Neon Booking Error:', err);
    return res.status(500).json({ error: 'Could not save booking to database. Please try again.' });
  }
}
