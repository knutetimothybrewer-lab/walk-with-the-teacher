/* teacher.js — the teacher reset code (Settings > Teacher reset): wipes this device's attempt so a student can start
   over. It opens no questions or answers. Only a SHA-256 hash is stored, in config.js (teacherCodeHash). */

const enc = new TextEncoder();
export const TEACHER_SALT = 'wwt-teacher:';

export async function hashTeacherCode(raw) {
  const norm = String(raw || '').trim().toUpperCase();
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(TEACHER_SALT + norm));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

export async function isTeacherCode(cfg, raw) {
  if (!cfg.teacherCodeHash || !raw || !String(raw).trim()) return false;
  try { return (await hashTeacherCode(raw)) === cfg.teacherCodeHash; } catch { return false; }
}
