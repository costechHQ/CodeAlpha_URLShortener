import { Router } from 'express';
import db from '../db.js';
import { generateCode } from '../utils/generateCode.js';
import { isValidUrl } from '../utils/validateUrl.js';

const router = Router();

const findByUrl = db.query('SELECT code FROM urls WHERE original_url = ?');
const findByCode = db.query('SELECT id FROM urls WHERE code = ?');
const insertUrl = db.query('INSERT INTO urls (code, original_url) VALUES (?, ?)');
const countClick = db.query('UPDATE urls SET clicks = clicks + 1 WHERE code = ? RETURNING original_url');
const findStats = db.query('SELECT code, original_url, clicks, created_at FROM urls WHERE code = ?');

router.post('/api/shorten', (req, res) => {
  const { url } = req.body ?? {};

  if (!isValidUrl(url)) {
    return res.status(400).json({ error: 'Please provide a valid http or https URL' });
  }

  const baseUrl = `${req.protocol}://${req.get('host')}`;

  const existing = findByUrl.get(url);
  if (existing) {
    return res.status(200).json({
      code: existing.code,
      short_url: `${baseUrl}/${existing.code}`,
      original_url: url,
    });
  }

  let code;
  do {
    code = generateCode();
  } while (findByCode.get(code));

  insertUrl.run(code, url);

  res.status(201).json({
    code,
    short_url: `${baseUrl}/${code}`,
    original_url: url,
  });
});

router.get('/:code', (req, res) => {
  const row = countClick.get(req.params.code);

  if (!row) {
    return res.status(404).json({ error: 'Short URL not found' });
  }

  res.redirect(302, row.original_url);
});

router.get('/api/stats/:code', (req, res) => {
  const stats = findStats.get(req.params.code);

  if (!stats) {
    return res.status(404).json({ error: 'Short URL not found' });
  }

  res.json(stats);
});

export default router;