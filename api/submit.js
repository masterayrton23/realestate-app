import { neon } from '@neondatabase/serverless';

const TERMS_VERSION = '2026-12-v1'; // change this whenever the terms change

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const b = req.body || {};
  const text = (v, max = 250) => String(v ?? '').trim().slice(0, max);
  const required = ['fullName', 'email', 'phone', 'address', 'birthDate', 'interest', 'signature'];
  const clean = (s) => text(s).replace(/\s+/g, ' ').toLowerCase();

  if (required.some((k) => !text(b[k]))) return res.status(400).json({ error: 'Fill in all required fields.' });
  if (!/^\S+@\S+\.\S+$/.test(text(b.email))) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (b.agreed !== true) return res.status(400).json({ error: 'You need to agree to the terms.' });
  if (clean(b.signature) !== clean(b.fullName)) return res.status(400).json({ error: 'Signature must match your name.' });

  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`CREATE TABLE IF NOT EXISTS clients (
      id SERIAL PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, address TEXT,
      birth_date DATE, interest TEXT, budget TEXT, notes TEXT, signature TEXT,
      terms_version TEXT, ip TEXT, signed_at TIMESTAMPTZ DEFAULT now())`;
    const ip = text(req.headers['x-forwarded-for']).split(',')[0];
    const [row] = await sql`INSERT INTO clients
      (full_name,email,phone,address,birth_date,interest,budget,notes,signature,terms_version,ip)
      VALUES (${text(b.fullName,120)},${text(b.email,160)},${text(b.phone,30)},${text(b.address)},
      ${text(b.birthDate,10)},${text(b.interest,20)},${text(b.budget,60)},${text(b.notes,1000)},
      ${text(b.signature,120)},${TERMS_VERSION},${ip}) RETURNING id`;
    return res.status(200).json({ id: row.id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Could not save your form. Try again later.' });
  }
}
