const { getRoster } = require('../../lib/sheets');

module.exports = async function handler(req, res) {
  try {
    const data = await getRoster();
    res.status(200).json(data);
  } catch (e) {
    res.status(500).json({ error: (e && e.message) || 'Gagal memuat data' });
  }
};
