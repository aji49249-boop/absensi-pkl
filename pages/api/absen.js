const { markAttendance } = require('../../lib/sheets');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, message: 'Metode tidak didukung' });
    return;
  }
  try {
    const nama = (req.body && req.body.nama) || '';
    if (!nama.trim()) {
      res.status(400).json({ ok: false, message: 'Nama wajib diisi' });
      return;
    }
    const result = await markAttendance(nama);
    res.status(200).json(result);
  } catch (e) {
    res.status(500).json({ ok: false, message: (e && e.message) || 'Terjadi kesalahan server' });
  }
};
