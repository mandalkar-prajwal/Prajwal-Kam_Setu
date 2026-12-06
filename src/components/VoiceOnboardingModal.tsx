import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Mic, MicOff, Sparkles, Volume2, X } from 'lucide-react';
import { extractVoiceProfile } from '../services/aiService';
import type { AppLanguage, VoiceProfileExtraction } from '../types/database';
import { PROFESSIONS } from '../utils/constants';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirmExtracted: (data: VoiceProfileExtraction) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SAMPLE_PROMPTS: Record<AppLanguage, string> = {
  en: 'My name is Ramesh. I am an electrician. I have 8 years of experience. I work in Pune.',
  hi: 'मेरा नाम रमेश है। मैं एक इलेक्ट्रीशियन हूँ। मुझे 8 साल का अनुभव है। मैं पुणे में काम करता हूँ।',
  mr: 'माझे नाव रमेश आहे. मी इलेक्ट्रिशियन आहे. मला 8 वर्षांचा अनुभव आहे. मी पुण्यात काम करतो.',
};

export const VoiceOnboardingModal: React.FC<Props> = ({ isOpen, onClose, onConfirmExtracted }) => {
  const { t } = useLanguage();
  const [spokenLang, setSpokenLang] = useState<AppLanguage>('en');
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micError, setMicError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [engineUsed, setEngineUsed] = useState<string | null>(null);
  const [draft, setDraft] = useState<VoiceProfileExtraction | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  if (!isOpen) return null;

  const startListening = () => {
    setMicError(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setMicError('Browser speech recognition is not supported here. Please type or paste your introduction below.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = spokenLang === 'hi' ? 'hi-IN' : spokenLang === 'mr' ? 'mr-IN' : 'en-IN';
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i][0].transcript + ' ';
        }
        setTranscript(combined.trim());
      };

      rec.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setMicError('Microphone permission was denied. Please allow microphone access in browser settings or type manually.');
        } else {
          setMicError(`Speech recognition notice (${event.error}). You can edit or type manually below.`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setMicError('Could not start microphone capture. Please use the manual text input below.');
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const handleExtract = async () => {
    if (!transcript.trim()) {
      setMicError('Please speak or type your details first.');
      return;
    }
    setExtracting(true);
    setMicError(null);
    try {
      const { engine, extracted } = await extractVoiceProfile(transcript, spokenLang);
      setEngineUsed(engine);
      setDraft(extracted);
    } finally {
      setExtracting(false);
    }
  };

  const handleConfirm = () => {
    if (!draft) return;
    onConfirmExtracted(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              AI Voice-to-Profile
            </span>
            <h2 className="mt-2 text-xl font-bold text-navy-900">{t('voice.title')}</h2>
            <p className="text-sm text-slate-600">{t('voice.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice onboarding"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Language Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Select Spoken Language
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { code: 'en' as const, label: 'English' },
                { code: 'hi' as const, label: 'हिंदी (Hindi)' },
                { code: 'mr' as const, label: 'मराठी (Marathi)' },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setSpokenLang(l.code)}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${
                    spokenLang === l.code
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {!speechSupported && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                Your current browser does not support Web Speech Recognition (best supported in Chrome/Edge). You can
                type or paste your spoken introduction manually below!
              </p>
            </div>
          )}

          {micError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{micError}</p>
            </div>
          )}

          {/* Voice Controls */}
          <div className="rounded-xl border border-slate-200 bg-warm-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {!isListening ? (
                  <button
                    type="button"
                    onClick={startListening}
                    className="btn-primary"
                    disabled={!speechSupported}
                  >
                    <Mic className="h-4 w-4" />
                    {t('voice.start')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopListening}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
                  >
                    <MicOff className="h-4 w-4 animate-pulse" />
                    {t('voice.stop')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTranscript(SAMPLE_PROMPTS[spokenLang])}
                  className="btn-outline text-xs"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Fill Sample Sentence
                </button>
              </div>
              {isListening && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                  <span className="h-2 w-2 animate-ping rounded-full bg-rose-600" />
                  Listening ({spokenLang.toUpperCase()})...
                </span>
              )}
            </div>

            <label className="mt-3 block text-xs font-semibold text-slate-600">
              Spoken Transcript (Editable Manual Fallback)
            </label>
            <textarea
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={SAMPLE_PROMPTS[spokenLang]}
              className="input-field mt-1.5"
            />

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={handleExtract}
                disabled={extracting || !transcript.trim()}
                className="btn-secondary"
              >
                <Sparkles className="h-4 w-4" />
                {extracting ? 'Extracting Fields...' : t('voice.extract')}
              </button>
            </div>
          </div>

          {/* Extracted Review & Mandatory Confirmation */}
          {draft && (
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-sm font-bold text-navy-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {t('voice.confirmHint')}
                </p>
                {engineUsed && (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
                    Engine: {engineUsed}
                  </span>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Full Name</label>
                  <input
                    type="text"
                    className="input-field mt-1"
                    value={draft.fullName}
                    onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Profession</label>
                  <select
                    className="input-field mt-1"
                    value={draft.profession}
                    onChange={(e) => setDraft({ ...draft, profession: e.target.value })}
                  >
                    {PROFESSIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Experience (Years)</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    className="input-field mt-1"
                    value={draft.experienceYears}
                    onChange={(e) => setDraft({ ...draft, experienceYears: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">City</label>
                  <input
                    type="text"
                    className="input-field mt-1"
                    value={draft.city}
                    onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Skills (comma separated)</label>
                  <input
                    type="text"
                    className="input-field mt-1"
                    value={draft.skills.join(', ')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        skills: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Short Professional Summary</label>
                  <textarea
                    rows={2}
                    className="input-field mt-1"
                    value={draft.bio}
                    onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDraft(null)} className="btn-outline">
                  Discard
                </button>
                <button type="button" onClick={handleConfirm} className="btn-primary">
                  Confirm & Populate Registration Form
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
