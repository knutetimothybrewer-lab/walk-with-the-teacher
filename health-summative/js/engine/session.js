/* session.js — one student's progress. Autosaved to localStorage on every change. */
import { storage } from './storage.js';
import { hashStr } from './rng.js';
import { itemOutcome, partsOutcome, totals } from './scoring.js';
import { triesFor } from './parts.js';

export const studentKey = (s) =>
  `${s.first} ${s.last}`.trim().toLowerCase().replace(/\s+/g, ' ') + '|' + String(s.period).toLowerCase() + '|' + String(s.code).toLowerCase();

const key = (cfg, sk) => `wwt:${cfg.assessmentVersion}:s:${sk}`;
const activeKey = (cfg) => `wwt:${cfg.assessmentVersion}:active`;

export class Session {
  constructor(data, cfg) { Object.assign(this, data); this.cfg = cfg; }

  static create(student, cfg, { retakeNo = 0, settings = {}, codeVerified = 'local' } = {}) {
    const sk = studentKey(student);
    const now = Date.now();
    return new Session({
      v: 1, sk, student, retakeNo, codeVerified,
      seed: `${sk}|${retakeNo}|${cfg.assessmentVersion}`,
      startedAt: now, endedAt: null, activeMs: 0, lastTouch: now,
      pos: { station: 0, step: 0, phase: 'intro' },   // phase: intro | item | done
      stationsDone: [], items: {}, helpOpens: 0, status: 'in-progress',
      settings, result: null, sent: false,
    }, cfg);
  }

  static load(cfg, sk) {
    const d = storage.get(key(cfg, sk));
    return d ? new Session(d, cfg) : null;
  }
  static activeKey(cfg) { return storage.get(activeKey(cfg)); }
  static setActive(cfg, sk) { storage.set(activeKey(cfg), sk); }
  static clearActive(cfg) { storage.remove(activeKey(cfg)); }
  static remove(cfg, sk) { storage.remove(key(cfg, sk)); }

  save() {
    const { cfg, ...data } = this;
    storage.set(key(this.cfg, this.sk), data);
    Session.setActive(this.cfg, this.sk);
  }

  /** Count active time (gaps over 2 minutes count as 5 seconds). */
  touch() {
    const now = Date.now();
    const gap = now - this.lastTouch;
    this.activeMs += gap < 120000 ? gap : 5000;
    this.lastTouch = now;
  }

  itemState(id) { return (this.items[id] ||= { attempts: [], done: false, skipped: false, earned: 0, solved: false }); }

  /** Record one attempt. Returns the item state. */
  recordAttempt(rec, { fraction, resp, wrongSummary }) {
    this.touch();
    const st = this.itemState(rec.id);
    st.attempts.push({ fraction, t: Date.now() });
    st.resp = resp;
    if (st.attempts.length === 1 && fraction < 1 - 1e-9) st.firstWrong = wrongSummary || '';
    const out = itemOutcome(rec.points, st.attempts, this.cfg);
    st.earned = out.earned; st.solved = out.solved;
    st.done = out.solved || st.attempts.length >= this.cfg.maxAttempts;
    this.save();
    return st;
  }

  /**
   * Record one try on part `k` of a question in parts. Saved at once, so a reload never gives a try back.
   * Ignored (returns the state unchanged) unless `k` is the next open part and `pick` is a choice not tried yet.
   */
  recordPart(rec, k, pick) {
    const st = this.itemState(rec.id);
    st.parts ||= []; st.at ??= 0;
    const part = rec.parts[k];
    if (this.status === 'final' || st.done || !part || !part.options[pick] || st.parts.filter(p => p.done).length !== k) return st;
    const ps = (st.parts[k] ||= { picks: [], ok: false, done: false });
    if (ps.picks.includes(pick)) return st;
    this.touch();
    ps.picks.push(pick);
    ps.ok = part.options[pick].ok;
    ps.done = ps.ok || ps.picks.length >= triesFor(part, this.cfg);
    if (!ps.ok && !st.firstWrong) st.firstWrong = `${part.text || part.ask} -> ${part.options[pick].t}`.slice(0, 140);
    const out = partsOutcome(rec.points, st.parts, rec.parts.length, this.cfg);
    st.earned = out.earned; st.solved = out.solved; st.done = out.done;
    st.at = k;
    this.save();
    return st;
  }

  /** Move on to the next part (kept, so a reload opens the same part). */
  toPart(rec, k) { const st = this.itemState(rec.id); st.at = k; this.touch(); this.save(); }

  skip(rec) {
    this.touch();
    const st = this.itemState(rec.id);
    st.skipped = true; st.done = true; st.solved = true; st.earned = rec.points; st.attempts = [];
    delete st.parts; delete st.at;
    this.save();
    return st;
  }

  rows(plan) {
    return plan.all.map(r => {
      const st = this.items[r.id];
      return { id: r.id, station: r.station, topic: r.topic, points: r.points, earned: st ? st.earned : 0 };
    });
  }

  totals(plan) { return totals(this.rows(plan)); }

  /** Seeded fingerprint for "same student, same device" checks. */
  fingerprint() { return hashStr(this.sk + this.startedAt).toString(36); }
}
