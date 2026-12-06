/* Terrier Timing: meet mode logic. Pure functions only (no DOM), so everything here is unit-tested. */

/** Events a coach can pick. `offset`: where the first lap-line is crossed (finish-line formats). `shift`: extra metres before the nominal marks (mile, two miles). */
export const EVENTS = [
  {id: '55', label: '55m', dist: 55, group: 'Sprints'},
  {id: '60', label: '60m', dist: 60, group: 'Sprints'},
  {id: '100', label: '100m', dist: 100, group: 'Sprints'},
  {id: '200', label: '200m', dist: 200, group: 'Sprints'},
  {id: '300', label: '300m', dist: 300, group: 'Sprints'},
  {id: '400', label: '400m', dist: 400, group: 'Sprints'},
  {id: '500', label: '500m', dist: 500},
  {id: '600', label: '600m', dist: 600},
  {id: '800', label: '800m', dist: 800},
  {id: '1000', label: '1000m', dist: 1000},
  {id: '1200', label: '1200m', dist: 1200},
  {id: '1500a', label: '1500m', note: 'Laps at the finish line', dist: 1500, offset: 300},
  {id: '1500b', label: '1500m', note: 'Laps at the start line', dist: 1500},
  {id: '1600', label: '1600m', dist: 1600},
  {id: 'mile', label: 'Mile', note: 'Long first lap', dist: 1609.34, shift: 9.34},
  {id: '2000', label: '2000m', dist: 2000},
  {id: '2000sc', label: '2000m Steeplechase', dist: 2000},
  {id: '3000a', label: '3000m', note: 'Laps at the finish line', dist: 3000, offset: 200},
  {id: '3000b', label: '3000m', note: 'Laps at the start line', dist: 3000},
  {id: '3000sca', label: '3000m Steeplechase', note: 'Laps at the finish line', dist: 3000, offset: 200},
  {id: '3000scb', label: '3000m Steeplechase', note: 'Laps at the start line', dist: 3000},
  {id: '3200', label: '3200m', dist: 3200},
  {id: '2mile', label: 'Two Miles', note: 'Long first lap', dist: 3218.69, shift: 18.69},
  {id: '5000a', label: '5000m', note: 'Laps at the finish line', dist: 5000, offset: 200},
  {id: '5000b', label: '5000m', note: 'Laps at the start line', dist: 5000},
  {id: '8000', label: '8000m', dist: 8000},
  {id: '10000', label: '10,000m', dist: 10000},
  {id: 'open', label: 'Open Distance', note: 'Runs until you stop it', dist: 80000, open: true},
];
export const eventById = id => EVENTS.find(e => e.id === (id === '3000sc' ? '3000sca' : id)) || EVENTS.find(e => e.id === '1600');
export const eventName = ev => ev.label + (ev.note ? ` (${ev.note.toLowerCase()})` : '');

/** The tap spacings that make sense for an event. The last one (the whole race) means "finish only". */
export function tapOptions(ev) {
  if (ev.open) return [100, 200, 400];
  const opts = [100, 200, 400].filter(t => t < ev.dist - (ev.shift || 0) - 1);
  return [...opts, Math.round(ev.dist)];
}
export function defaultTap(ev) {
  if (ev.dist <= 400) return Math.round(ev.dist);
  if (ev.dist <= 1000) return 200;
  return 400;
}

/** Marks where the coach taps: [{d: real metres, n: nominal metres, label}], the last mark is the finish. */
export function eventMarks(ev, tap) {
  const t = tap || defaultTap(ev), off = ev.offset || 0, shift = ev.shift || 0, nominal = ev.dist - shift, out = [];
  if (t >= nominal - 1) return [{d: ev.dist, n: Math.round(ev.dist), label: finishLabel(ev)}];
  for (let n = off || t; n < nominal - 1; n += t) out.push({d: n + shift, n, label: `${Math.round(n + shift)}m`});
  out.push({d: ev.dist, n: Math.round(ev.dist), label: finishLabel(ev)});
  return out;
}
const finishLabel = ev => ev.id === 'mile' ? 'Mile' : ev.id === '2mile' ? '2 Mile' : `${Math.round(ev.dist)}m`;

/** A mark closes a 400m block when splitting finer than 400 (so 200 taps still give every 400). */
export function blockMarks(ev, tap, marks, block = 400) {
  const t = tap || defaultTap(ev);
  if (t >= block) return new Set();
  const off = ev.offset || 0;
  return new Set(marks.map((m, i) => i).filter(i => marks[i].n !== Math.round(ev.dist) && (marks[i].n - off) % block === 0));
}

/** Everything the screen shows, from the cumulative times (ms) taken so far. Newest row is last. */
export function raceRows(ev, tap, cums, est = 'smart') {
  const marks = eventMarks(ev, tap), blocks = blockMarks(ev, tap, marks), rows = [];
  let lastBlock = 0;
  for (let i = 0; i < cums.length && i < marks.length; i++) {
    const prev = i ? cums[i - 1] : 0, isFinal = i === marks.length - 1;
    let block = null;
    if (blocks.has(i)) {block = cums[i] - lastBlock; lastBlock = cums[i];}
    else if (isFinal && blocks.size && marks.length > 1 && Math.abs(((marks[i].d - (ev.shift || 0) - (ev.offset || 0)) % 400 + 400) % 400) < 0.01) block = cums[i] - lastBlock;
    rows.push({i, label: marks[i].label, d: marks[i].d, cum: cums[i], lap: cums[i] - prev, lapNo: i + 1,
      block, remaining: ev.open ? null : marks.length - 1 - i, est: ev.open ? null : estimateFinish(marks, cums.slice(0, i + 1), est), final: isFinal && !ev.open});
  }
  return {marks, rows};
}

/** Predicted finish time (ms) from the splits so far. `simple` is straight extrapolation; `smart` follows the trend. */
export function estimateFinish(marks, cums, mode = 'smart') {
  const n = cums.length;
  if (!n) return null;
  if (n >= marks.length) return cums[marks.length - 1];
  const D = marks[marks.length - 1].d, dLast = marks[n - 1].d, tLast = cums[n - 1];
  if (mode === 'simple' || n < 2) return Math.round(tLast / dLast * D);
  const pace = i => (cums[i] - (i ? cums[i - 1] : 0)) / (marks[i].d - (i ? marks[i - 1].d : 0));
  const from = Math.max(n >= 3 ? 1 : 0, n - 3), idx = [];
  for (let i = from; i < n; i++) idx.push(i);
  const p = idx.map(pace), last = p[p.length - 1], prev = p.length > 1 ? p[p.length - 2] : last;
  const base = p.length > 1 ? 0.6 * last + 0.4 * prev : last;
  const slope = p.length > 1 ? (last - p[0]) / (p.length - 1) : 0;
  const segsLeft = marks.length - n, remDist = D - dLast;
  let avg = base + 0.5 * slope * (segsLeft + 1) / 2;
  avg = Math.min(base * 1.10, Math.max(base * 0.95, avg));
  return Math.round(tLast + avg * remDist);
}

/** Ready-to-share text for a saved race. */
export function raceText(race, fmt) {
  if (race.relay && race.legs && race.legs.length) {
    const out = [`${race.athlete} · ${race.eventLabel} · ${fmt(race.final)}${race.time ? ' · ' + race.time : ''}`];
    for (const b of relayBlocks(race)) {
      out.push('', `${ORD[b.leg]} ${b.name || ''} ${b.dist ? b.dist + 'm' : ''} ${b.ms != null ? fmt(b.ms) : ''}`.replace(/ +/g, ' ').trim());
      for (const r of b.rows) out.push(`  ${r.mark}  split ${fmt(r.split)}  individual ${fmt(r.indiv)}  relay ${fmt(r.relay)}`);
    }
    return out.join('\n');
  }
  const lines = [`${race.athlete} · ${race.eventLabel} · ${fmt(race.final)}${race.time ? ' · ' + race.time : ''}`];
  for (const r of race.rows) lines.push(`${r.label}  ${fmt(r.cum)}  (${fmt(r.lap)}${r.block != null ? `, 400: ${fmt(r.block)}` : ''})`);
  return lines.join('\n');
}

/** Relay presets. `legs` are leg distances, `tap` is the spacing inside a leg (0 = only at the exchange). */
export const RELAYS = [
  {id: '4x100', label: '4x100', legs: [100, 100, 100, 100], tap: 0},
  {id: '4x200', label: '4x200', legs: [200, 200, 200, 200], tap: 0},
  {id: '4x400', label: '4x400', legs: [400, 400, 400, 400], tap: 0},
  {id: '4x400-200', label: '4x400', note: 'Lap at 200m mark', legs: [400, 400, 400, 400], tap: 200},
  {id: '4x800-400', label: '4x800', note: 'Lap at 400m mark', legs: [800, 800, 800, 800], tap: 400},
  {id: '4x800-200', label: '4x800', note: 'Lap at 200m mark', legs: [800, 800, 800, 800], tap: 200},
  {id: '4x1600', label: '4x1600', note: 'Lap at 400m mark', legs: [1600, 1600, 1600, 1600], tap: 400},
  {id: '800smr-a', label: '800 SMR', note: '200-100-100-400', legs: [200, 100, 100, 400], tap: 0},
  {id: '800smr-b', label: '800 SMR', note: '100-100-200-400', legs: [100, 100, 200, 400], tap: 0},
  {id: '1600smr-1', label: '1600 SMR 1', note: '400-200-200-800', legs: [400, 200, 200, 800], tap: 0},
  {id: '1600smr-2', label: '1600 SMR 2', note: '200-200-400-800', legs: [200, 200, 400, 800], tap: 0},
  {id: '3000dmr', label: '3000 DMR', note: '800-200-400-1600', legs: [800, 200, 400, 1600], tap: 400},
  {id: '4000dmr-400', label: '4000 DMR', note: '1200-400-800-1600, lap at 400m', legs: [1200, 400, 800, 1600], tap: 400},
  {id: '4000dmr-200', label: '4000 DMR', note: '1200-400-800-1600, lap at 200m', legs: [1200, 400, 800, 1600], tap: 200},
];
export const relayById = id => RELAYS.find(r => r.id === id) || RELAYS[0];

/** Taps for a relay: [{leg, n (metres into the leg), d (metres into the race), label, legEnd}] */
export function relayMarks(relay) {
  const out = []; let base = 0;
  relay.legs.forEach((len, leg) => {
    const t = relay.tap && relay.tap < len ? relay.tap : len;
    for (let n = t; n < len; n += t) out.push({leg, n, d: base + n, label: `${n}m`, legEnd: false});
    out.push({leg, n: len, d: base + len, label: `${len}m`, legEnd: true});
    base += len;
  });
  return out;
}

export function todayISO(now = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
export const meetTabName = (date, name) => (`Meet ${date.slice(5)}${name ? ' ' + name : ''}`).replace(/[\[\]*?:\/\\]/g, '').slice(0, 99);

export const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];

/** Predicted relay finish (ms). Uses goals for legs not yet run, pace otherwise. `nowMs` (time since the gun) stops a goal being shorter than the leg already run. */
export function relayEstimate(relay, cums, goals = [], nowMs = 0) {
  const marks = relayMarks(relay), n = cums.length;
  if (n >= marks.length) return cums[marks.length - 1];
  const leg = marks[n].leg, legLen = relay.legs[leg];
  let legStartD = 0; for (let l = 0; l < leg; l++) legStartD += relay.legs[l];
  let legStartT = 0;
  for (let i = n - 1; i >= 0; i--) if (marks[i].leg < leg) {legStartT = cums[i]; break;}
  const paceAll = n ? cums[n - 1] / marks[n - 1].d : null;
  const inLeg = [], inLegMarks = [];
  for (let i = 0; i < n; i++) if (marks[i].leg === leg) {inLeg.push(cums[i] - legStartT); inLegMarks.push({d: marks[i].d - legStartD});}
  let legEst = null;
  if (inLeg.length) {
    const lm = [...inLegMarks]; const rest = marks.filter(x => x.leg === leg).map(x => ({d: x.d - legStartD}));
    legEst = estimateFinish(rest, inLeg, 'simple');
  } else if (goals[leg]) legEst = goals[leg];
  else if (paceAll != null) legEst = paceAll * legLen;
  if (legEst == null) return null;
  if (nowMs) legEst = Math.max(legEst, nowMs - legStartT);
  let total = legStartT + legEst;
  for (let l = leg + 1; l < relay.legs.length; l++) {
    const g = goals[l] || (paceAll != null ? paceAll * relay.legs[l] : null);
    if (g == null) return null;
    total += g;
  }
  return Math.round(total);
}

/**
 * Per-athlete breakdown of a saved relay. Each block is one leg: the runner, the leg distance and time, and a row per
 * mark with the split, the time since that runner got the baton (individual) and the time on the relay clock.
 * Works on races saved before rows carried a leg number by reading it from the label ("2nd · 200m").
 */
export function relayBlocks(race) {
  const blocks = [], byLeg = new Map();
  let start = 0, prevLeg = -1, prevCum = 0;
  for (const r of race.rows || []) {
    const parts = String(r.label).split(' · ');
    const leg = r.leg != null ? r.leg : Math.max(0, ORD.indexOf(parts[0]));
    const mark = r.mark != null ? r.mark : (parts[1] || parts[0]).replace(/m$/, '');
    if (leg !== prevLeg) { start = prevCum; prevLeg = leg; }
    if (!byLeg.has(leg)) {
      const info = (race.legs || [])[blocks.length] || {};
      const b = {leg, name: info.name || '', dist: info.dist || null, ms: info.ms != null ? info.ms : null, rows: []};
      byLeg.set(leg, b); blocks.push(b);
    }
    byLeg.get(leg).rows.push({mark, split: r.lap, indiv: r.cum - start, relay: r.cum});
    prevCum = r.cum;
  }
  for (const b of blocks) if (b.dist == null) { const last = b.rows.at(-1); b.dist = last ? Number(last.mark) || null : null; }
  return blocks;
}
