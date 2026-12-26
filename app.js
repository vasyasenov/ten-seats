import { events, formats, left, filter, quote, company, day, enquiry, newEvent } from './data.js'; import { table } from './table.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], money = (n) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0 }), esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// Hero game
let liar, tries, state; const start = () => { liar = Math.floor(Math.random() * 10); tries = 3; state = []; $('#hero').innerHTML = table(state, true); };
function accuse(i) {
  if (tries < 1) { start(); $('#game').textContent = 'New guests, new liar. Three accusations: pick a seat.'; return; } if (state[i]) return;
  if (i === liar) { state[i] = 'cloaked'; tries = 0; $('#game').textContent = `Seat ${i + 1}. You found the cloaked guest. Dinner will be harder. Pick any seat to play again.`; }
  else { state[i] = 'clear'; tries--; if (tries) $('#game').textContent = `Seat ${i + 1} was telling the truth. ${tries === 2 ? 'Two accusations' : 'One accusation'} left.`; else { state[liar] = 'cloaked'; $('#game').textContent = `It was seat ${liar + 1} all along. Pick any seat to play again.`; } }
  $$('#hero .seat').forEach((s, k) => { s.setAttribute('class', 'seat ' + (state[k] || '')); });
}
start(); $('#hero').onclick = (e) => { const s = e.target.closest('.seat'); if (s) accuse(+s.dataset.seat); }; $('#hero').onkeydown = (e) => { const s = e.target.closest('.seat'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const i = s.dataset.seat; accuse(+i); $(`#hero [data-seat="${i}"]`).focus(); } };
// Listings
const F = $('#filters'), opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`, uniq = (a) => [...new Set(a)].sort();
function options() { const k = Object.fromEntries(new FormData(F)); F.f.innerHTML = opt('', 'All') + ['table', 'trials'].map((f) => opt(f, formats[f])).join(''); F.town.innerHTML = opt('', 'Anywhere') + uniq(events.map((e) => e.town)).map((t) => opt(t, t)).join(''); F.month.innerHTML = opt('', 'Any month') + uniq(events.map((e) => e.date.slice(0, 7))).map((m) => opt(m, new Date(m + '-15').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))).join(''); for (const n in k) F[n].value = k[n]; }
function list(fresh) {
  const l = filter(events, Object.fromEntries(new FormData(F))); $('#count').textContent = l.length === 1 ? '1 date' : `${l.length} dates`;
  $('#list').innerHTML = l.map((e) => { const n = left(e); return `<li class="${e.id === fresh ? 'new' : ''}"><time datetime="${e.date}">${day(e.date)}</time><div><strong>${formats[e.f]}</strong><span>${esc(e.town)}, ${e.time}. Venue to be confirmed</span></div><div class="cost">${money(e.price)} a seat<span>${n < 1 ? 'No seats left' : n < 10 ? `Last ${n} seats` : `${money(e.table)} for a table of 10`}</span></div>${n < 1 ? '<span class="out">Sold out</span>' : `<button class="btn" data-book="${e.id}">Choose seats</button>`}</li>`; }).join('') || '<li class="empty"><div>No dates match. <button class="link" id="clear">Show all dates</button></div></li>';
}
F.onchange = () => list(); F.onsubmit = (e) => e.preventDefault();
$$('[data-f]').forEach((b) => (b.onclick = () => { F.reset(); F.f.value = b.dataset.f; list(); $('#events').scrollIntoView(); }));
// Booking
const D = $('#book'); let ev, kind, n;
function draw() {
  const q = quote(ev, kind, n), k = kind === 'table' ? 10 : n; $('#btable').innerHTML = table(Array.from({ length: 10 }, (_, i) => (i < k ? 'you' : ''))); $('#n').textContent = n; $('#step').hidden = kind === 'table';
  $$('[data-k]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === kind)); $('#who').textContent = q.ok ? company(k) : q.why; $('#sum').textContent = q.ok ? money(q.total) : '';
  $('#after').textContent = !q.ok ? '' : q.saves > 0 ? `${money(q.saves)} less than ten single seats` : `${left(ev) - q.seats} seats will be left`; $('#pay').disabled = !q.ok; $('#paid').textContent = '';
}
$('#list').onclick = (e) => { if (e.target.id === 'clear') { F.reset(); list(); return; } const b = e.target.closest('[data-book]'); if (!b) return; ev = events.find((x) => x.id === +b.dataset.book); kind = 'seat'; n = Math.min(2, left(ev)); $('#bt').textContent = formats[ev.f]; $('#bmeta').textContent = `${ev.town}, ${day(ev.date)}, ${ev.time}`; draw(); D.showModal(); };
$$('[data-k]').forEach((b) => (b.onclick = () => { kind = b.dataset.k; draw(); })); $$('[data-d]').forEach((b) => (b.onclick = () => { n = Math.max(1, Math.min(9, left(ev), n + +b.dataset.d)); draw(); }));
$('.x').onclick = () => D.close(); D.onclick = (e) => { if (e.target === D) D.close(); }; $('#pay').onclick = () => { $('#paid').textContent = 'In the real site this opens your ticket provider. Nothing is sold in this draft.'; };
// Forms
function check(form, errs) { form.querySelectorAll('.err').forEach((x) => x.remove()); for (const i of form.elements) if (i.name) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); if (errs[i.name]) { i.setAttribute('aria-invalid', 'true'); const id = form.id + '-' + i.name; i.setAttribute('aria-describedby', id); i.insertAdjacentHTML('afterend', `<span class="err" id="${id}">${errs[i.name]}</span>`); } } form.querySelector('[aria-invalid=true]')?.focus(); return !Object.keys(errs).length; }
$('#ask').onsubmit = (e) => { e.preventDefault(); const f = e.target; f.querySelector('.done').textContent = check(f, enquiry(Object.fromEntries(new FormData(f)))) ? 'Enquiry checked. This is a draft, so it was not sent anywhere.' : ''; };
$('#add').onsubmit = (e) => { e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f)), out = f.querySelector('.done'); out.textContent = ''; if (!check(f, newEvent(v))) return; const id = events.length + 1; events.push({ id, f: v.f, town: v.town.trim(), date: v.date, time: v.f === 'trials' ? '10:00' : '19:00', price: +v.price, table: +v.price * 10, seats: +v.seats, sold: 0 }); F.reset(); options(); list(id); f.reset(); out.innerHTML = 'Added. <a class="link" href="#events">See it in the list</a>'; };
options(); list(); document.body.dataset.ready = 1;
