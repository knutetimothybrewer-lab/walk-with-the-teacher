// Three-attempt scoring. An "attempt" is one press of CHECK ANSWER.
// 1st try = 100%, 2nd = 85%, 3rd = 75%, never correct = 0. A question asked in parts applies this to each part.
export const ATTEMPT_CREDIT = [1, 0.85, 0.75];
export const MAX_ATTEMPTS = 3;

export const creditFor = (attemptNo) => ATTEMPT_CREDIT[attemptNo - 1] || 0;
export const roundPts = (x) => Math.round(x * 100) / 100;

// rec = { attempts:[{n, correct, resp, t}], status:'open'|'correct'|'locked' }
// A question asked in parts (js/parts.js) keeps rec.n = how many parts and rec.parts = { key: { attempts, max, status } }.
// Its parts share the points equally and each part uses the same credit table. Part points are never rounded one by one.
export function earnedFor(pts, rec) {
  if (!rec) return 0;
  if (rec.parts) return pts * Object.values(rec.parts).reduce((a, p) => a + creditFor(tryOf(p)), 0) / rec.n;
  return roundPts(pts * creditFor(tryOf(rec)));
}
/** Which try was right (0 = none). */
export const tryOf = (r) => (r.attempts.find((a) => a.correct) || { n: 0 }).n;
/** For a question asked in parts: { right, done, last } (last = the latest try any right part needed). */
export function partCounts(rec) {
  const all = Object.values(rec.parts), tries = all.map(tryOf).filter(Boolean);
  return { right: tries.length, done: all.filter((p) => p.status !== 'open').length, last: Math.max(0, ...tries) };
}
/** 1, 2 or 3 = all right on that try; 'partly' = some parts right; 'missed'; 'open'. */
export function outcome(rec) {
  if (!rec) return 'open';
  if (rec.parts) { const c = partCounts(rec); if (c.right === rec.n) return c.last; if (c.right) return 'partly'; }
  else if (tryOf(rec)) return tryOf(rec);
  return rec.status === 'locked' ? 'missed' : 'open';
}

export const DOMAINS = [
  ['found', 'Nutrition Foundations'],
  ['labels', 'Nutrition Labels'],
  ['activity', 'Physical Activity & FITT'],
  ['marketing', 'Marketing Literacy'],
  ['goals', 'SMART Goal Setting'],
  ['systems', 'Food Systems'],
  ['integrated', 'Integrated Decision-Making']
];
export const DOMAIN_NAME = Object.fromEntries(DOMAINS);
export const DOMAIN_SHORT = { found: 'Foundations', labels: 'Labels', activity: 'Activity/FITT', marketing: 'Marketing', goals: 'SMART Goals', systems: 'Food Systems', integrated: 'Integrated' };

/** 'Strong Understanding' | 'Developing' | 'Review Recommended' */
export function masteryLabel(pct, cfg = { strongAt: 85, developingAt: 70 }) {
  return pct >= cfg.strongAt ? 'Strong Understanding' : pct >= cfg.developingAt ? 'Developing' : 'Review Recommended';
}

// parts: array of question definitions in the student's plan; answers: map id -> rec
export function totals(parts, answers) {
  const out = { earned: 0, possible: 0, first: 0, second: 0, third: 0, partly: 0, missed: 0, unanswered: 0, byDomain: {} };
  for (const [d] of DOMAINS) out.byDomain[d] = { earned: 0, possible: 0 };
  for (const q of parts) {
    const rec = answers[q.id];
    const e = earnedFor(q.pts, rec);
    out.possible += q.pts;
    out.earned += e;
    const bd = out.byDomain[q.domain];
    bd.possible += q.pts; bd.earned += e;
    out[{ 1: 'first', 2: 'second', 3: 'third', partly: 'partly', missed: 'missed', open: 'unanswered' }[outcome(rec)]]++;
  }
  out.earned = roundPts(out.earned); out.possible = roundPts(out.possible);
  for (const d of Object.values(out.byDomain)) { d.earned = roundPts(d.earned); d.possible = roundPts(d.possible); }
  out.pct = out.possible ? Math.round((out.earned / out.possible) * 1000) / 10 : 0;
  return out;
}
