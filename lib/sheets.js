const { google } = require('googleapis');

const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli',
  'Agustus','September','Oktober','November','Desember'];

const COL_NO = 2;      // kolom B (1-indexed)
const COL_NAMA = 3;    // kolom C
const COL_SEKOLAH = 4; // kolom D
const COL_HP = 5;      // kolom E
const COL_DAY1 = 6;    // kolom F = tanggal 1
const MARK_SYMBOL = '✔'; // ganti ke '●' kalau mau titik besar

function jakartaParts() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const map = {};
  fmt.formatToParts(new Date()).forEach(p => { map[p.type] = p.value; });
  return { year: Number(map.year), month: Number(map.month) - 1, day: Number(map.day) };
}

function jamJakarta() {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta'
  }).format(new Date());
}

function normalize(s) {
  return (s || '').toString().trim().toLowerCase().replace(/\s+/g, ' ');
}

async function getSheetsApi() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY || '';
  const key = rawKey.replace(/\\n/g, '\n');
  if (!email || !key) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY belum diatur di environment variables.');
  }
  const auth = new google.auth.JWT(email, null, key, ['https://www.googleapis.com/auth/spreadsheets']);
  await auth.authorize();
  return google.sheets({ version: 'v4', auth });
}

async function findMonthSheetTitle(sheetsApi, spreadsheetId, parts) {
  const meta = await sheetsApi.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties.title' });
  const titles = (meta.data.sheets || []).map(s => s.properties.title);
  const bulanNama = BULAN[parts.month];
  const wanted = ('Absensi PKL ' + bulanNama + ' ' + parts.year).toLowerCase();
  let found = titles.find(t => t.trim().toLowerCase() === wanted);
  if (!found) found = titles.find(t => t.toLowerCase().indexOf(bulanNama.toLowerCase()) !== -1);
  return found || null;
}

async function loadGrid(sheetsApi, spreadsheetId, title) {
  const res = await sheetsApi.spreadsheets.values.get({
    spreadsheetId, range: `'${title}'!A1:AK60`
  });
  return res.data.values || [];
}

function findHeaderRowIndex(grid) {
  for (let r = 0; r < Math.min(15, grid.length); r++) {
    const row = grid[r] || [];
    const b = (row[1] || '').toString().trim().toLowerCase();
    const c = (row[2] || '').toString().trim().toLowerCase();
    if (b === 'no' && c === 'nama') return r;
  }
  return -1;
}

async function getRoster() {
  const spreadsheetId = process.env.SPREADSHEET_ID;
  const parts = jakartaParts();
  const sheetsApi = await getSheetsApi();
  const title = await findMonthSheetTitle(sheetsApi, spreadsheetId, parts);
  if (!title) {
    return { error: `Tab "Absensi PKL ${BULAN[parts.month]} ${parts.year}" belum ada. Duplikat tab bulan sebelumnya lalu ganti namanya.` };
  }
  const grid = await loadGrid(sheetsApi, spreadsheetId, title);
  const headerIdx = findHeaderRowIndex(grid);
  if (headerIdx === -1) return { error: `Header (No, Nama, ...) tidak ditemukan di sheet "${title}".` };

  const col = COL_DAY1 + (parts.day - 1);
  const dayColIdx = col - 1; // index 0-based di array grid

  const roster = [];
  for (let r = headerIdx + 1; r < grid.length; r++) {
    const row = grid[r] || [];
    const nama = row[2];
    if (!nama) break;
    const sudahAbsen = !!(row[dayColIdx] && String(row[dayColIdx]).trim());
    roster.push({ no: row[1], nama: String(nama).trim(), sekolah: row[3], hp: row[4], sudahAbsen });
  }
  return { sheetName: title, roster };
}

async function markAttendance(inputName) {
  const spreadsheetId = process.env.SPREADSHEET_ID;
  const parts = jakartaParts();
  const sheetsApi = await getSheetsApi();
  const title = await findMonthSheetTitle(sheetsApi, spreadsheetId, parts);
  if (!title) {
    return { ok: false, message: `Tab "Absensi PKL ${BULAN[parts.month]} ${parts.year}" belum ada di spreadsheet.` };
  }
  const grid = await loadGrid(sheetsApi, spreadsheetId, title);
  const headerIdx = findHeaderRowIndex(grid);
  if (headerIdx === -1) return { ok: false, message: `Header tidak ditemukan di sheet "${title}".` };

  const target = normalize(inputName);
  let targetRowIdx = -1, namaAsli = null;
  for (let r = headerIdx + 1; r < grid.length; r++) {
    const row = grid[r] || [];
    const nama = row[2];
    if (!nama) break;
    if (normalize(nama) === target) { targetRowIdx = r; namaAsli = String(nama).trim(); break; }
  }
  if (targetRowIdx === -1) {
    return { ok: false, message: `Nama "${inputName}" tidak ditemukan di daftar siswa bulan ini.` };
  }

  const col = COL_DAY1 + (parts.day - 1);
  const sheetRowNumber = targetRowIdx + 1; // grid[0] === baris 1 di sheet
  const cellRange = `'${title}'!R${sheetRowNumber}C${col}`;

  const jam = jamJakarta();
  const existingRes = await sheetsApi.spreadsheets.values.get({ spreadsheetId, range: cellRange });
  const existingVal = ((existingRes.data.values || [[]])[0] || [])[0];
  if (existingVal && String(existingVal).trim()) {
    return { ok: true, already: true, nama: namaAsli, jam, message: `Sudah tercatat hari ini (${existingVal}).` };
  }

  await sheetsApi.spreadsheets.values.update({
    spreadsheetId, range: cellRange, valueInputOption: 'RAW',
    requestBody: { values: [[MARK_SYMBOL + ' ' + jam]] }
  });

  return { ok: true, already: false, nama: namaAsli, jam };
}

module.exports = { getRoster, markAttendance };
