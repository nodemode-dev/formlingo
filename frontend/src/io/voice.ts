import { ApiError, keyHeaders } from './api';
import type { Translation } from './translate';

const RATE = 16000;
const MAX_SECONDS = 120;

export interface Heard { text: string; language: string; confidence: number; duration: number; model: string; ms: number }
export interface Turn { heard: Heard; translation: Translation | null; said?: string }

function wav(samples: Float32Array): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const text = (at: number, s: string): void => { for (let i = 0; i < s.length; i += 1) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVE'); text(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i += 1) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return new Blob([buf], { type: 'audio/wav' });
}

function downsample(chunks: Float32Array[], from: number): Float32Array {
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const joined = new Float32Array(total);
  let at = 0;
  for (const c of chunks) { joined.set(c, at); at += c.length; }
  if (from === RATE) return joined;
  const out = new Float32Array(Math.floor(total * RATE / from));
  const step = from / RATE;
  for (let i = 0; i < out.length; i += 1) {
    const x = i * step, j = Math.floor(x), f = x - j;
    out[i] = joined[j] * (1 - f) + (joined[j + 1] ?? joined[j]) * f;
  }
  return out;
}

export class Recorder {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private node: ScriptProcessorNode | null = null;
  private chunks: Float32Array[] = [];
  private timer = 0;
  private turn = 0;
  private opening: Promise<void> | null = null;
  level = 0;
  onLevel: ((level: number) => void) | null = null;
  onLimit: (() => void) | null = null;

  get recording(): boolean { return !!this.node; }

  start(): Promise<void> {
    if (this.node) return Promise.resolve();
    if (!this.opening) {
      const turn = this.turn;
      this.opening = this.open(turn).finally(() => { if (turn === this.turn) this.opening = null; });
    }
    return this.opening;
  }

  release(): boolean {
    const busy = !!this.node || !!this.opening;
    this.turn += 1;
    this.opening = null;
    this.chunks = [];
    if (this.node || this.stream) void this.stop();
    return busy;
  }

  private async open(turn: number): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('This window cannot use a microphone.');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch {
      if (turn !== this.turn) return;
      throw new Error('FormLingo may not use the microphone. Allow it for this window in your system or browser settings, then try again.');
    }
    if (turn !== this.turn) { stream.getTracks().forEach((t) => t.stop()); return; }
    this.stream = stream;
    this.ctx = new AudioContext();
    const source = this.ctx.createMediaStreamSource(this.stream);
    this.node = this.ctx.createScriptProcessor(4096, 1, 1);
    this.chunks = [];
    this.node.onaudioprocess = (e) => {
      const data = e.inputBuffer.getChannelData(0);
      this.chunks.push(new Float32Array(data));
      let peak = 0;
      for (let i = 0; i < data.length; i += 64) peak = Math.max(peak, Math.abs(data[i]));
      this.level = Math.min(1, peak * 1.6);
      this.onLevel?.(this.level);
    };
    source.connect(this.node);
    this.node.connect(this.ctx.destination);
    this.timer = window.setTimeout(() => { if (this.onLimit) this.onLimit(); else this.release(); }, MAX_SECONDS * 1000);
  }

  async stop(): Promise<Blob | null> {
    window.clearTimeout(this.timer);
    const rate = this.ctx?.sampleRate ?? RATE;
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    await this.ctx?.close().catch(() => undefined);
    this.node = null;
    this.ctx = null;
    this.stream = null;
    this.level = 0;
    this.onLevel?.(0);
    if (!this.chunks.length) return null;
    const blob = wav(downsample(this.chunks, rate));
    this.chunks = [];
    return blob;
  }
}

async function post<T>(path: string, blob: Blob): Promise<T> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'audio/wav', ...keyHeaders() }, body: blob });
  if (!res.ok) {
    let msg = res.statusText;
    const d = await res.json().catch(() => ({})) as { detail?: string };
    if (typeof d.detail === 'string') msg = d.detail;
    throw new ApiError(res.status, msg);
  }
  return await res.json() as T;
}

export const speech = {
  transcribe: (blob: Blob, language = ''): Promise<Heard> => post(`/api/speech/transcribe?language=${encodeURIComponent(language)}`, blob),
  turn: (blob: Blob, from: string, to: string): Promise<Turn> => post(`/api/speech/turn?to=${encodeURIComponent(to)}&from=${encodeURIComponent(from)}`, blob),
};

const PREFS_KEY = 'formlingo.voice';

export interface VoicePrefs { voices: Record<string, string>; rate: number }

export function voicePrefs(): VoicePrefs {
  try {
    const v = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') as Partial<VoicePrefs>;
    const rate = typeof v.rate === 'number' && v.rate >= 0.5 && v.rate <= 1.5 ? v.rate : 1;
    return { voices: v.voices ?? {}, rate };
  } catch {
    return { voices: {}, rate: 1 };
  }
}

export function setVoicePrefs(p: VoicePrefs): void {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { return; }
}

export function voicesFor(lang: string): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang);
}

export function canSpeak(lang: string): boolean {
  return voicesFor(lang).length > 0;
}

export function speak(text: string, lang: string, onEnd?: () => void): boolean {
  if (!('speechSynthesis' in window) || !text.trim()) return false;
  const voices = voicesFor(lang);
  if (!voices.length) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const prefs = voicePrefs();
  const chosen = voices.find((v) => v.voiceURI === prefs.voices[lang]) ?? voices.find((v) => v.localService) ?? voices[0];
  u.rate = prefs.rate;
  u.voice = chosen;
  u.lang = chosen.lang;
  if (onEnd) { u.onend = onEnd; u.onerror = onEnd; }
  speechSynthesis.speak(u);
  return true;
}

export function stopSpeaking(): void {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

export function onVoices(fn: () => void): void {
  if (!('speechSynthesis' in window)) return;
  fn();
  speechSynthesis.addEventListener('voiceschanged', fn);
}
