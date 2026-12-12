{
  const { esc, link, image, date, time } = WEJ;
  const $ = id => document.getElementById(id);
  const draft = WEJ.draft(), data = draft || WEJ.published(), c = data.contact, today = WEJ.today();
  const shows = data.events.filter(e => e.date && e.status !== 'hidden').sort((a, b) => a.date.localeCompare(b.date));
  const isPast = e => e.date < today;
  const tel = 'tel:' + String(c.phone || '').replace(/[^\d+]/g, '');

  // Contact details
  document.querySelectorAll('[data-phone]').forEach(a => { a.textContent = c.phone || ''; a.href = tel; });
  document.querySelectorAll('[data-email]').forEach(a => { a.textContent = c.email || ''; a.href = 'mailto:' + (c.email || ''); });
  document.querySelector('.mail').hidden = !c.email;
  $('policy').textContent = c.policy || '';
  $('copy').textContent = `© ${today.slice(0, 4)} West End Jazz`;
  $('channel').href = $('yt').href = link(c.youtubeChannel) || 'https://www.youtube.com/';
  document.querySelectorAll('[data-instagram]').forEach(a => { a.hidden = !link(c.instagram); a.href = link(c.instagram) || '#'; });

  // Banner photo chosen in the editor; otherwise the one in index.html stays.
  const b = data.banner || {};
  if (image(b.image)) { const i = $('banner'); i.removeAttribute('width'); i.removeAttribute('height'); i.src = image(b.image); i.alt = b.alt || 'West End Jazz'; i.style.objectPosition = WEJ.focus(b.focus); }

  const samples = data.events.some(e => e.sample) ? 'Shows marked “Sample” are made-up examples, not real bookings.' : '';
  if (draft || samples) {
    $('notice').hidden = false;
    $('notice').innerHTML = draft ? `You’re seeing your own unpublished changes. Visitors can’t see them yet. ${esc(samples)} <a href="admin.html">Back to the editor</a>` : `Preview site. ${esc(samples)}`;
  }

  // Shows
  const times = e => [['Doors', e.doors], ['Dinner', e.dinner], ['Show', e.show]].filter(t => t[1]).map(t => `${t[0]} ${time(t[1])}`.replace(/ /g, '\u00a0')).join(' · ');
  const place = e => [e.venue, e.address].filter(Boolean).join(', ');
  const directions = e => (place(e) && !isPast(e) && e.status !== 'cancelled' ? `<a class="btn line" href="https://www.google.com/maps/dir/?api=1&amp;destination=${encodeURIComponent(place(e))}" target="_blank" rel="noopener" aria-label="Get directions to ${esc(e.venue || e.address)}">Get Directions</a>` : '');
  function where(e) {
    if (!place(e)) return isPast(e) ? '' : '<p class="where">Venue to be announced</p>';
    return `<p class="where"><strong>${esc(e.venue || e.address)}</strong>${e.venue && e.address ? `<br>${esc(e.address)}` : ''}${e.parking && !isPast(e) ? `<br>${esc(e.parking)}` : ''}</p>`;
  }
  function action(e) {
    if (isPast(e)) return '';
    if (e.status === 'cancelled' || e.status === 'soldout') return `<strong>${WEJ.STATUS[e.status]}</strong>`;
    if (e.status === 'sale' && link(e.ticketUrl)) return `<a class="btn" href="${esc(link(e.ticketUrl))}" target="_blank" rel="noopener">Get Tickets</a>`;
    return `<strong>${WEJ.STATUS[e.status] || ''}</strong><a class="btn" href="${esc(tel)}">Call to Reserve</a>`;
  }
  // Starts an email with the show already filled in. Shown wherever the row says Call to Reserve.
  function email(e) {
    if (!c.email || isPast(e) || ['cancelled', 'soldout'].includes(e.status) || (e.status === 'sale' && link(e.ticketUrl))) return '';
    const show = `${e.title}, ${date(e.date)}`;
    const body = `Hello,\r\n\r\nI would like to reserve for ${show}.\r\n\r\nNumber of people: \r\nName: \r\nPhone: \r\n`;
    return `<a class="btn line" href="mailto:${esc(c.email)}?subject=${encodeURIComponent('Reservation: ' + show)}&amp;body=${encodeURIComponent(body)}" aria-label="Email to reserve for ${esc(show)}">Email to Reserve</a>`;
  }
  function row(e) {
    const prices = (e.prices || []).filter(p => p.label || p.price), more = prices.length || e.menu;
    return `<article class="show${isPast(e) ? ' past' : ''}${image(e.image) ? '' : ' bare'}">
      <div class="when"><b>${+e.date.slice(8)}</b><span>${esc(date(e.date, { month: 'long' }))}<br>${esc(date(e.date, { weekday: 'long' }))}</span></div>
      ${image(e.image) ? `<img src="${esc(image(e.image))}" alt="" loading="lazy">` : ''}
      <div class="info">${e.sample ? '<span class="tag">Sample</span>' : ''}<h3>${esc(e.title)}</h3>
        ${e.performers ? `<p><strong>${esc(e.performers)}</strong></p>` : ''}${e.description ? `<p>${esc(e.description)}</p>` : ''}
        ${times(e) ? `<p>${times(e)}</p>` : ''}
        ${where(e)}
        ${more ? `<details><summary>${[prices.length && 'Prices', e.menu && 'Menu'].filter(Boolean).join(' and ').replace('and M', 'and m')}</summary>
          ${prices.length ? `<ul>${prices.map(p => `<li><span>${esc(p.label)}</span><b>${esc(p.price)}</b></li>`).join('')}</ul><p class="small">Prices do not include HST and gratuity.</p>` : ''}
          ${e.menu ? `<p>${esc(e.menu)}</p>` : ''}</details>` : ''}
      </div><div class="act">${action(e)}${email(e)}${directions(e)}</div></article>`;
  }
  const next = shows.find(e => !isPast(e) && e.status !== 'cancelled');
  $('next').innerHTML = next
    ? `${next.sample ? '<span class="tag">Sample</span>' : ''}<p>Next show: <strong>${esc(date(next.date))}</strong></p><h2>${esc(next.title)}</h2><p>${times(next)}</p>${next.venue ? `<p>${esc(next.venue)}</p>` : ''}${next.status === 'sale' || next.status === 'soldout' ? action(next) : `<a class="btn" href="${esc(tel)}">Call to Reserve</a>`} <a class="btn line" href="#shows">See All Shows</a>`
    : `<h2>New Season Coming Soon</h2><p>Call us to hear about the next show.</p><a class="btn" href="${esc(tel)}">${esc(c.phone)}</a>`;

  const years = [...new Set(shows.map(e => e.date.slice(0, 4)))].sort().reverse();
  function showYear(y) {
    $('years').innerHTML = years.map(v => `<button type="button" aria-pressed="${v === y}">${v}</button>`).join('');
    // Calendar order. Partway through a year, upcoming shows come first and finished ones follow under their own heading.
    const all = shows.filter(e => e.date.startsWith(y)), past = all.filter(isPast), coming = all.filter(e => !isPast(e));
    $('list').innerHTML = [...coming.map(row), past.length && coming.length ? '<h3 class="earlier">Earlier This Year</h3>' : '', ...past.map(row)].join('') || '<p class="empty">New dates will be posted here soon.</p>';
  }
  $('years').onclick = e => { if (e.target.matches('button')) showYear(e.target.textContent); };
  showYear(next ? next.date.slice(0, 4) : years[0] || '');

  // Radio and TV
  const TV = `<svg viewBox="0 0 440 290" preserveAspectRatio="xMinYMid" role="img" aria-label="Television showing the YourTV and Cogeco logos"><path d="M150 46 96 4M190 46l46-42" stroke="#16110f" stroke-width="5"/><path d="M72 262h28l-8 26H76zM340 262h28l-4 26h-16z" fill="#16110f"/><rect x="20" y="42" width="400" height="224" rx="20" fill="#d92f0a"/><path d="M20 236h400v10a20 20 0 0 1-20 20H40a20 20 0 0 1-20-20z" fill="#a82206"/><rect x="38" y="60" width="288" height="168" rx="16" fill="#16110f"/><clipPath id="scr"><rect x="46" y="68" width="272" height="152" rx="12"/></clipPath><g clip-path="url(#scr)"><path d="M46 68h272v152H46z" fill="#fff"/><path d="M46 174h272v46H46z" fill="#001e62"/></g><image href="images/yourtv.svg" x="92" y="78" width="180" height="84"/><image href="images/cogeco.svg" x="112" y="184" width="140" height="26"/><circle cx="373" cy="92" r="23" fill="#fff"/><path d="M373 92V74" stroke="#16110f" stroke-width="6"/><circle cx="373" cy="150" r="15" fill="#fff"/><path d="M373 150l10-9" stroke="#16110f" stroke-width="5"/><path d="M348 186h50M348 200h50M348 214h50" stroke="#16110f" stroke-width="5"/></svg>`;
  const ticks = Array.from({ length: 21 }, (_, i) => `<path d="M${196 + i * 10} ${i % 5 ? 112 : 102}V126" stroke="#16110f" stroke-width="3"/>`).join('');
  const RADIO = `<svg viewBox="0 0 440 290" preserveAspectRatio="xMinYMid" role="img" aria-label="Radio tuned to 91.1 FM"><path d="M356 54 408 4" stroke="#16110f" stroke-width="5"/><path d="M130 54V36h150v18" fill="none" stroke="#16110f" stroke-width="10"/><rect x="20" y="52" width="400" height="222" rx="26" fill="#ffd65c"/><path d="M20 240h400v8a26 26 0 0 1-26 26H46a26 26 0 0 1-26-26z" fill="#e0b030"/><circle cx="104" cy="148" r="64" fill="#16110f"/>${[52, 40, 28, 16].map(r => `<circle cx="104" cy="148" r="${r}" fill="none" stroke="#ffd65c" stroke-width="3"/>`).join('')}<rect x="184" y="76" width="218" height="80" rx="8" fill="#fff"/>${ticks}<path d="M228 82v68" stroke="#d92f0a" stroke-width="6"/><text x="240" y="97" font-family="Archivo,Arial" font-weight="800" font-size="18" fill="#d92f0a">91.1</text><text x="196" y="147" font-family="Archivo,Arial" font-weight="600" font-size="15" fill="#16110f">88</text><text x="375" y="147" font-family="Archivo,Arial" font-weight="600" font-size="15" fill="#16110f">108</text><circle cx="228" cy="200" r="24" fill="#16110f"/><path d="M228 200l10-17" stroke="#fff" stroke-width="5"/><circle cx="358" cy="200" r="24" fill="#16110f"/><path d="M358 200l-13-14" stroke="#fff" stroke-width="5"/></svg>`;
  const air = data.broadcasts.filter(b => b.repeat !== 'once' || b.date >= today);
  $('air').innerHTML = air.map(b => `<article class="cast">${b.kind === 'tv' ? TV : RADIO}<div><p class="time">${esc(WEJ.airtime(b))}</p><h3>${esc(b.title)}</h3><p>${esc(b.station)}${b.area ? `<br>${esc(b.area)}` : ''}</p>${b.note ? `<p>${esc(b.note)}</p>` : ''}${link(b.link) ? `<p><a href="${esc(link(b.link))}" target="_blank" rel="noopener">${b.kind === 'tv' ? 'See the Full TV Schedule' : 'Listen Online'}</a></p>` : ''}</div></article>`).join('') || '<p class="empty">No broadcasts scheduled right now.</p>';

  // Photos, plus any Instagram posts chosen in the editor
  $('wall').innerHTML = [...data.photos].sort((a, b) => !!WEJ.instagram(a.post) - !!WEJ.instagram(b.post)).map(p => {
    const post = WEJ.instagram(p.post), cap = p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : '';
    if (post) return `<figure class="post"><iframe src="${esc(post)}embed/" title="${esc(p.caption || 'Instagram post')}" loading="lazy"></iframe>${cap}</figure>`;
    return image(p.image) ? `<figure><img src="${esc(image(p.image))}" alt="${esc(p.caption)}" loading="lazy">${cap}</figure>` : '';
  }).join('') || '<p class="empty">Photos coming soon.</p>';

  // Videos. YouTube refuses to play inside a page opened straight from disk, so link out in that case.
  const canEmbed = location.protocol !== 'file:', vids = data.videos.filter(v => WEJ.youtube(v.id));
  const watch = v => `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${+v.start}s` : ''}`;
  let current = '';
  function mark() { $('playlist').querySelectorAll('.vid').forEach(b => b.setAttribute('aria-current', b.dataset.id === current)); }
  function play(id) {
    const v = vids.find(x => x.id === id), latest = id === 'latest';
    if (!canEmbed) return window.open(latest ? 'https://www.youtube.com/playlist?list=' + list : watch(v), '_blank', 'noopener');
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + (latest ? `videoseries?list=${list}&autoplay=1&rel=0` : `${v.id}?autoplay=1&rel=0&start=${+v.start || 0}`);
    f.title = latest ? 'Newest Uploads from YouTube' : v.title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    $('player').replaceChildren(f); $('now').textContent = f.title;
    current = id; mark(); $('player').scrollIntoView({ block: 'nearest' });
  }
  const list = WEJ.playlist(c.youtubePlaylist), star = vids.find(v => v.id === data.featuredVideo) || vids[0];
  if (star) {
    current = star.id;
    $('player').innerHTML = `<button type="button" aria-label="Play ${esc(star.title)}"><img src="${esc(WEJ.thumb(star.id).replace('hqdefault', 'maxresdefault'))}" alt=""><span class="play"></span></button>`;
    $('player').firstChild.onclick = () => play(star.id); $('now').textContent = star.title;
  }

  const cats = ['All', ...new Set(vids.map(v => v.category).filter(Boolean))];
  function choose(cat) {
    $('cats').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === cat));
    $('playlist').innerHTML = (cat === 'All' && list ? '<button class="vid" type="button" data-id="latest"><i></i><span>Newest Uploads from YouTube</span></button>' : '')
      + vids.filter(v => cat === 'All' || v.category === cat).map(v => `<button class="vid" type="button" data-id="${esc(v.id)}"><img src="${esc(WEJ.thumb(v.id))}" alt="" loading="lazy"><span>${esc(v.title)}</span></button>`).join('');
    $('playlist').scrollTop = 0; mark();
  }
  $('cats').innerHTML = cats.map(k => `<button type="button">${esc(k)}</button>`).join('');
  $('cats').onclick = e => { if (e.target.matches('button')) choose(e.target.textContent); };
  $('playlist').onclick = e => { const b = e.target.closest('.vid'); if (b) play(b.dataset.id); };
  choose('All');
}
