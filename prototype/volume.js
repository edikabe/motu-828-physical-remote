export const outputs = {
  monitors12: 'MONITORING', headphones1: 'PHONES #1', headphones2: 'PHONES #2',
  line12: 'MAIN OUT 1–2', line34: 'LINE OUT 3–4', line56: 'LINE OUT 5–6',
  line78: 'LINE OUT 7–8', line910: 'LINE OUT 9–10',
};
export const ids = Object.keys(outputs);
export const displayDb = db => db == null ? '—' : db === -100 ? '−∞' : String(db).replace('-', '−');

// Each connection starts with unknown levels and modes until CueMix supplies them.
export class Remote {
  modes = {};
  queuedModes = new Map();
  output = ids[0];
  levels = {};
  pending = 0;
  sequence = 0;
  rejected = new Map();

  constructor(send) {
    this.send = send;
    if (!send) {
      this.levels = Object.fromEntries(ids.map((id, i) => [id, [-18, -21, -24, -48, -32, -70, -50, -65][i]]));
      for (const id of ids) this.modes[id] = { mute: false, mono: id === 'monitors12' ? false : null };
    }
  }

  get db() {
    return this.rejected.has(this.output) ? null : this.levels[this.output];
  }

  get musicGain() {
    if (this.send || !['monitors12', 'headphones1', 'headphones2'].includes(this.output)) return 0;
    if (this.mode('mute') || this.db == null || this.db <= -100) return 0;
    return 10 ** (this.db / 20);
  }

  select(output) {
    this.pending = 0;
    this.queuedModes.clear();
    this.output = output;
  }

  mode(key) {
    if (key !== 'mute' && !(key === 'mono' && this.output === 'monitors12')) return null;
    const value = this.modes[this.output]?.[key];
    return typeof value === 'boolean' ? value : null;
  }

  toggle(key) {
    const active = this.mode(key);
    if (active == null) return;
    if (!this.send) {
      this.modes[this.output][key] = !active;
      return;
    }
    this.queuedModes.set(key, !active);
    this.flush();
  }

  snapshot(values) {
    for (const id of ids) {
      const db = values[id];
      this.levels[id] = Number.isInteger(db) && db >= -100 && db <= 0 ? db : null;
      // Watch can keep reporting a stale stereo value until both channels agree again.
      if (this.rejected.get(id) !== this.levels[id]) this.rejected.delete(id);
    }
    if (this.db == null) this.pending = 0;
  }

  turn(step) {
    if (this.db == null || Math.abs(step) !== 1) return;
    if (!this.send) {
      this.levels[this.output] = Math.min(0, Math.max(-100, this.db + step));
      return;
    }
    this.pending = Math.min(3, Math.max(-3, this.pending + step));
    this.flush();
  }

  flush() {
    if (this.inFlight) return;
    const output = this.output;
    for (const [key, enabled] of this.queuedModes) {
      this.queuedModes.delete(key);
      const current = this.mode(key);
      if (current == null || current === enabled) continue;
      const action = key === 'mute' ? 'setMute' : 'setMono';
      // Only fill this pending snapshot on reply; a newer /ws/modes takes priority.
      this.pendingMode = this.modes[output];
      this.pendingMode[key] = null;
      this.inFlight = { id: ++this.sequence, action, output, enabled };
      return this.send(this.inFlight);
    }
    if (!this.pending) return;
    const db = Math.sign(this.pending);
    this.pending -= db;
    this.inFlight = { id: ++this.sequence, action: 'adjust', output, db };
    this.send(this.inFlight);
  }

  reply({ id, status }) {
    if (!this.inFlight || id !== this.inFlight.id) throw new Error('Réponse inattendue');
    const { output, action, enabled } = this.inFlight;
    if (action !== 'adjust') {
      const key = action === 'setMute' ? 'mute' : 'mono';
      if (status === 'sent' || status === 'unchanged') {
        if (this.pendingMode === this.modes[output] && this.pendingMode[key] === null) this.pendingMode[key] = enabled;
      } else if (status !== 'unknown_state' && status !== 'unsupported') {
        throw new Error('Commande refusée');
      }
      this.pendingMode = null;
    } else if (status === 'unknown_volume') {
      this.rejected.set(output, this.levels[output]);
      this.pending = 0;
    } else if (status !== 'sent' && status !== 'limit') {
      throw new Error('Commande refusée');
    }
    this.inFlight = null;
    this.flush();
  }
}

// Étalonné au 828 : le flux CueMix mesure avant le volume de sortie, 2 crans bruts par dB (linéaire de +6 à −24 dB).
// L'ancrage absolu est approximatif (±1 dB) et le serveur quantifie à 0–100, soit ±1,3 dB par pas.
export function estimatedOutputDb(percent, db) {
  if (db == null || percent === 0) return null;
  return Math.min(0, 10 - (254 - percent * 2.54) / 2) + db;
}

// La barre est pleine au plafond choisi (0 à −30 dB). Seuils des vumètres usuels, à ajuster à l'oreille :
// vert, puis orange à 18 dB sous le plafond, rouge à 6 dB sous le plafond.
export function meterBar(percent, db, ceiling = 0) {
  const level = estimatedOutputDb(percent, db);
  if (level == null) return { height: 0, color: '#52f5df' };
  return {
    height: Math.round(Math.max(0, Math.min(100, (level + 60) * 100 / (60 + ceiling)))),
    color: level > ceiling - 6 ? '#ff5148' : level > ceiling - 18 ? '#ffb02e' : '#52f5df'
  };
}
