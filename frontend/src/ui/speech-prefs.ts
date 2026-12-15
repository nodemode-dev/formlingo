import { api } from '../io/api';
import { models } from '../io/models';
import { languageName, loadLanguages } from '../io/translate';
import { tutor } from '../io/tutor';
import { docStore } from './doc-store';
import { noticeError } from './notice';
import { onVoices, Recorder, setVoicePrefs, speak, speech, voicePrefs, voicesFor } from '../io/voice';
import { el, patchList, q, setStyleVar, setText, setValue } from './dom';
import { addPrefSection } from './prefs';

const SAMPLE: Record<string, string> = {
  en: 'Hello! This is how I sound.', es: '¡Hola! Así sueno yo.', fr: 'Bonjour ! Voilà ma voix.', de: 'Hallo! So klinge ich.',
  it: 'Ciao! Questa è la mia voce.', pt: 'Olá! Esta é a minha voz.', ja: 'こんにちは。これが私の声です。',
};

addPrefSection({
  name: 'Speech',
  icon: 'pfSpeech',
  fill(body, group) {
    const voices = group('Voices');
    const list = el('<div class="fl-pref-voices"></div>');
    const rate = el<HTMLLabelElement>('<label class="fx-prefs-row"><span class="fx-prefs-label">Speaking speed</span><span class="fx-prefs-ctl"><input type="range" min="0.5" max="1.5" step="0.05" aria-label="Speaking speed"><span class="fl-pref-rate"></span></span></label>');
    const rateInput = q<HTMLInputElement>(rate, 'input');
    q(voices, '.fx-prefs-rows').append(list, rate, el('<p class="fx-note fx-prefs-note">FormLingo speaks with your computer\'s own voices. A language with no voice here can be added in your system\'s speech or accessibility settings. Kokoro voices need a phonemizer FormLingo cannot ship yet, so they are not used.</p>'));
    const hearing = group('Hearing');
    const modelRow = el<HTMLLabelElement>('<label class="fx-prefs-row"><span class="fx-prefs-label">Speech model</span><span class="fx-prefs-ctl"><select class="fx-select" data-automation-id="preferences.speech"></select></span></label>');
    const modelSel = q<HTMLSelectElement>(modelRow, 'select');
    q(hearing, '.fx-prefs-rows').append(modelRow, el('<p class="fx-note fx-prefs-note">Whisper small hears accents and quiet speech better; Whisper base answers about three times as fast. Download either from Models.</p>'));
    modelSel.addEventListener('change', () => { void api.run('settings.set', { key: 'speech', value: modelSel.value }).catch(noticeError); });
    const paintModels = (): void => {
      const speechModels = models.rows.filter((m) => m.kind === 'speech');
      patchList(modelSel, [{ id: 'auto', title: 'Smallest installed', installed: true }, ...speechModels], {
        key: (m) => m.id,
        create: (m) => new Option('', m.id) as unknown as HTMLElement,
        update: (n, m) => { setText(n, m.installed ? m.title : `${m.title} (not installed)`); (n as HTMLOptionElement).disabled = !m.installed; },
      });
      const v = docStore.doc.data.settings.speech;
      setValue(modelSel, typeof v === 'string' ? v : 'auto');
    };
    models.onList(paintModels);
    docStore.onChange(({ changed }) => { if (changed.has('settings')) paintModels(); });
    body.append(hearing);
    const tutorGroup = group('Talk tutor');
    const tutorRow = el<HTMLLabelElement>('<label class="fx-prefs-row"><span class="fx-prefs-label">Run the tutor</span><span class="fx-prefs-ctl"><select class="fx-select" data-automation-id="preferences.tutor"><option value="auto">Automatically</option><option value="local">On this computer (Gemma 4 E2B)</option><option value="ollama">In Ollama</option><option value="provider">With the provider chosen in Providers</option></select></span></label>');
    const tutorSel = q<HTMLSelectElement>(tutorRow, 'select');
    const tutorNote = el('<p class="fx-note fx-prefs-note"></p>');
    q(tutorGroup, '.fx-prefs-rows').append(tutorRow, tutorNote);
    tutorSel.addEventListener('change', () => { void api.run('settings.set', { key: 'tutor', value: tutorSel.value }).catch(noticeError); });
    const paintTutor = (): void => {
      void tutor.scenes().then((r) => {
        setValue(tutorSel, r.choice.startsWith('ollama') ? 'ollama' : r.choice.startsWith('provider') ? 'provider' : r.choice);
        const l = r.tutor.local, o = r.tutor.ollama, p = r.tutor.provider;
        setText(tutorNote, `This computer: ${l.ready ? 'ready' : l.note} Ollama: ${o.ready ? `ready, ${o.models.join(', ')}` : o.note} ${p.name}: ${p.ready ? `ready, ${p.model}` : p.note}`);
      }, () => undefined);
    };
    body.append(tutorGroup);
    const mic = group('Microphone');
    const test = el(`<div class="fx-prefs-row"><span class="fx-prefs-label">Test</span><span class="fx-prefs-ctl"><span class="fl-pref-meter"><span></span></span><button class="cv-btn fl-pref-test" type="button">Record 3 seconds</button></span></div>`);
    const heard = el('<p class="fx-note fx-prefs-note fl-pref-heard">Press Record and say a sentence; FormLingo writes down what it heard.</p>');
    q(mic, '.fx-prefs-rows').append(test, heard);
    body.append(voices, mic);

    let codes: string[] = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja'];
    const paint = (): void => {
      const prefs = voicePrefs();
      patchList(list, codes, {
        key: (c) => c,
        create: (c) => {
          const row = el(`<div class="fx-prefs-row"><span class="fx-prefs-label"></span><span class="fx-prefs-ctl"><select class="fx-select"></select><button class="cv-btn cv-btn-ghost" type="button">Try</button></span></div>`);
          const sel = q<HTMLSelectElement>(row, 'select');
          sel.addEventListener('change', () => { const p = voicePrefs(); setVoicePrefs({ ...p, voices: { ...p.voices, [c]: sel.value } }); });
          q(row, 'button').addEventListener('click', () => { speak(SAMPLE[c] ?? 'Hello.', c); });
          return row;
        },
        update: (n, c) => {
          setText(q(n, '.fx-prefs-label'), languageName(c));
          const sel = q<HTMLSelectElement>(n, 'select');
          const vs = voicesFor(c);
          if (sel.options.length !== Math.max(1, vs.length)) {
            sel.replaceChildren(...(vs.length ? vs.map((v) => new Option(`${v.name}${v.localService ? '' : ' (online)'}`, v.voiceURI)) : [new Option('No voice installed', '')]));
          }
          sel.disabled = !vs.length;
          q<HTMLButtonElement>(n, 'button').disabled = !vs.length;
          setValue(sel, prefs.voices[c] ?? vs.find((v) => v.localService)?.voiceURI ?? vs[0]?.voiceURI ?? '');
        },
      });
      rateInput.value = String(prefs.rate);
      setText(q(rate, '.fl-pref-rate'), `${prefs.rate.toFixed(2)}x`);
    };
    rateInput.addEventListener('input', () => {
      const p = voicePrefs();
      setVoicePrefs({ ...p, rate: Number(rateInput.value) });
      setText(q(rate, '.fl-pref-rate'), `${Number(rateInput.value).toFixed(2)}x`);
    });
    const meter = q(test, '.fl-pref-meter');
    const button = q<HTMLButtonElement>(test, '.fl-pref-test');
    const recorder = new Recorder();
    recorder.onLevel = (lv) => setStyleVar(meter, '--fl-level', lv.toFixed(2));
    button.addEventListener('click', () => {
      if (recorder.recording) return;
      button.disabled = true;
      setText(heard, 'Recording...');
      void recorder.start().then(() => new Promise((r) => window.setTimeout(r, 3000))).then(() => recorder.stop()).then(async (blob) => {
        if (!blob) { setText(heard, 'Nothing was recorded.'); return; }
        setText(heard, 'Listening...');
        const h = await speech.transcribe(blob);
        setText(heard, h.text ? `Heard (${languageName(h.language)}): ${h.text}` : 'Nothing was heard. Check that the right microphone is chosen in your system settings.');
      }).catch((err) => setText(heard, err instanceof Error ? err.message : String(err))).finally(() => { button.disabled = false; });
    });
    onVoices(paint);
    void loadLanguages().then((l) => { codes = Array.from(new Set([...codes, ...l.map((x) => x.code).filter((c) => voicesFor(c).length)])); paint(); }, () => undefined);
    return () => { paint(); paintTutor(); };
  },
});
