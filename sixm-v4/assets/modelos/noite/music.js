/**
 * Ambient music composed in code with the Web Audio API, so no audio file is needed.
 * effects.js only loads this file after a click on [data-music]. Exposes window.ambient.
 */
(() => {
  'use strict';

  const TEMPO = 72;
  const STEP_SECONDS = 60 / TEMPO / 4;
  const STEPS_PER_BAR = 16;
  const CHORD_STEPS = STEPS_PER_BAR * 2;
  /** Am9, Fmaj7, Cmaj7, G6 as MIDI notes. */
  const CHORDS = [
    [57, 60, 64, 67, 71],
    [53, 57, 60, 64],
    [48, 52, 55, 59],
    [55, 59, 62, 64],
  ];
  const ARPEGGIO = new Map([[0, 0], [3, 2], [6, 1], [10, 3], [12, 2], [14, 1]]);
  const BELL_STEPS = [4, 10];
  const SCHEDULE_EVERY_MS = 100;
  const SCHEDULE_AHEAD_S = 0.35;
  const MASTER_GAIN = 0.7;
  const FADE_IN_S = 1.6;
  const FADE_OUT_S = 0.5;
  /** Without a sound output, some browsers never answer resume(). */
  const START_LIMIT_MS = 3000;

  let engine = null;
  let playing = false;
  let step = 0;
  let nextAt = 0;
  let timer;
  let sleep;

  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

  function build() {
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    master.connect(context.createDynamicsCompressor()).connect(analyser).connect(context.destination);

    const echo = context.createGain();
    const delay = context.createDelay(2);
    delay.delayTime.value = STEP_SECONDS * 3;
    const feedback = context.createGain();
    feedback.gain.value = 0.34;
    echo.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(master);
    return { context, master, analyser, echo, samples: new Uint8Array(analyser.fftSize) };
  }

  /** A gain that rises to `peak`, holds and dies away. */
  function envelope(context, at, peak, attack, hold, release) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.setValueAtTime(peak, at + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
    return gain;
  }

  function tone(context, type, frequency, at, until, detune = 0) {
    const node = context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.detune.value = detune;
    node.start(at);
    node.stop(until);
    node.onended = () => node.disconnect();
    return node;
  }

  function pad(midi, at, seconds) {
    const { context, master } = engine;
    const amp = envelope(context, at, 0.05, 1.4, seconds - 1.4, 2);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, at);
    filter.frequency.linearRampToValueAtTime(1500, at + seconds / 2);
    filter.frequency.linearRampToValueAtTime(600, at + seconds + 2);
    for (const detune of [-7, 7]) tone(context, 'sawtooth', hz(midi), at, at + seconds + 2, detune).connect(filter);
    filter.connect(amp).connect(master);
  }

  function pluck(midi, at, seconds, peak, type) {
    const { context, master, echo } = engine;
    const amp = envelope(context, at, peak, 0.012, 0, seconds);
    tone(context, type, hz(midi), at, at + seconds + 0.1).connect(amp);
    amp.connect(master);
    amp.connect(echo);
  }

  function playStep(at) {
    const position = step % (CHORD_STEPS * CHORDS.length);
    const chord = CHORDS[Math.floor(position / CHORD_STEPS)];
    const inBar = position % STEPS_PER_BAR;
    const bar = Math.floor(position / STEPS_PER_BAR);
    if (position % CHORD_STEPS === 0) {
      const seconds = CHORD_STEPS * STEP_SECONDS;
      for (const midi of chord) pad(midi, at, seconds);
      const { context, master } = engine;
      const amp = envelope(context, at, 0.2, 0.4, seconds - 1, 0.9);
      tone(context, 'sine', hz(chord[0] - 12), at, at + seconds + 0.4).connect(amp).connect(master);
    }
    if (ARPEGGIO.has(inBar)) pluck(chord[ARPEGGIO.get(inBar)] + 12, at, 0.5, 0.09, 'triangle');
    // A high answer every other bar keeps the loop from sounding mechanical.
    if (bar % 2 === 1 && BELL_STEPS.includes(inBar)) {
      pluck(chord[(bar + BELL_STEPS.indexOf(inBar)) % chord.length] + 24, at, 2, 0.05, 'sine');
    }
  }

  function schedule() {
    while (nextAt < engine.context.currentTime + SCHEDULE_AHEAD_S) {
      playStep(nextAt);
      step += 1;
      nextAt += STEP_SECONDS;
    }
  }

  function fade(to, seconds) {
    const { context, master } = engine;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setValueAtTime(master.gain.value, context.currentTime);
    master.gain.linearRampToValueAtTime(to, context.currentTime + seconds);
  }

  async function play() {
    clearTimeout(sleep);
    engine ||= build();
    let limit;
    await Promise.race([
      engine.context.resume(),
      new Promise((_, reject) => { limit = setTimeout(() => reject(new Error('sem saída de som')), START_LIMIT_MS); }),
    ]).finally(() => clearTimeout(limit));
    // Someone may have turned it off while the sound was still starting.
    if (!playing) return;
    step = 0;
    nextAt = engine.context.currentTime + 0.05;
    fade(MASTER_GAIN, FADE_IN_S);
    clearInterval(timer);
    timer = setInterval(schedule, SCHEDULE_EVERY_MS);
    schedule();
  }

  function pause() {
    clearInterval(timer);
    if (!engine) return;
    fade(0, FADE_OUT_S);
    sleep = setTimeout(() => void engine.context.suspend(), FADE_OUT_S * 1000 + 100);
  }

  /** Answers whether it is playing after the change. */
  async function toggle() {
    playing = !playing;
    if (!playing) {
      pause();
      return false;
    }
    try {
      await play();
    } catch (error) {
      playing = false;
      throw error;
    }
    return playing;
  }

  if (!('AudioContext' in window)) return;
  // Music that keeps playing in a hidden tab is a nuisance.
  document.addEventListener('visibilitychange', () => {
    if (!engine || !playing) return;
    if (document.hidden) void engine.context.suspend();
    else void engine.context.resume();
  });

  window.ambient = {
    toggle,
    /** Loudness right now, from 0 to 1. */
    level() {
      if (!engine || !playing) return 0;
      engine.analyser.getByteTimeDomainData(engine.samples);
      let sum = 0;
      for (const sample of engine.samples) sum += ((sample - 128) / 128) ** 2;
      return Math.min(1, Math.sqrt(sum / engine.samples.length) * 4);
    },
    /** A rising sweep for when the stack opens. Silent unless music is on. */
    whoosh() {
      if (!engine || !playing) return;
      const { context, master } = engine;
      const at = context.currentTime;
      const amp = envelope(context, at, 0.09, 0.25, 0, 0.5);
      const sweep = tone(context, 'sawtooth', 120, at, at + 0.8);
      sweep.frequency.exponentialRampToValueAtTime(900, at + 0.6);
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(300, at);
      filter.frequency.exponentialRampToValueAtTime(2400, at + 0.6);
      sweep.connect(filter).connect(amp).connect(master);
    },
  };
})();
