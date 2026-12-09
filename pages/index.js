import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';

export default function Home() {
  const [roster, setRoster] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [nama, setNama] = useState('');
  const [feedback, setFeedback] = useState(null); // { kind, icon, title, msg }
  const [busy, setBusy] = useState(false);

  const muatDaftar = useCallback(() => {
    setLoadError('');
    fetch('/api/roster')
      .then(r => r.json())
      .then(data => {
        if (data && data.error) { setLoadError(data.error); setRoster([]); return; }
        setRoster((data && data.roster) || []);
      })
      .catch(e => setLoadError('Gagal memuat daftar siswa: ' + (e && e.message ? e.message : e)));
  }, []);

  useEffect(() => { muatDaftar(); }, [muatDaftar]);

  async function kirim() {
    if (!nama) return;
    setBusy(true);
    setFeedback({ kind: 'loading', msg: 'Memproses...' });
    try {
      const res = await fetch('/api/absen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama })
      });
      const data = await res.json();
      if (data.ok && !data.already) {
        setFeedback({ kind: 'ok', icon: '✔', title: data.nama, msg: 'Tercatat pukul ' + data.jam });
      } else if (data.ok && data.already) {
        setFeedback({ kind: 'warn', icon: '⚠', title: data.nama, msg: data.message });
      } else {
        setFeedback({ kind: 'err', icon: '✖', title: '', msg: data.message });
      }
      muatDaftar();
      setNama('');
    } catch (e) {
      setFeedback({ kind: 'err', icon: '✖', title: '', msg: 'Terjadi kesalahan: ' + (e && e.message ? e.message : e) });
    }
    setBusy(false);
    setTimeout(() => setFeedback(null), 3000);
  }

  return (
    <div className="wrap">
      <Head>
        <title>Absensi PKL</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <h1>Absensi PKL</h1>
      <p className="sub">Pilih nama kamu dari daftar, lalu tekan tombol Absen.</p>

      <select value={nama} onChange={e => setNama(e.target.value)} disabled={busy || !!loadError}>
        <option value="">
          {loadError ? 'Daftar belum tersedia' : roster.length === 0 ? 'Memuat daftar siswa...' : '-- Pilih nama kamu --'}
        </option>
        {roster.map((s, i) => (
          <option value={s.nama} key={i} disabled={s.sudahAbsen}>
            {s.nama}{s.sudahAbsen ? ' (sudah absen)' : ''}
          </option>
        ))}
      </select>

      <button className="submit" disabled={busy || !nama} onClick={kirim}>Absen Sekarang</button>

      {loadError && (
        <div id="feedback" className="err">
          <div className="big">{'✖'}</div>
          <div className="msg">{loadError}</div>
        </div>
      )}

      {feedback && (
        <div id="feedback" className={feedback.kind}>
          {feedback.kind === 'loading' ? (
            <div className="loading">{feedback.msg}</div>
          ) : (
            <>
              <div className="big">{feedback.icon}</div>
              {feedback.title ? <div className="name">{feedback.title}</div> : null}
              <div className="msg">{feedback.msg}</div>
            </>
          )}
        </div>
      )}

      <p className="hint">Nama yang sudah absen hari ini ditandai dan tidak bisa dipilih lagi.</p>
    </div>
  );
}
