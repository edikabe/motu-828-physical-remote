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
      this.levels = Object.fromEntries(ids.map((id, i) => [id, [-42, -55, -61, -48, -32, -70, -50, -65][i]]));
      for (const id of ids) this.modes[id] = { mute: false, mono: id === 'monitors12' ? false : null };
    }
  }

  get db() {
    return this.rejected.has(this.output) ? null : this.levels[this.output];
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
