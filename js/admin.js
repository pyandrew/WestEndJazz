{
  const { esc, image, link, date, time } = WEJ;
  const $ = id => document.getElementById(id);
  let saved = WEJ.draft(), data = saved || WEJ.published(), dirty = !!saved, tab = 'events', timer;
  // mode: 'manual' (no sign-in on this host), 'setup', 'login' or 'in'
  let mode = '', ready = true;
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const today = WEJ.today(), thisYear = +today.slice(0, 4);
  const TABS = { events: 'Shows', videos: 'Videos', photos: 'Photos', broadcasts: 'Radio and TV', contact: 'Contact Details', publish: 'Publish' };
  const BANNER = 'images/bandstand.jpg'; // used until a banner photo is chosen
  const opts = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${k === String(v ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const field = (name, label, control, w = '', help = '') => `<label class="f ${w}" data-f="${name}"><span>${label}</span>${control}${help ? `<small>${help}</small>` : ''}</label>`;
  const input = (name, v, type = 'text', more = '') => `<input name="${name}" type="${type}" value="${esc(v ?? '')}" ${more}>`;
  const area = (name, v) => `<textarea name="${name}">${esc(v ?? '')}</textarea>`;

  function toast(msg, undo) {
    clearTimeout(timer); $('toast').hidden = false; $('toast').innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
    if (undo) $('toast').querySelector('button').onclick = () => { undo(); $('toast').hidden = true; };
    timer = setTimeout(() => { $('toast').hidden = true; }, undo ? 12000 : 5000);
  }
  // Talks to api.php. On a host without PHP there is no answer, and the editor saves a file instead.
  async function api(action, body = {}) {
    try {
      const r = await fetch('api.php?action=' + action, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-WEJ': '1' }, body: JSON.stringify(body) });
      return { ...(await r.json()), status: r.status };
    } catch { return { ok: false, status: 0, error: 'The website didn’t answer. Please check your internet connection and try again.' }; }
  }
  const pass = (name, label, auto) => field(name, label, input(name, '', 'password', `autocomplete="${auto}"`));
  const gates = {
    setup: () => `<div class="head"><h2>Choose Your Password</h2></div>${ready ? `<form class="plain gate" data-gate="setup" novalidate>${field('code', 'Setup code', input('code', '', 'text', 'autocomplete="off"'), '', 'The code in the setup-code.php file on the web host.')}${pass('password', 'New password', 'new-password')}${pass('again', 'New password again', 'new-password')}<p class="f">Use at least 12 characters. Three or four words together work well.</p><div class="f"><button class="btn">Save Password</button></div></form>`
      : '<p>This website needs a setup code first. The README explains how to add one on the web host. Then reload this page.</p>'}`,
    login: () => `<div class="head"><h2>Sign in</h2></div><form class="plain gate" data-gate="login" novalidate>${pass('password', 'Password', 'current-password')}<div class="f"><button class="btn">Sign in</button></div></form>${dirty ? '<p>Your unpublished changes are safe on this computer.</p>' : ''}`
  };
  async function publish(force) {
    const main = document.querySelector('main'); main.inert = true; $('state').textContent = 'Publishing. Please keep this page open.';
    let r = { ok: true };
    // Photos go up one at a time, then the rest of the website.
    for (const item of [...data.events, ...data.photos, data.banner || {}]) {
      if (!/^data:/.test(item.image || '')) continue;
      r = await api('photo', { image: item.image });
      if (!r.ok) break;
      item.image = r.image;
    }
    if (r.ok) r = await api('publish', { data: { ...data, base: undefined }, base: data.base ?? WEJ.published().updated ?? '', force: !!force });
    main.inert = false;
    if (r.ok) { window.SITE_DATA = r.data; WEJ.discard(); data = WEJ.published(); dirty = false; draw(); return toast('Published. Your changes are on the website now.'); }
    if (r.status === 401) mode = 'login';
    draw();
    if (r.status !== 409) return toast(r.error);
    // Fetch their version, so throwing away these changes shows it.
    try { window.SITE_DATA = WEJ.fromFile(await (await fetch('data/site-data.js?' + Date.now())).text()); } catch { /* keep what we have */ }
    openForm('The Website Has Changed', '<p class="f">Someone published from another computer after you started. If you publish now, your version replaces theirs. To keep theirs, cancel, then choose Throw Away My Changes.</p>', () => { publish(true); }, 'Publish My Version');
  }

  // Makes a change, saves it in this browser, and offers Undo.
  function commit(msg, change) {
    const before = WEJ.clone(data), was = dirty;
    change();
    try { WEJ.save(data); dirty = true; } catch { data = before; draw(); toast('There isn’t enough room to save that. Try a smaller photo.'); return false; }
    draw();
    toast(msg, () => { data = before; dirty = was; if (was) WEJ.save(data); else WEJ.discard(); draw(); });
    return true;
  }

  const lists = {
    events() {
      const next = thisYear + 1, years = [...new Set([String(next), ...data.events.map(e => (e.date || '').slice(0, 4))])].filter(Boolean).sort().reverse();
      return `<div class="head"><h2>Shows</h2><button class="btn" data-do="add">Add a Show</button></div>
        <p class="help">New to this? See <a href="help.html">How to Add a Show</a>, with pictures and a short video.</p>
        ${data.events.some(e => e.sample) ? '<p>Shows marked “Sample” are examples. Edit one to make it real, or <button class="btn line" data-do="samples">Remove All Samples</button></p>' : ''}
        ${years.map(y => `<h3 class="y">${y}</h3>` + (data.events.filter(e => (e.date || '').startsWith(y)).sort((a, b) => a.date.localeCompare(b.date)).map(e => `<div class="item">${image(e.image) ? `<img src="${esc(image(e.image))}" alt="">` : '<i></i>'}
          <div><b>${esc(e.title)}</b>${esc(date(e.date))}${e.venue ? `<br>${esc(e.venue)}` : ''}<br>${esc(e.date < today ? 'Past show' : WEJ.STATUS[e.status] || '')}${e.sample ? '<br><span class="tag">Sample</span>' : ''}</div>
          <div class="acts"><button class="btn line" data-do="edit" data-id="${esc(e.id)}">Edit</button><button class="btn line" data-do="copy" data-id="${esc(e.id)}">Copy to New Date</button><button class="btn line" data-do="del" data-id="${esc(e.id)}">Delete</button></div></div>`).join('') || '<p>No shows yet.</p>')).join('')}`;
    },
    videos: () => `<div class="head"><h2>Videos</h2><button class="btn" data-do="add">Add a Video</button></div><p>Upload to YouTube as usual, then add the link here. Videos appear on the website in this order.</p>
      ${data.videos.map((v, i) => `<div class="item"><img src="${esc(WEJ.thumb(v.id))}" alt="" loading="lazy"><div><b>${esc(v.title)}</b>${esc(v.category)}${v.id === data.featuredVideo ? '<br><span class="tag">Main video</span>' : ''}</div>
        <div class="acts"><button class="btn line" data-do="up" data-id="${esc(v.id)}"${i ? '' : ' disabled'}>Move Up</button><button class="btn line" data-do="edit" data-id="${esc(v.id)}">Edit</button><button class="btn line" data-do="del" data-id="${esc(v.id)}">Delete</button></div></div>`).join('')}`,
    photos: () => `<div class="head"><h2>Banner Photo</h2></div><p>The big picture at the top of the home page.</p>
      <div class="item banner"><img src="${esc(image(data.banner?.image) || BANNER)}" alt=""><div><b>${image(data.banner?.image) ? 'Your Photo' : 'Original Photo'}</b></div>
        <div class="acts"><button class="btn line" data-do="banner">Change Photo</button>${image(data.banner?.image) ? '<button class="btn line" data-do="unbanner">Use Original Photo</button>' : ''}</div></div>
      <div class="head second"><h2>Photos</h2><button class="btn" data-do="add">Add a Photo</button></div><p>Add a photo from your computer, or paste the link to an Instagram post. The first photo is shown largest.</p>
      ${data.photos.map((p, i) => `<div class="item">${image(p.image) ? `<img src="${esc(image(p.image))}" alt="">` : '<i></i>'}<div><b>${esc(p.caption || 'No caption')}</b>${WEJ.instagram(p.post) ? 'Instagram post' : ''}</div>
        <div class="acts"><button class="btn line" data-do="up" data-id="${esc(p.id)}"${i ? '' : ' disabled'}>Move Up</button><button class="btn line" data-do="edit" data-id="${esc(p.id)}">Edit</button><button class="btn line" data-do="del" data-id="${esc(p.id)}">Delete</button></div></div>`).join('')}`,
    broadcasts: () => `<div class="head"><h2>Radio and TV</h2><button class="btn" data-do="add">Add a Broadcast</button></div><p>Add a weekly time slot, or a single date for a special program. Single dates disappear from the website once they have passed.</p>
      ${data.broadcasts.map(b => `<div class="item"><i></i><div><b>${esc(WEJ.airtime(b))}</b>${b.kind === 'tv' ? 'TV' : 'Radio'}: ${esc(b.station)}<br>${esc(b.title)}</div><div class="acts"><button class="btn line" data-do="edit" data-id="${esc(b.id)}">Edit</button><button class="btn line" data-do="del" data-id="${esc(b.id)}">Delete</button></div></div>`.replace('<i></i>', `<b>${b.kind === 'tv' ? 'TV' : 'Radio'}</b>`)).join('')}`,
    contact() {
      const c = data.contact;
      return `<div class="head"><h2>Contact Details</h2></div><form class="plain" id="contact" novalidate>${field('phone', 'Phone', input('phone', c.phone, 'tel'), 'w3')}${field('email', 'Email', input('email', c.email, 'email'), 'w3')}
        ${field('venue', 'Usual venue', input('venue', c.venue), '', 'These three are filled in when you add a new show. Changing them here doesn’t change shows you’ve already added.')}${field('address', 'Usual venue address', input('address', c.address))}${field('parking', 'Usual venue parking', input('parking', c.parking))}${field('policy', 'Ticket policy', area('policy', c.policy))}
        ${field('instagram', 'Instagram page link', input('instagram', c.instagram, 'url'))}${field('youtubeChannel', 'YouTube channel link', input('youtubeChannel', c.youtubeChannel, 'url'))}${field('youtubePlaylist', 'YouTube playlist for “Newest Uploads”', input('youtubePlaylist', c.youtubePlaylist), '', 'This plays your newest uploads automatically. To show jazz only, make a jazz playlist on YouTube and paste its link here.')}
        <div class="f"><button class="btn">Save Contact Details</button></div></form>`;
    },
    publish: () => `<div class="head"><h2>Publish</h2></div>${dirty ? '' : '<p>You have no unpublished changes.</p>'}
      ${mode === 'in' ? `<ol class="steps"><li>Look over your changes. Only you can see them.<br><a class="btn line" href="index.html">See the Website</a></li>
      <li>Put them on the website for everyone.<br><button class="btn" data-do="publish"${dirty ? '' : ' disabled'}>Publish Now</button></li></ol>` : `
      <ol class="steps"><li>Look over your changes. Only you can see them.<br><a class="btn line" href="index.html">See the Website</a></li>
      <li>Save the website file to your computer.<br><button class="btn" data-do="download">Save site-data.js</button></li>
      <li>Upload that file into the website’s <b>data</b> folder, replacing the old one. Use the same program you use to update the site today.</li></ol>`}
      <h3 class="y">Other Tools</h3><p>Continue from a file saved on another computer, or throw away changes you haven’t published.</p>
      <p class="chips"><label class="btn line">Open a Saved File<input type="file" id="open" accept=".js,.php" hidden></label><button class="btn line" data-do="discard"${dirty ? '' : ' disabled'} style="min-height:50px">Throw Away My Changes</button></p>
      ${mode === 'in' ? `<h3 class="y">Your Account</h3><p class="chips"><button class="btn line" data-do="password">Change Password</button><button class="btn line" data-do="logout">Sign Out</button></p>` : ''}`
  };

  function draw() {
    if (gates[mode]) { $('state').innerHTML = $('tabs').innerHTML = ''; $('state').hidden = true; $('panel').innerHTML = gates[mode](); return; }
    $('state').hidden = false;
    $('state').className = dirty ? 'dirty' : '';
    $('state').innerHTML = dirty ? '<b>Your changes are saved on this computer, but not on the website yet.</b> <button class="btn" data-go="publish">Publish</button>' : mode === 'manual' ? 'Everything here matches the website. One-click publishing isn’t set up at this address, so you can practise safely.' : 'Everything here matches the website.';
    $('tabs').innerHTML = Object.entries(TABS).map(([k, t]) => `<button type="button" data-go="${k}" aria-pressed="${k === tab}">${t}</button>`).join('');
    $('panel').innerHTML = lists[tab]();
  }

  function openForm(title, body, onSave, label = 'Save') {
    $('form').innerHTML = `<h2>${title}</h2>${body}<div class="foot"><button class="btn" type="submit">${label}</button><button class="btn line" type="button" data-close>Cancel</button></div>`;
    $('form').onsubmit = async e => {
      e.preventDefault();
      $('form').querySelectorAll('.err').forEach(x => x.remove()); $('form').querySelectorAll('.bad').forEach(x => x.classList.remove('bad'));
      const bad = await onSave(Object.fromEntries(new FormData($('form'))));
      if (!bad) return $('dlg').close();
      if (typeof bad !== 'object') return;
      for (const [k, m] of Object.entries(bad)) { const f = $('form').querySelector(`[data-f="${k}"]`); f.classList.add('bad'); f.insertAdjacentHTML('beforeend', `<div class="err">${esc(m)}</div>`); }
      $('form').querySelector('.bad input,.bad select').focus();
    };
    $('dlg').showModal(); $('dlg').scrollTop = 0;
  }
  const put = (key, item) => { const i = data[key].findIndex(x => x.id === item.id); if (i < 0) data[key].push(item); else data[key][i] = item; };

  // Shrinks a photo so it can travel inside the website file.
  async function shrink(file, max = 1000) {
    const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', .78);
  }

  // Every venue used so far, starting with the usual one.
  const places = () => new Map([...data.events, data.contact].filter(p => p.venue).map(p => [p.venue, p]));

  const forms = {
    banner() {
      const b = data.banner || {}; let photo = b.image || '';
      openForm('Change Banner Photo',
        field('file', 'Photo from your computer', `<input name="file" type="file" accept="image/*"${photo ? '' : ' required'}>`, '', 'A wide photo works best, at least 1600 pixels across.')
        + field('focus', 'Part to keep in view', `<select name="focus">${opts({ left: 'Left side', middle: 'Middle', right: 'Right side' }, b.focus || 'middle')}</select>`, 'w3', 'The edges are trimmed to fit different screens.')
        + '<div class="f" id="photo"></div>' + field('alt', 'What the photo shows', input('alt', b.alt), '', 'Read aloud to visitors who can’t see it. For example: A singer on stage with a big band.'),
        v => {
          if (!photo) return { file: 'Please choose a photo.' };
          return !commit('Banner photo changed.', () => { data.banner = { image: photo, focus: v.focus, alt: v.alt.trim() }; });
        });
      const f = $('form').elements;
      const pic = () => { $('photo').innerHTML = image(photo) ? `<span>Roughly how it will look on a computer</span><img class="crop" src="${esc(image(photo))}" alt="Chosen photo" style="object-position:${WEJ.focus(f.focus.value)}">` : ''; };
      pic(); f.focus.onchange = pic;
      f.file.onchange = async x => { const p = x.target.files[0]; if (!p) return; try { photo = await shrink(p, 1800); f.alt.value = ''; pic(); } catch { x.target.value = ''; toast('That file could not be opened as a photo. Try a JPG or PNG.'); } };
    },
    events(e, isNew) {
      let photo = e.image || '';
      const prices = (e.prices || []).map(p => `${p.label}: ${p.price}`).join('\n');
      openForm(isNew ? 'Add a Show' : 'Edit Show',
        field('title', 'Name of the show', input('title', e.title, 'text', 'required')) + field('date', 'Date', input('date', e.date, 'date', 'required'), 'w3') + field('status', 'Tickets', `<select name="status">${opts(WEJ.STATUS, e.status)}</select>`, 'w3')
        + field('doors', 'Doors open', input('doors', e.doors, 'time'), 'w2') + field('dinner', 'Dinner', input('dinner', e.dinner, 'time'), 'w2') + field('show', 'Show starts', input('show', e.show, 'time'), 'w2')
        + field('venue', 'Venue', input('venue', e.venue, 'text', 'list="venues"') + `<datalist id="venues">${[...places().keys()].map(p => `<option value="${esc(p)}">`).join('')}</datalist>`, '', 'Pick a venue you’ve used before and the address and parking fill in for you.')
        + field('address', 'Venue address', input('address', e.address), '', 'Used for the Get Directions button.') + field('parking', 'Parking', input('parking', e.parking), '', 'For example: Free on-site parking.')
        + field('performers', 'Performers', input('performers', e.performers)) + field('description', 'About the show', area('description', e.description))
        + field('ticketUrl', 'Ticket link', input('ticketUrl', e.ticketUrl, 'url', 'placeholder="https://form.jotform.com/…"'), '', 'Paste your JotForm link. Leave it empty to show the Call to Reserve and Email to Reserve buttons.')
        + field('prices', 'Prices', area('prices', prices), '', 'One per line, like this: Dinner and show: $80') + field('menu', 'Dinner menu', area('menu', e.menu))
        + field('photo', 'Photo', '<input name="photo" type="file" accept="image/*">', 'prev') + '<div class="f" id="photo"></div>',
        async v => {
          const bad = {};
          if (!v.title.trim()) bad.title = 'Please enter a name for the show.';
          if (!v.date) bad.date = 'Please choose a date.';
          if (v.ticketUrl.trim() && !link(v.ticketUrl)) bad.ticketUrl = 'The link should start with https://';
          if (Object.keys(bad).length) return bad;
          const list = v.prices.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.lastIndexOf(':'); return i < 0 ? { label: l, price: '' } : { label: l.slice(0, i).trim(), price: l.slice(i + 1).trim() }; });
          const { photo: _, ...rest } = v;
          return !commit(isNew ? 'Show added.' : 'Show saved.', () => put('events', { ...e, ...rest, title: v.title.trim(), ticketUrl: link(v.ticketUrl), prices: list, image: photo, sample: false }));
        });
      const pic = () => { $('photo').innerHTML = image(photo) ? `<img src="${esc(image(photo))}" alt="Photo for this show" style="width:220px;margin-bottom:10px"><button class="btn line" type="button">Remove Photo</button>` : ''; const b = $('photo').querySelector('button'); if (b) b.onclick = () => { photo = ''; $('form').elements.photo.value = ''; pic(); }; };
      pic();
      $('form').elements.venue.onchange = x => { const p = places().get(x.target.value.trim()), f = $('form').elements;
        // Fill in a known venue; for a new one, clear details left over from another venue but keep anything typed by hand.
        if (p || [...places().values()].some(k => k.address === f.address.value)) { f.address.value = p?.address || ''; f.parking.value = p?.parking || ''; } };
      $('form').elements.photo.onchange = async x => { const f = x.target.files[0]; if (!f) return; try { photo = await shrink(f); pic(); } catch { x.target.value = ''; toast('That file could not be opened as a photo. Try a JPG or PNG.'); } };
    },
    photos(p, isNew) {
      let photo = p.image || '';
      openForm(isNew ? 'Add a Photo' : 'Edit Photo',
        field('file', 'Photo from your computer', '<input name="file" type="file" accept="image/*">') + '<div class="f" id="photo"></div>'
        + field('post', 'Or an Instagram post link', input('post', p.post, 'text', 'placeholder="https://www.instagram.com/p/…"'), '', 'On Instagram, open the post, choose Share, then Copy link.') + field('caption', 'Caption', input('caption', p.caption)),
        v => {
          const post = WEJ.instagram(v.post);
          if (v.post.trim() && !post) return { post: 'That doesn’t look like a link to an Instagram post.' };
          if (!post && !photo) return { file: 'Please choose a photo, or paste an Instagram link.' };
          return !commit(isNew ? 'Photo added.' : 'Photo saved.', () => {
            const item = { id: p.id, image: post ? '' : photo, post, caption: v.caption.trim() };
            if (isNew) data.photos.unshift(item); else put('photos', item);
          });
        });
      const pic = () => { $('photo').innerHTML = image(photo) ? `<img src="${esc(image(photo))}" alt="Chosen photo" style="width:220px">` : ''; };
      pic();
      $('form').elements.file.onchange = async x => { const f = x.target.files[0]; if (!f) return; try { photo = await shrink(f); pic(); } catch { x.target.value = ''; toast('That file could not be opened as a photo. Try a JPG or PNG.'); } };
    },
    videos(v, isNew) {
      const cats = [...new Set(data.videos.map(x => x.category).filter(Boolean))];
      openForm(isNew ? 'Add a Video' : 'Edit Video',
        field('url', 'YouTube link', input('url', v.id ? `https://youtu.be/${v.id}${v.start ? '?t=' + v.start : ''}` : '', 'text', 'required placeholder="https://youtu.be/…"'), '', 'On YouTube, click Share, then Copy, and paste it here.') + '<div class="f prev" id="pv"></div>'
        + field('title', 'Title', input('title', v.title, 'text', 'required')) + field('category', 'Kind of video', input('category', v.category, 'text', 'list="cats"') + `<datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`, '', 'Pick one from the list or type a new one.')
        + `<label class="f"><input type="checkbox" name="main"${v.id && v.id === data.featuredVideo ? ' checked' : ''}>Make this the main video on the website</label>`,
        f => {
          const y = WEJ.youtube(f.url), bad = {};
          if (!y) bad.url = 'That doesn’t look like a YouTube video link.';
          else if (y.id !== v.id && data.videos.some(x => x.id === y.id)) bad.url = 'This video is already on the website.';
          if (!f.title.trim()) bad.title = 'Please enter a title.';
          if (Object.keys(bad).length) return bad;
          return !commit(isNew ? 'Video added.' : 'Video saved.', () => {
            const item = { id: y.id, title: f.title.trim(), category: f.category.trim(), start: y.start }, i = data.videos.findIndex(x => x.id === v.id);
            if (i < 0) data.videos.unshift(item); else data.videos[i] = item;
            if (f.main) data.featuredVideo = y.id; else if (data.featuredVideo === v.id) data.featuredVideo = '';
          });
        });
      const url = $('form').elements.url, pv = () => { const y = WEJ.youtube(url.value); $('pv').innerHTML = y ? `<img src="${esc(WEJ.thumb(y.id))}" alt="Picture from this video">` : ''; };
      url.oninput = pv; pv();
    },
    broadcasts(b, isNew) {
      openForm(isNew ? 'Add a Broadcast' : 'Edit Broadcast',
        field('kind', 'Where', `<select name="kind">${opts({ radio: 'Radio', tv: 'TV' }, b.kind)}</select>`, 'w3') + field('station', 'Station', input('station', b.station, 'text', 'required'), 'w3')
        + field('title', 'Program name', input('title', b.title)) + field('repeat', 'How often', `<select name="repeat">${opts({ weekly: 'Every week', once: 'One date only' }, b.repeat)}</select>`, 'w2')
        + `<fieldset class="f" data-f="days"><legend>Days</legend>${WEJ.DAYS.map(d => `<label><input type="checkbox" name="days" value="${d}"${WEJ.airdays(b).includes(d) ? ' checked' : ''}>${d}</label>`).join('')}<small>Tick every day it airs. Leave them all empty if it isn’t confirmed yet.</small></fieldset>` + field('date', 'Date', input('date', b.date, 'date', 'required'), 'w2')
        + field('time', 'Time', input('time', b.time, 'time'), 'w2') + field('area', 'Area or channel', input('area', b.area)) + field('note', 'Note', input('note', b.note), '', 'For example: This month, our tribute to Peggy Lee.') + field('link', 'Station link', input('link', b.link, 'url'), '', 'For TV, link to the station’s schedule page. For radio, link to where people can listen.'),
        v => {
          const bad = {};
          if (!v.station.trim()) bad.station = 'Please enter the station.';
          if (v.repeat === 'once' && !v.date) bad.date = 'Please choose a date.';
          if (v.link.trim() && !link(v.link)) bad.link = 'The link should start with https://';
          if (Object.keys(bad).length) return bad;
          return !commit(isNew ? 'Broadcast added.' : 'Broadcast saved.', () => put('broadcasts', { ...b, ...v, day: undefined, days: [...$('form').querySelectorAll('[name=days]:checked')].map(x => x.value), title: v.title.trim() || 'West End Jazz' }));
        });
      const rep = $('form').elements.repeat, sync = () => { $('form').querySelector('[data-f=days]').hidden = rep.value === 'once'; $('form').querySelector('[data-f=date]').hidden = rep.value !== 'once'; };
      rep.onchange = sync; sync();
    }
  };
  const blank = {
    events: () => ({ id: uid(), title: '', date: '', doors: '16:00', dinner: '17:00', show: '18:00', status: 'soon', prices: [], image: '', venue: data.contact.venue || '', address: data.contact.address || '', parking: data.contact.parking || '' }),
    photos: () => ({ id: uid(), image: '', post: '', caption: '' }),
    videos: () => ({ id: '', title: '', category: '' }),
    broadcasts: () => ({ id: uid(), kind: 'radio', station: '', title: 'West End Jazz', repeat: 'weekly', days: [], date: '', time: '' })
  };

  document.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'), b = e.target.closest('[data-do]');
    if (e.target.closest('[data-close]')) return $('dlg').close();
    if (go) { tab = go.dataset.go; draw(); return scrollTo(0, 0); }
    if (!b) return;
    const id = b.dataset.id, item = (data[tab] || []).find?.(x => x.id === id);
    ({
      add: () => forms[tab](blank[tab](), true),
      edit: () => forms[tab](item),
      copy: () => forms.events({ ...WEJ.clone(item), id: uid(), date: '', ticketUrl: '', status: 'soon', sample: false }, true),
      del: () => commit(`“${item.title || item.caption || 'Photo'}” deleted.`, () => { data[tab] = data[tab].filter(x => x.id !== id); }),
      banner: () => forms.banner(),
      unbanner: () => commit('Original photo restored.', () => { delete data.banner; }),
      up: () => commit('Moved up.', () => { const l = data[tab], i = l.indexOf(item); l.splice(i - 1, 0, l.splice(i, 1)[0]); }),
      samples: () => commit('Sample shows removed.', () => { data.events = data.events.filter(x => !x.sample); }),
      download() {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([WEJ.toFile(data)], { type: 'text/javascript' })); a.download = 'site-data.js'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Saved to your Downloads folder. Now upload it to the website.');
      },
      publish: () => publish(),
      async logout() { const r = await api('logout'); if (!r.ok && r.status !== 401) return toast(r.error); mode = 'login'; draw(); },
      password: () => openForm('Change Password', pass('old', 'Current password', 'current-password') + pass('password', 'New password', 'new-password') + pass('again', 'New password again', 'new-password') + '<p class="f">Use at least 12 characters. This signs out every other computer.</p>', async v => {
        if (v.password !== v.again) return { again: 'The two new passwords don’t match.' };
        const r = await api('password', { old: v.old, password: v.password });
        if (r.status === 401) { mode = 'login'; draw(); }
        else if (!r.ok) return { [r.status === 400 ? 'password' : 'old']: r.error };
        toast(r.ok ? 'Password changed.' : r.error);
      }),
      discard() { const before = data; WEJ.discard(); data = WEJ.published(); dirty = false; draw(); toast('Your changes were thrown away.', () => { data = before; WEJ.save(data); dirty = true; draw(); }); }
    })[b.dataset.do]();
  });
  document.addEventListener('submit', async e => {
    const gate = e.target.dataset.gate;
    if (gate) {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('button');
      if (gate === 'setup' && v.password !== v.again) return toast('The two passwords don’t match.');
      b.disabled = true;
      const r = await api(gate, { code: v.code, password: v.password });
      b.disabled = false;
      if (!r.ok) return toast(r.error);
      $('toast').hidden = true; mode = 'in'; return draw();
    }
    if (e.target.id !== 'contact') return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (v.youtubePlaylist.trim() && !WEJ.playlist(v.youtubePlaylist)) return toast('That doesn’t look like a YouTube playlist link.');
    v.youtubePlaylist = WEJ.playlist(v.youtubePlaylist);
    commit('Contact details saved.', () => { data.contact = { ...data.contact, ...v }; });
  });
  document.addEventListener('change', async e => {
    const fixed = e.target.closest('.bad'); if (fixed) { fixed.classList.remove('bad'); fixed.querySelector('.err')?.remove(); }
    if (e.target.id !== 'open' || !e.target.files[0]) return;
    try { const d = WEJ.fromFile(await e.target.files[0].text()); commit('File opened.', () => { data = d; }); } catch { toast('That isn’t a West End Jazz website file.'); }
  });
  $('panel').innerHTML = '<p>Opening the editor…</p>';
  api('status').then(r => {
    mode = r.ok ? (r.in ? 'in' : r.setup ? 'setup' : 'login') : r.status && r.error ? 'blocked' : 'manual';
    ready = r.ready;
    if (mode === 'blocked') $('panel').innerHTML = `<p>${esc(r.error)}</p>`; else draw();
  });
}
