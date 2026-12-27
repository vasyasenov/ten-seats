// Dates, venues and prices: public listings on the venues' own pages, read 27 Dec 2026. Formats: the project brief.
export const formats = { table: 'The Cloaked Table', trials: 'The Cloaked Trials' };
const wylam = { f: 'table', venue: 'Wylam Brewery', town: 'Newcastle upon Tyne', time: '18:30', age: 18, includes: 'Entry to the game and a three-course meal' };
export const events = [
  { id: 1, f: 'table', venue: 'Rise Hall', town: 'Hull', date: '2027-01-30', age: 16, includes: 'Dinner and arrival drinks', url: 'https://www.dine.co.uk/venues/rise-hall/event-calendar/' },
  { ...wylam, id: 2, date: '2027-02-10', out: true },
  { ...wylam, id: 3, date: '2027-02-11', out: true },
  { ...wylam, id: 4, date: '2027-02-19', price: 60, fee: 6, table: 560, tableFee: 56, url: 'https://www.wylambrewery.co.uk/event/the-cloaked-table-2027-third-night-added/' },
];
export const left = (e) => (e.out ? 0 : e.seats === undefined ? Infinity : e.seats - (e.sold || 0));
export const filter = (list, { q = '', f = '', town = '', month = '' } = {}) => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return list.filter((e) => (!f || e.f === f) && (!town || e.town === town) && (!month || e.date.startsWith(month)) && w.every((x) => `${e.venue} ${e.town} ${formats[e.f]} ${day(e.date, true)}`.toLowerCase().includes(x))).sort((a, b) => a.date.localeCompare(b.date)); };
// Single tickets and full tables draw on the same seats, so a table always takes ten
export function quote(e, kind, n = 1) {
  const l = left(e); if (l < 1) return { ok: false, why: 'Sold out' };
  if (kind === 'table') return l >= 10 ? { ok: true, seats: 10, total: e.table, saves: e.price * 10 - e.table } : { ok: false, why: `Only ${l} seats left, so a full table no longer fits` };
  if (!Number.isInteger(n) || n < 1 || n > 9) return { ok: false, why: 'Choose 1 to 9 seats, or take the full table' };
  return n <= l ? { ok: true, seats: n, total: e.price * n } : { ok: false, why: `Only ${l} seats left` };
}
const words = ['', 'One stranger', 'Two strangers', 'Three strangers', 'Four strangers', 'Five strangers', 'Six strangers', 'Seven strangers', 'Eight strangers', 'Nine strangers'];
export const company = (n) => (n >= 10 ? 'Ten of you. You already know everyone. Or do you?' : `${n === 1 ? 'You' : `You and ${n - 1} ${n === 2 ? 'other' : 'others'}`}. ${words[10 - n]}.`);
export const day = (d, long) => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', { weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' });
// Ticketing costs a year. Ticket Tailor £0.60 + VAT a ticket; Event Tickets Plus $350 a year at 0.782; Stripe UK cards 1.5% + £0.20 an order, two seats an order
export const rates = { perTicket: 0.72, licence: Math.round(350 * 0.782), card: 0.015, order: 0.2, perOrder: 2 };
export function costs(n, price) { const card = n * price * rates.card + (n / rates.perOrder) * rates.order; return { a: n * rates.perTicket, b: n ? rates.licence : 0, card, even: Math.ceil(rates.licence / rates.perTicket) }; }
export function enquiry({ name = '', email = '', size }) { const e = {}; if (!name.trim()) e.name = 'Tell us who to reply to'; if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) e.email = 'Check the email address'; if (size !== undefined && !(+size >= 1)) e.size = 'Give a rough number'; return e; }
export function newEvent({ venue = '', town = '', date = '', price = '', table = '', seats = '' }) { const e = {}; if (!venue.trim()) e.venue = 'Add a venue'; if (!town.trim()) e.town = 'Add a town'; if (!/^\d{4}-\d\d-\d\d$/.test(date)) e.date = 'Pick a date'; if (!(+price > 0)) e.price = 'Add a price'; if (!(+table > 0)) e.table = 'Add a table price'; if (!(+seats >= 10) || +seats % 10) e.seats = 'Seats go in tables of 10'; return e; }
