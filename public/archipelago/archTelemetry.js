import { ARCH_STATE, emit } from './archBus.js';
import { routeAgentToZone } from '../sectionIdentity.js';

const positive = n => Number.isFinite(n) ? Math.max(0, n) : 0;
export class ArchTelemetry {
  constructor() {
    this.previous = new Map();
    this.history = [];
    this.clock = 0;
    this.clean = 0;
    this.launchAge = Infinity;
    this.build = 0;
    this.collapseStart = 0;
    this.nextFlash = 0;
    this.supplyArmed = true;
    this.storm = false;
    this.aurora = false;
    this.limited = false;
    this.initial = true;
  }

  launch() {
    if (this.launchAge < 34) return;
    this.launchAge = 0;
    Object.assign(ARCH_STATE.sim.rocket, { state: 'COUNTDOWN', countdown: 10, layer: 'L5', yOff: 0 });
    emit('launch', { countdown: 10 });
  }

  update(dt, agents, actors, beam) {
    const sim = ARCH_STATE.sim;
    this.clock += dt;
    let busy = 0, limited = 0, context = 0, errors = 0, tokens = 0, tools = 0, streak = 0;
    const seen = new Set();
    for (const a of agents) {
      if (!a) continue;
      const prev = this.previous.get(a.id);
      const route = routeAgentToZone(a);
      const error = route.priority === 1;
      const alert = error ? 'z7' : (a.contextPct >= 90 ? 'z4' : null);
      const actor = actors?.get?.(a.id) ?? actors?.[a.id];
      if (alert && alert !== prev?.alert) beam(alert, actor);
      const active = Boolean(a.isBusy ?? (a.state === 'working'));
      const done = /^(completed|success|done|finished|celebrating)$/.test(a.state) || a.runStatus === 'completed';
      const islandId = actor?.room === 99 ? 'hub' : 'z' + (actor?.room || route.roomId);
      if ((done && !prev?.done) || (prev?.active && !active && !error && a.state === 'idle')) emit('lantern', { islandId });
      const launched = !!(a.prMerged || a.deployDone || /^(pr_merged|deploy_done)$/.test(a.activity?.action) ||
        (done && (a.phase === 'ship_deploy' || prev?.phase === 'ship_deploy')));
      if (launched && !prev?.launched) this.launch();
      const stamp = [a.updatedAt, a.activity?.action, a.activity?.toolName, a.activity?.detail, a.state].join('|');
      if (stamp !== prev?.stamp) {
        const tool = !!(a.activity?.toolName || a.activity?.action === 'tool' || a.phase === 'tool_call');
        this.history.push({ time: this.clock, error, tool });
      }
      busy += Number(active);
      limited += Number(route.priority === 3 || a.state === 'rate_limited' || a.state === 'waiting_retry');
      errors += Number(error);
      context = Math.max(context, positive(a.contextPct));
      tokens += positive(a.tokensPerMin);
      tools += positive(a.toolCallsPerMin);
      streak = Math.max(streak, positive(a.testsGreenStreakMin));
      this.previous.set(a.id, { active, done, stamp, alert, launched, phase:a.phase });
      seen.add(a.id);
    }
    for (const id of this.previous.keys()) if (!seen.has(id)) this.previous.delete(id);
    while (this.history.length && this.history[0].time <= this.clock - 300) this.history.shift();
    let recentErrors = 0, recentTools = 0;
    for (const e of this.history) {
      recentErrors += Number(e.error);
      recentTools += Number(e.tool && e.time > this.clock - 60);
    }
    const priorClean = this.clean;
    this.clean = errors ? 0 : this.clean + dt;
    const green = errors ? 0 : Math.max(streak, this.clean / 60);
    const load = sim.load;
    load.activeAgents = busy;
    load.rateLimitedCount = limited;
    load.contextPeakPct = Math.min(100, context);
    load.testsGreenStreakMin = green;
    const smooth = this.initial ? 1 : -Math.expm1(-dt / 8);
    this.initial = false;
    const rate = Math.max(errors / Math.max(1, agents.length), recentErrors / Math.max(1, this.history.length));
    for (const [key, value] of [['errorRate5m', rate], ['tokensPerMin', tokens], ['toolCallsPerMin', tools || recentTools]]) {
      load[key] += (value - load[key]) * smooth;
    }
    if (load.tokensPerMin > 2000 && this.supplyArmed) {
      emit('supplyDrop', { islandId: 'hub' });
      this.supplyArmed = false;
    }
    if (load.tokensPerMin < 1600) this.supplyArmed = true;
    if (limited && !this.limited) {
      sim.hourglassFlip = 1;
      emit('hourglassFlip', {});
    } else sim.hourglassFlip = Math.max(0, sim.hourglassFlip - dt);
    this.limited = limited > 0;
    const storm = load.errorRate5m > (this.storm ? 0.15 : 0.2);
    const aurora = !recentErrors && !errors && green >= 15;
    if (storm !== this.storm) emit('storm', { active: storm });
    if (aurora !== this.aurora) emit('aurora', { active: aurora });
    this.storm = storm;
    this.aurora = aurora;
    const blend = -Math.expm1(-dt / 3);
    sim.stormAlpha += (Number(storm) - sim.stormAlpha) * blend;
    sim.auroraAlpha += (Number(aurora) - sim.auroraAlpha) * blend;
    const hour = new Date().getHours();
    sim.tod = hour < 5 || hour >= 20 ? 'NIGHT' : hour < 9 ? 'DAWN' : hour < 17 ? 'DAY' : 'DUSK';
    sim.flashAlpha = Math.max(0, sim.flashAlpha - dt * 0.08 / 0.12);
    if (storm && this.clock >= this.nextFlash) {
      this.nextFlash = this.clock + 4 + 4 * Math.random();
      sim.flashAlpha = 0.08;
    }
    const old = sim.b11;
    if (errors && (old === 'COMPLETE' || old === 'REBUILDING')) {
      sim.b11 = 'COLLAPSING';
      this.collapseStart = this.build;
    }
    if (sim.b11 === 'COLLAPSING') {
      this.build = Math.max(0, this.build - dt * this.collapseStart / 1.2);
      if (this.build <= 1e-9) { this.build = 0; sim.b11 = 'RUINED'; }
    } else if (!errors && green >= 10) {
      const buildTime = streak >= 10 ? dt : Math.max(0, this.clean - Math.max(600, priorClean));
      this.build = Math.min(1, this.build + buildTime / 44);
      sim.b11 = this.build === 1 ? 'COMPLETE' : 'REBUILDING';
    }
    sim.b11Progress = this.build;
    if (old !== sim.b11) emit('b11' + sim.b11, { progress: this.build });
    this.launchAge += dt;
    const age = this.launchAge, rocket = sim.rocket;
    rocket.state = age < 10 ? 'COUNTDOWN' : age < 10.4 ? 'IGNITION' : age < 14 ? 'ASCENDING' : age < 30 ? 'AWAY' : age < 34 ? 'RESETTING' : 'IDLE';
    rocket.countdown = Math.max(0, Math.ceil(10 - age));
    rocket.layer = age >= 12 && age < 30 ? 'L3' : 'L5';
    rocket.yOff = age < 10.4 || age >= 34 ? 0 : age < 14 ? -32 * (age - 10.4) ** 2 : age < 30 ? -420 : (34 - age) * 10;
    sim.shakePx = age >= 10 && age < 10.4 && !ARCH_STATE.render.reduceMotion ? 2 : 0;
    if (ARCH_STATE.render.reduceMotion) sim.flashAlpha = 0;
  }
}
