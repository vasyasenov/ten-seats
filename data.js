// Dates, towns, prices and seat numbers are samples. Formats come from the project brief.
export const formats = { table: 'The Cloaked Table', trials: 'The Cloaked Trials', corporate: 'Corporate' };
export const events = [
  { id: 1, f: 'table', town: 'York', date: '2027-02-13', time: '19:00', price: 65, table: 600, seats: 60, sold: 43 },
  { id: 2, f: 'table', town: 'Leeds', date: '2027-02-27', time: '19:00', price: 65, table: 600, seats: 80, sold: 74 },
  { id: 3, f: 'trials', town: 'Harrogate', date: '2027-03-20', time: '10:00', price: 95, table: 880, seats: 40, sold: 12 },
  { id: 4, f: 'table', town: 'Manchester', date: '2027-03-27', time: '19:30', price: 70, table: 650, seats: 100, sold: 100 },
  { id: 5, f: 'trials', town: 'York', date: '2027-04-17', time: '10:00', price: 95, table: 880, seats: 40, sold: 5 },
  { id: 6, f: 'table', town: 'Leeds', date: '2027-04-24', time: '19:00', price: 65, table: 600, seats: 80, sold: 20 },
];
export const left = (e) => e.seats - e.sold;
export const filter = (list, { f = '', town = '', month = '' } = {}) => list.filter((e) => (!f || e.f === f) && (!town || e.town === town) && (!month || e.date.startsWith(month))).sort((a, b) => a.date.localeCompare(b.date));
// Single tickets and full tables draw on the same seats, so a table always takes ten
export function quote(e, kind, n = 1) {
  const l = left(e); if (l < 1) return { ok: false, why: 'Sold out' };
  if (kind === 'table') return l >= 10 ? { ok: true, seats: 10, total: e.table, saves: e.price * 10 - e.table } : { ok: false, why: `Only ${l} seats left, so a full table no longer fits` };
  if (!Number.isInteger(n) || n < 1 || n > 9) return { ok: false, why: 'Choose 1 to 9 seats, or take the full table' };
  return n <= l ? { ok: true, seats: n, total: e.price * n } : { ok: false, why: `Only ${l} seats left` };
}
export const company = (n) => (n >= 10 ? 'Ten of you. You already know everyone. Or do you?' : `${n === 1 ? 'You' : `You and ${n - 1} ${n === 2 ? 'other' : 'others'}`}. ${['', 'One stranger', 'Two strangers', 'Three strangers', 'Four strangers', 'Five strangers', 'Six strangers', 'Seven strangers', 'Eight strangers', 'Nine strangers'][10 - n]}.`);
export const day = (d) => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export function enquiry({ name = '', email = '', size = '' }) { const e = {}; if (!name.trim()) e.name = 'Tell us who to reply to'; if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) e.email = 'Check the email address'; if (!(+size >= 10)) e.size = 'Private events start at one table, so 10 guests or more'; return e; }
export function newEvent({ town = '', date = '', price = '', seats = '' }) { const e = {}; if (!town.trim()) e.town = 'Add a town'; if (!/^\d{4}-\d\d-\d\d$/.test(date)) e.date = 'Pick a date'; if (!(+price > 0)) e.price = 'Add a price'; if (!(+seats >= 10) || +seats % 10) e.seats = 'Seats go in tables of 10'; return e; }
