// Shared by the public site (index.html) and the editor (admin.html).
const WEJ = (() => {
  const KEY = 'west-end-jazz-draft';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  // Only let safe addresses reach the page.
  const link = u => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
  const image = u => (/^(images\/[\w.-]+|https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(u || '') ? u : '');

  // Which part of the banner photo stays in view when its edges are trimmed.
  const focus = f => ({ left: '15% 40%', right: '85% 40%' }[f] || '50% 40%');

  const day = iso => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => { const n = new Date(); return [n.getFullYear(), n.getMonth() + 1, n.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
  const date = (iso, opt = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) => (iso ? day(iso).toLocaleDateString('en-CA', opt) : '');
  const time = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

  // Accepts any common YouTube link, or a bare 11-character video id.
  function youtube(text) {
    text = String(text || '').trim();
    if (/^[\w-]{11}$/.test(text)) return { id: text, start: 0 };
    let u; try { u = new URL(/^https?:/i.test(text) ? text : 'https://' + text); } catch { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = '';
    if (host === 'youtu.be') id = u.pathname.slice(1, 12);
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/) || [])[1] || '';
    if (!/^[\w-]{11}$/.test(id)) return null;
    const t = u.searchParams.get('t') || u.searchParams.get('start') || '';
    const p = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) || [];
    return { id, start: (+p[1] || 0) * 3600 + (+p[2] || 0) * 60 + (+p[3] || 0) };
  }
  function playlist(text) {
    text = String(text || '').trim();
    const id = (text.match(/[?&]list=([\w-]+)/) || [])[1] || text;
    return /^[A-Za-z][\w-]{11,}$/.test(id) ? id : '';
  }
  // Web address of a single Instagram post or reel, or ''.
  function instagram(text) {
    const m = String(text || '').trim().match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/i);
    return m ? `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/` : '';
  }
  const thumb = id => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;

  function tidy(d) {
    d = d && typeof d === 'object' ? d : {};
    const c = d.contact || {};
    // Shows saved before venues moved onto each show use the usual venue.
    const events = (Array.isArray(d.events) ? d.events : []).map(e => (e.venue === undefined ? { ...e, venue: c.venue || '', address: c.address || '', parking: c.parking || '' } : e));
    return { ...d, contact: c, events, broadcasts: Array.isArray(d.broadcasts) ? d.broadcasts : [], videos: Array.isArray(d.videos) ? d.videos : [], photos: Array.isArray(d.photos) ? d.photos : [] };
  }
  const published = () => tidy(clone(window.SITE_DATA || {}));
  function draft() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (!d) return null;
      // Once this exact version is on the website, the draft has done its job.
      if (published().updated === d.updated) { localStorage.removeItem(KEY); return null; }
      return tidy(d);
    } catch { return null; }
  }
  // "base" remembers which published version the changes started from.
  const save = d => { if (d.base === undefined) d.base = published().updated || ''; d.updated = new Date().toISOString(); localStorage.setItem(KEY, JSON.stringify(d)); };
  const discard = () => localStorage.removeItem(KEY);
  const toFile = d => 'window.SITE_DATA = ' + JSON.stringify({ ...d, base: undefined }, null, 2) + ';\n';
  function fromFile(text) {
    const d = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); // parsed as data, never run
    if (!Array.isArray(d.events) || !Array.isArray(d.videos)) throw new Error('Not a West End Jazz file');
    return tidy(d);
  }

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  // Days a weekly broadcast airs, in week order. Older saved files have a single "day".
  const airdays = b => DAYS.filter(d => (Array.isArray(b.days) ? b.days : [b.day]).includes(d));
  function daytext(b) {
    const d = airdays(b);
    if (d.length === 7) return 'Every Day';
    if (d.join() === DAYS.slice(0, 5).join()) return 'Weekdays';
    const s = d.map(x => x + 's');
    return s.length < 2 ? s.join('') : s.slice(0, -1).join(', ') + ' and ' + s.at(-1);
  }
  function airtime(b) {
    const when = b.repeat === 'once' ? date(b.date, { weekday: 'long', month: 'long', day: 'numeric' }) : daytext(b);
    if (when && b.time) return `${when}, ${time(b.time)}`;
    if (when) return `${when}, Time to Be Confirmed`;
    if (b.time) return `${time(b.time)}, Day to Be Confirmed`;
    return 'Day and Time to Be Confirmed';
  }
  const STATUS = { sale: 'Tickets on Sale', soon: 'Tickets Coming Soon', soldout: 'Sold Out', cancelled: 'Cancelled', hidden: 'Hidden from the website' };
  return { esc, clone, link, image, focus, today, date, time, youtube, playlist, instagram, thumb, published, draft, save, discard, toFile, fromFile, airtime, airdays, DAYS, STATUS };
})();
