import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  const providedPass = req.headers['x-admin-password'];
  const expectedPass = process.env.ADMIN_PASSWORD;

  if (!expectedPass) {
    return res.status(500).json({ error: 'ADMIN_PASSWORD is not configured in Vercel.' });
  }

  if (!providedPass || providedPass !== expectedPass) {
    return res.status(401).json({ error: 'Unauthorized: Invalid caretaker password.' });
  }

  if (!process.env.DATABASE_URL) {
    return res.status(500).json({ error: 'DATABASE_URL missing on server.' });
  }

  const sql = neon(process.env.DATABASE_URL);

  try {
    if (req.method === 'GET') {
      const rows = await sql`
        SELECT
          id,
          reference_id,
          status,
          full_name,
          phone,
          package_type,
          package_label,
          TO_CHAR(check_in_date, 'YYYY-MM-DD') AS check_in_date,
          nights,
          adults,
          kids,
          total_amount_php,
          gcash_ref,
          notes,
          created_at
        FROM bookings
        ORDER BY check_in_date ASC, created_at DESC
        LIMIT 200;
      `;
      return res.status(200).json({ success: true, bookings: rows });
    }

    if (req.method === 'PATCH') {
      const { id, status, gcashRef } = req.body;
      const allowedStatuses = [
        'PENDING_PAYMENT_VERIFICATION',
        'RESERVED_PAY_ON_ARRIVAL',
        'CONFIRMED',
        'CHECKED_IN',
        'CANCELLED'
      ];

      if (!id || !allowedStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid booking ID or status.' });
      }

      const [updated] = await sql`
        UPDATE bookings
        SET
          status = ${status},
          gcash_ref = COALESCE(${gcashRef !== undefined ? gcashRef.trim() || null : null}, gcash_ref)
        WHERE id = ${id}
        RETURNING id, reference_id, status, gcash_ref;
      `;

      if (!updated) {
        return res.status(404).json({ error: 'Booking record not found.' });
      }

      return res.status(200).json({ success: true, booking: updated });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    console.error('Admin Bookings Error:', err);
    return res.status(500).json({ error: 'Database operation failed.' });
  }
}
