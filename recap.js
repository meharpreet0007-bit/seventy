/* Season recap: a winner pop-up when a 4-week league season ends, and a swipeable, slightly cheeky slide show for the league */

const recapSeenKey = (lid, s) => 'seventy-recap-' + lid + '-' + s;
function recapSeen(lid, s) { try { return localStorage.getItem(recapSeenKey(lid, s)) === '1'; } catch (e) { return false; } }
function markRecapSeen(lid, s) { try { localStorage.setItem(recapSeenKey(lid, s), '1'); } catch (e) { } }
const rName = u => u === S.uid ? 'You' : esc((S.profiles[u] || {}).name || 'Player');
const pickLine = (arr, seed) => arr[Math.abs(seed) % arr.length];
const fitName = n => { const len = Math.max(9, Math.max(...String(n).split(' ').map(w => w.length))); return `font-size:min(${Math.max(30, Math.min(58, Math.floor(620 / len)))}px, ${(130 / len).toFixed(1)}vw)`; };
const minsToClock = m => { const h = Math.floor(m / 60), mm = Math.round(m % 60); return ((h % 12) || 12) + ':' + pad(mm) + (h < 12 ? ' am' : ' pm'); };

/* The newest season that has fully finished, or null */
function lastFinishedSeason(lid) { const s = Math.floor(leagueWeekIdx(lid, today()) / 4) - 1; return s >= 0 ? s : null; }

/* Everything the recap needs about one season of one league */
function seasonInfo(lid, s) {
  const ids = leagueMembers(lid), w0 = 4 * s, start = leagueWeekStart(lid, w0), end = addDays(start, 27);
  const dates = Array.from({ length: 28 }, (_, i) => addDays(start, i));
  const weeks = [0, 1, 2, 3].map(k => {
    const ws = leagueWeekStart(lid, w0 + k), pts = {};
    ids.forEach(u => { pts[u] = leagueWeek(lid, u, ws); });
    return { n: k + 1, start: ws, pts, top: Math.max(0, ...ids.map(u => pts[u])) };
  });
  const people = ids.map(u => {
    const j = joinDate(lid, u), mine = dates.filter(x => x >= j), workdays = mine.filter(x => !isSunday(x)).length;
    const p = { u, logged: 0, days: mine.length, workdays, perfect: 0, cheat: 0, gym: 0, steps: 0, cardio: 0, best: 0, bestDay: null, snaps: [], times: [] };
    mine.forEach(x => {
      const d = day(u, x); if (!d) return;
      p.logged++;
      const v = score(x, d); if (v > p.best) { p.best = v; p.bestDay = x; }
      if (isSunday(x)) { if (d.cardio) p.cardio++; if (d.cheat_meals === 'good') p.perfect++; if (d.cheat_meals === 'more') p.cheat++; return; }
      if (d.diet === 'perfect') p.perfect++;
      if (d.diet === 'cheat') p.cheat++;
      if (d.steps_path) p.steps++;
      if (d.snap_path) {
        p.gym++; p.snaps.push({ x, path: d.snap_path });
        if (d.snap_at) { const t = new Date(d.snap_at); if (!isNaN(t)) p.times.push(t.getHours() * 60 + t.getMinutes()); }
      }
    });
    p.wk = weeks.map(w => w.pts[u]);
    p.total = p.wk.reduce((a, b) => a + b, 0);
    p.weeksWon = weeks.filter(w => w.top && w.pts[u] === w.top).length;
    p.missed = p.days - p.logged;
    p.climb = p.wk[3] - p.wk[0];
    p.avgTime = p.times.length ? p.times.reduce((a, b) => a + b, 0) / p.times.length : null;
    return p;
  });
  people.sort((a, b) => b.total - a.total || b.weeksWon - a.weeksWon || b.gym - a.gym);
  const top = people.length ? people[0].total : 0;
  return { lid, s, start, end, people, weeks, champs: people.filter(p => top > 0 && p.total === top) };
}

/* Pop the winner message once per finished season, for every member of the league */
function maybeShowRecap() {
  if (!S.uid || layer.classList.contains('open')) return;
  for (const l of S.leagues) {
    if (!leagueMembers(l.id).includes(S.uid)) continue;
    const s = lastFinishedSeason(l.id);
    if (s == null || recapSeen(l.id, s)) continue;
    const info = seasonInfo(l.id, s);
    markRecapSeen(l.id, s);
    if (info.champs.length) { showWinner(info); return; }
  }
}

const TROPHY = `<svg viewBox='0 0 64 64' aria-hidden='true'><path d='M18 8h28v10c0 9-6 16-14 16S18 27 18 18z' fill='#FFD54A'/><path d='M18 12H9c0 9 4 14 10 15M46 12h9c0 9-4 14-10 15' fill='none' stroke='#FFD54A' stroke-width='4' stroke-linecap='round'/><path d='M28 34h8v9h-8z' fill='#F2B705'/><path d='M20 52c0-5 5-9 12-9s12 4 12 9z' fill='#F2B705'/><path d='M16 52h32v6H16z' fill='#C98A00'/><path d='M25 14l2 5 5 .5-4 3 1.3 5-4.3-2.7-4.3 2.7 1.3-5-4-3 5-.5z' fill='#FFF3C2'/></svg>`;
const CROWN = `<svg viewBox='0 0 48 32' aria-hidden='true'><path d='M4 26 2 6l12 9 10-13 10 13 12-9-2 20z' fill='#FFD54A' stroke='#C98A00' stroke-width='2' stroke-linejoin='round'/><circle cx='24' cy='18' r='3' fill='#E2557F'/></svg>`;
function confetti(n) {
  const cols = ['#FFD54A', '#6F7EEF', '#E2557F', '#6FD0A0', '#FFFFFF', '#FF9F43'];
  let h = '';
  for (let i = 0; i < n; i++) h += `<i style='left:${(i * 37 + 11) % 100}%;background:${cols[i % cols.length]};animation-delay:${((i * 13) % 30) / 10}s;animation-duration:${3 + (i % 5) * .6}s;transform:rotate(${i * 29}deg)'></i>`;
  return `<div class='confetti' aria-hidden='true'>${h}</div>`;
}

function showWinner(info) {
  const l = S.leagues.find(x => x.id === info.lid) || {}, c = info.champs, me = c.some(p => p.u === S.uid);
  const names = c.map(p => rName(p.u)).join(' and '), seed = info.s + c[0].total;
  const head = me ? (c.length > 1 ? 'You share the crown' : 'You won the league') : `${names} won`;
  const quip = me
    ? pickLine(['Frame this screen. Then hydrate.', 'You may now be smug for exactly one week.', 'The league has a new final boss.', 'Victory lap counts as cardio. Probably.'], seed)
    : pickLine(['Respect the grind. Or demand a recount.', 'Revenge is a dish best served with protein.', 'Congratulate them. Through gritted teeth if needed.', 'Next season starts now. So does the plotting.'], seed);
  layer.classList.add('open');
  layer.innerHTML = `<div class='win'>${confetti(70)}<div class='wincard' role='dialog' aria-labelledby='winhead'>
    <div class='trophy'>${TROPHY}</div>
    <p class='eyebrow'>${esc(l.name || 'League')}, season ${info.s + 1}</p>
    <h1 id='winhead'>${head}</h1>
    <p class='winpts'>${c[0].total} points in 4 weeks${c.length > 1 ? ', each' : ''}</p>
    <p class='quip'>${quip}</p>
    <div class='winbtns'><button class='btn full' id='recapgo'>Watch the season recap</button><button class='link center' id='cancel'>Later</button></div>
  </div></div>`;
  document.getElementById('recapgo').onclick = () => openRecap(info, 0);
  document.getElementById('cancel').onclick = closeLayer;
}

/* Slides */
function recapSlides(info) {
  const l = S.leagues.find(x => x.id === info.lid) || {}, P = info.people, c = info.champs, champ = c[0];
  const sum = k => P.reduce((a, p) => a + p[k], 0);
  const av = (u, cls) => `<span class='ravatar ${cls || ''}'>${esc(initials((S.profiles[u] || {}).name))}</span>`;
  const snapImg = (sn, cls) => `<img class='${cls || ''}' data-snap='${esc(sn.path)}' alt=''>`;
  const slides = [];

  slides.push({ theme: 'cover', html: `<p class='eyebrow'>Season ${info.s + 1} recap</p><h1 class='mega'>${esc(l.name || 'Your league')}</h1>
    <p class='lede'>${short(info.start)} to ${short(info.end)}. Four weeks, ${P.length} competitors, one crown.</p>
    <div class='avrow'>${P.map(p => av(p.u, c.includes(p) ? 'gold' : '')).join('')}</div>
    <div class='bignums'><div><b>${sum('total')}</b><span>points scored</span></div><div><b>${sum('gym')}</b><span>gym snaps</span></div><div><b>${sum('perfect')}</b><span>perfect diets</span></div></div>
    <p class='hint'>Tap or swipe to continue</p>` });

  const bestSnap = champ.snaps.length ? champ.snaps[champ.snaps.length - 1] : null;
  slides.push({ theme: 'gold', html: `${confetti(40)}<div class='champ'>${bestSnap ? `<div class='champimg'>${snapImg(bestSnap)}<span class='crown'>${CROWN}</span></div>` : `<div class='champimg none'>${av(champ.u, 'xl')}<span class='crown'>${CROWN}</span></div>`}
    <div><p class='eyebrow'>${c.length > 1 ? 'Your co-champions' : 'Your champion'}</p><h1 class='mega' style='${fitName(c.map(p => (S.profiles[p.u] || {}).name || 'You').join(' & '))}'>${c.map(p => rName(p.u)).join(' & ')}</h1>
    <p class='lede'>${champ.total} points. Won ${champ.weeksWon} of 4 weeks. Best day ${champ.best} of 10.</p>
    <p class='quip'>${pickLine(['Bow down. Then do your steps.', 'Officially insufferable for the next 7 days.', 'The crown is heavy. Good thing it was leg day.', 'Somebody check those snaps for photoshop.', 'Trained hard, ate clean, flexed harder.'], info.s + champ.total + champ.gym)}</p></div></div>` });

  const pod = P.slice(0, 3), order = [pod[1], pod[0], pod[2]].filter(Boolean), maxT = Math.max(1, P[0].total);
  slides.push({ theme: 'podium', html: `<p class='eyebrow'>The podium</p><h2 class='title'>Top of the table</h2>
    <div class='podium'>${order.map(p => { const r = P.indexOf(p) + 1; return `<div class='pcol r${r}'>${av(p.u, r === 1 ? 'gold' : '')}<b>${rName(p.u)}</b><span>${p.total} pts</span><div class='step' style='height:${Math.max(30, Math.round(p.total / maxT * 100))}%'><em>${r}</em></div></div>`; }).join('')}</div>
    ${P.length > 3 ? `<p class='also'>Also competed: ${P.slice(3).map(p => `${rName(p.u)} (${p.total})`).join(', ')}. Participation trophies are in the mail.</p>` : ''}` });

  slides.push({ theme: 'weeks', html: `<p class='eyebrow'>Week by week</p><h2 class='title'>Four weeks, four battles</h2>
    <div class='rtable' style='--n:4'><span></span>${info.weeks.map(w => `<span class='th'>Week ${w.n}<small>${short(w.start)}</small></span>`).join('')}<span class='th'>Total</span>
    ${P.map(p => `<span class='who'>${rName(p.u)}</span>${info.weeks.map(w => `<span class='cell${w.top && w.pts[p.u] === w.top ? ' won' : ''}'>${w.pts[p.u]}${w.top && w.pts[p.u] === w.top ? `<i>${CROWN}</i>` : ''}</span>`).join('')}<span class='cell tot'>${p.total}</span>`).join('')}</div>
    <p class='also'>${weekLine(info, P)}</p>` });

  const rows = [['Points', 'total'], ['Weeks won', 'weeksWon'], ['Days logged', 'logged'], ['Gym snaps', 'gym'], ['Step screenshots', 'steps'], ['Perfect diets', 'perfect'], ['Sunday cardio', 'cardio'], ['Cheat days', 'cheat'], ['Best day', 'best']];
  slides.push({ theme: 'tape', html: `<p class='eyebrow'>Tale of the tape</p><h2 class='title'>The numbers do not lie</h2>
    <div class='tapewrap'><div class='tape' style='--n:${P.length}'><span></span>${P.map(p => `<span class='th'>${rName(p.u)}</span>`).join('')}
    ${rows.map(([lab, k]) => { const mx = Math.max(...P.map(p => p[k])); return `<span class='rl'>${lab}</span>${P.map(p => `<span class='cell${mx > 0 && p[k] === mx ? (k === 'cheat' ? ' sus' : ' won') : ''}'>${p[k]}</span>`).join('')}`; }).join('')}</div></div>
    <p class='also'>Gold marks the best in each row. Pink marks the most cheat days, which is also a kind of talent.</p>` });

  const maxG = Math.max(1, ...P.map(p => p.gym)), byG = P.slice().sort((a, b) => b.gym - a.gym);
  slides.push({ theme: 'receipts', html: `<p class='eyebrow'>Receipts</p><h2 class='title'>Who brought proof</h2>
    <div class='bars2'>${byG.map(p => `<div class='bar2'><span class='who'>${rName(p.u)}</span><span class='trk'><i style='width:${Math.max(3, p.gym / maxG * 100)}%'></i></span><b>${p.gym}<small> of ${p.workdays}</small></b></div>`).join('')}</div>
    <p class='quip'>${byG[0].gym ? `${rName(byG[0].u)} posted the most gym snaps. The camera roll is mostly squat racks now.` : 'Nobody posted a single gym snap. The gym has filed a missing persons report.'}</p>` });

  const pool = [], per = P.map(p => p.snaps.slice().reverse().slice(0, 3));
  for (let k = 0; k < 3; k++) per.forEach((list, i) => { if (list[k] && pool.length < 12) pool.push({ u: P[i].u, ...list[k] }); });
  slides.push({ theme: 'wall', html: `<p class='eyebrow'>The evidence</p><h2 class='title'>Exhibits A to ${String.fromCharCode(64 + Math.max(1, pool.length))}</h2>
    ${pool.length ? `<div class='wall'>${pool.map((sn, i) => `<figure>${snapImg(sn)}<figcaption><b>Exhibit ${String.fromCharCode(65 + i)}</b>${rName(sn.u)}, ${short(sn.x)}</figcaption></figure>`).join('')}</div>` : `<p class='lede'>No evidence was submitted. Highly suspicious.</p>`}` });

  const winnersOf = (k, low) => { const vals = P.map(p => p[k]).filter(v => v != null); if (!vals.length) return []; const t = low ? Math.min(...vals) : Math.max(...vals); return P.filter(p => p[k] === t); };
  const award = (title, k, line, cond, low) => { const w = winnersOf(k, low); if (!w.length || !cond(w[0][k])) return null; return { title, who: w.map(p => rName(p.u)).join(' & '), line: line(w[0][k]) }; };
  const timed = P.filter(p => p.avgTime != null);
  const awards = [
    award('Gym Rat', 'gym', v => `${v} gym snaps. The mirror has started charging rent.`, v => v > 0),
    award('Salad Sorcerer', 'perfect', v => `${v} perfect diet days. Broccoli has heard the rumours.`, v => v > 0),
    award('Step Lord', 'steps', v => `${v} step screenshots. The pedometer has asked for a holiday.`, v => v > 0),
    award('Always There', 'logged', v => `Logged ${v} days. Showed up like rent.`, v => v > 0),
    award('Comeback Kid', 'climb', v => `Up ${v} points from week 1 to week 4. Character development.`, v => v > 0),
    award('Sunday Sweat', 'cardio', v => `${v} rest-day cardio sessions. Rest day is just a rumour.`, v => v > 0),
    timed.length > 1 ? award('Early Bird', 'avgTime', v => `Average snap at ${minsToClock(v)}. The gym lights switch on for this one.`, () => true, true) : null,
    timed.length > 1 ? award('Night Owl', 'avgTime', v => `Average snap at ${minsToClock(v)}. Treadmill by moonlight.`, () => true) : null,
    award('Cheat Day Connoisseur', 'cheat', v => `${v} cheat days. A patron of the fine art of pizza.`, v => v > 0),
    award('The Ghost', 'missed', v => `${v} days unlogged. Last seen near a sofa.`, v => v > 0)
  ].filter(Boolean);
  for (let i = 0; i < awards.length; i += 4) {
    const part = awards.slice(i, i + 4);
    slides.push({ theme: 'awards', html: `<p class='eyebrow'>Season awards${awards.length > 4 ? `, part ${i / 4 + 1}` : ''}</p><h2 class='title'>${['The trophies nobody asked for', 'Honourable mentions', 'And the less glamorous ones'][Math.min(2, i / 4)]}</h2>
      <div class='awards'>${part.map(a => `<div class='award'><span class='medal'>${CROWN}</span><b>${a.title}</b><em>${a.who}</em><p>${a.line}</p></div>`).join('')}</div>` });
  }

  slides.push({ theme: 'end', html: `${confetti(30)}<p class='eyebrow'>That's a wrap</p><h1 class='mega'>Season ${info.s + 2} starts now</h1>
    <p class='lede'>Scores reset. Grudges do not. ${c.map(p => rName(p.u)).join(' & ')} ${c.length > 1 || c[0].u === S.uid ? 'have' : 'has'} a target on ${c.length > 1 ? 'their backs' : c[0].u === S.uid ? 'your back' : 'their back'}.</p>
    <div class='winbtns'><button class='btn full' id='recapreplay'>Watch again</button><button class='link center' id='recapdone'>Back to the league</button></div>` });
  return slides;
}

function weekLine(info, P) {
  const ws = info.weeks.map(w => w.top ? P.filter(p => w.pts[p.u] === w.top).map(p => p.u) : []);
  const solo = ws.every(x => x.length === 1) && ws.every(x => x[0] === ws[0][0]);
  if (solo) return `${rName(ws[0][0])} swept all four weeks. Rude, honestly.`;
  return info.weeks.map((w, k) => `Week ${w.n}: ${ws[k].length ? ws[k].map(rName).join(' & ') : 'nobody'}`).join('. ') + '.';
}

function openRecap(info, i) {
  const slides = info.slides || (info.slides = recapSlides(info)), last = slides.length - 1;
  i = Math.max(0, Math.min(last, i));
  const sl = slides[i], go = n => openRecap(info, i + n);
  layer.classList.add('open');
  layer.innerHTML = `<div class='deck t-${sl.theme}'>
    <div class='dbars'>${slides.map((_, k) => `<i class='${k < i ? 'done' : k === i ? 'on' : ''}'></i>`).join('')}</div>
    <button class='dclose' id='cancel' aria-label='Close the recap'>&#215;</button>
    <div class='slide' aria-live='polite'><div class='sin'>${sl.html}</div></div>
    <div class='dnav'><button id='prev' aria-label='Previous slide' ${i === 0 ? 'disabled' : ''}>&#8249;</button><span>${i + 1} of ${slides.length}</span><button id='next' aria-label='Next slide' ${i === last ? 'disabled' : ''}>&#8250;</button></div>
  </div>`;
  document.getElementById('cancel').onclick = closeLayer;
  document.getElementById('prev').onclick = () => go(-1);
  document.getElementById('next').onclick = () => go(1);
  const replay = document.getElementById('recapreplay'), done = document.getElementById('recapdone');
  if (replay) replay.onclick = () => openRecap(info, 0);
  if (done) done.onclick = () => { closeLayer(); S.view = 'leagues'; S.player = null; S.league = info.lid; render(); toTop(); };
  const slide = layer.querySelector('.slide');
  slide.onclick = e => { if (e.target.closest('button,a,.tapewrap')) return; if (e.clientX < window.innerWidth * .3) go(-1); else go(1); };
  let sx = null;
  slide.ontouchstart = e => { sx = e.touches[0].clientX; };
  slide.ontouchend = e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { e.preventDefault(); go(dx < 0 ? 1 : -1); } };
  layer.querySelectorAll('img[data-snap]').forEach(async img => { try { img.src = await urlFor(img.dataset.snap); } catch (e) { img.remove(); } });
}

/* Buttons on the league page to rewatch finished seasons */
function recapButtons(lid, wi) {
  const done = Math.floor(wi / 4);
  if (!done) return '';
  let h = '';
  for (let s = done - 1; s >= 0; s--) h += `<button class='btn ghost full' data-act='recap' data-arg='${lid}|${s}'>Season ${s + 1} recap</button>`;
  return `<div class='recapbtns'>${h}</div>`;
}
