'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Clock3, LoaderCircle, Mic, Sparkles, Square } from 'lucide-react';

type Recognition = {
  lang: string;
  continuous: boolean;
  processLocally?: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { resultIndex: number; results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type LocalOptions = { langs: string[]; processLocally: true };
type RecognitionConstructor = {
  new (): Recognition;
  available?: (options: LocalOptions) => Promise<string>;
  install?: (options: LocalOptions) => Promise<boolean>;
};
const MAX_ANSWER_LENGTH = 10000;
const speechErrors: Record<string, string> = {
  'not-allowed': 'Microphone access was denied. Allow it in your browser or type your answer.',
  'service-not-allowed': 'Speech recognition is disabled in this browser. You can type your answer.',
  'audio-capture': 'No microphone is available. Check your microphone or type your answer.',
  'no-speech': 'No speech was detected. You can try again.',
  network: 'Your browser’s speech service could not connect. You can also use your device’s voice typing in the answer box.',
};

export function PracticeAnswer({ answer, updateAnswer, sample, busy, isLast, onNext }: {
  answer: string;
  updateAnswer: (update: (answer: string) => string) => void;
  sample: () => string;
  busy: string;
  isLast: boolean;
  onNext: () => void;
}) {
  const [sampleUsed, setSampleUsed] = useState(false);
  const [dictation, setDictation] = useState<'idle' | 'preparing' | 'starting' | 'listening' | 'stopping'>('idle');
  const [error, setError] = useState('');
  const [offerLocal, setOfferLocal] = useState(false);
  const activeRecognition = useRef<Recognition | null>(null);
  const dictating = dictation !== 'idle';

  useEffect(() => () => {
    const recognition = activeRecognition.current;
    activeRecognition.current = null;
    recognition?.abort();
  }, []);

  async function startDictation(local = false) {
    if (activeRecognition.current) return;
    setError('');
    setOfferLocal(false);
    const browser = window as Window & {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech recognition is unavailable in this browser. You can use your device’s voice typing in the answer box.');
      return;
    }

    let recognition: Recognition | undefined;
    try {
      recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = true;
      recognition.onstart = () => {
        if (activeRecognition.current === recognition) {
          setDictation(current => current === 'starting' ? 'listening' : current);
        }
      };
      recognition.onresult = ({ resultIndex, results }) => {
        if (activeRecognition.current !== recognition) return;
        const phrases = [];
        for (let index = resultIndex; index < results.length; index++) {
          const result = results[index];
          if (result.isFinal) phrases.push(result[0].transcript.trim());
        }
        const transcript = phrases.filter(Boolean).join(' ');
        if (transcript) {
          updateAnswer(current => `${current}${current && !/\s$/.test(current) ? ' ' : ''}${transcript}`.slice(0, MAX_ANSWER_LENGTH));
        }
      };
      recognition.onerror = ({ error }) => {
        if (activeRecognition.current !== recognition) return;
        if (!local && (error === 'network' || error === 'service-not-allowed') && SpeechRecognition.available && SpeechRecognition.install) {
          setOfferLocal(true);
        }
        if (error !== 'aborted') setError(speechErrors[error] ?? 'Speech recognition stopped. You can try again or type your answer.');
      };
      recognition.onend = () => {
        if (activeRecognition.current !== recognition) return;
        activeRecognition.current = null;
        setDictation('idle');
      };
      activeRecognition.current = recognition;
      if (local) {
        setDictation('preparing');
        const options: LocalOptions = { langs: [recognition.lang], processLocally: true };
        const availability = await SpeechRecognition.available?.(options);
        if (activeRecognition.current !== recognition) return;
        if (availability !== 'available') {
          if (availability !== 'downloadable' && availability !== 'downloading') throw new Error('English language pack unavailable');
          const installed = await SpeechRecognition.install?.(options);
          if (activeRecognition.current !== recognition) return;
          if (!installed) throw new Error('English language pack installation failed');
        }
        recognition.processLocally = true;
      }
      setDictation('starting');
      recognition.start();
    } catch {
      if (recognition && activeRecognition.current !== recognition) return;
      activeRecognition.current = null;
      setDictation('idle');
      setError(local
        ? 'On-device dictation is unavailable. You can use your device’s voice typing in the answer box.'
        : 'Could not start speech recognition. Check your microphone or type your answer.');
    }
  }

  function stopDictation() {
    setDictation('stopping');
    activeRecognition.current?.stop();
  }

  const status = {
    idle: '',
    preparing: 'Preparing on-device English dictation…',
    starting: 'Starting microphone…',
    listening: 'Listening…',
    stopping: 'Finishing transcription…',
  }[dictation];

  return <>
    <div className="answer-heading">
      <label htmlFor="answer">Your answer</label>
      <button type="button" className="text-button purple-text" disabled={!!busy || dictating} onClick={() => {
        updateAnswer(sample);
        setSampleUsed(true);
      }}><Sparkles size={14} /> Use a fictional sample answer</button>
    </div>
    {sampleUsed && <div className="sample-label">Fictional example inserted for demonstration. Edit it to reflect your own experience.</div>}
    <textarea id="answer" className="answer-box" rows={9} maxLength={MAX_ANSWER_LENGTH}
      placeholder="Take a moment to think. When you’re ready, tell your story…"
      value={answer} onChange={event => {
        const text = event.target.value;
        updateAnswer(() => text);
      }} disabled={!!busy} />
    <div className="answer-meta">
      <span>Your answer stays here if a request fails.</span>
      <span>{answer.trim().split(/\s+/).filter(Boolean).length} words</span>
    </div>
    <div className="dictation-controls">
      <button type="button" className="button secondary" aria-controls="answer"
        disabled={!!busy || dictation === 'preparing' || dictation === 'stopping' || (!dictating && answer.length >= MAX_ANSWER_LENGTH)}
        onClick={dictating ? stopDictation : () => { void startDictation(); }}>
        {dictating ? <Square size={14} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
        {dictating ? 'Stop dictation' : 'Dictate answer'}
      </button>
      <p className="dictation-status" role="status">{status}</p>
      <p className="dictation-help">Your browser may send audio to its speech recognition service.</p>
      {error && <p className="import-error" role="alert">{error}</p>}
      {offerLocal && <button type="button" className="button secondary"
        disabled={!!busy || dictating || answer.length >= MAX_ANSWER_LENGTH}
        onClick={() => { void startDictation(true); }}>
        Try on-device dictation
      </button>}
    </div>
    <div className="practice-actions">
      <span><Clock3 size={15} /> Take your time</span>
      <button className="button" type="button" onClick={onNext} disabled={!!busy || dictating || !answer.trim()}>
        {busy && <LoaderCircle size={17} className="spin" />}
        {busy || (isLast ? 'Finish & see feedback' : 'Next question')}
        {!busy && <ArrowRight size={17} />}
      </button>
    </div>
  </>;
}
