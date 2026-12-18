import api from '../api/client';

const BCP47_LOCALE_MAP = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  or: 'or-IN',
  ur: 'ur-IN',
  as: 'as-IN',
};

const splitIntoSpeechChunks = (text, maxLength = 120) => {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const sentences = normalized.split(/(?<=[.!?।॥\n])\s+/);
  const chunks = [];
  let current = '';

  const pushWrapped = (piece) => {
    const words = piece.split(' ');
    let buf = '';
    words.forEach((word) => {
      if (word.length > maxLength) {
        if (buf) {
          chunks.push(buf);
          buf = '';
        }
        for (let i = 0; i < word.length; i += maxLength) {
          chunks.push(word.slice(i, i + maxLength));
        }
        return;
      }
      const next = buf ? `${buf} ${word}` : word;
      if (next.length > maxLength && buf) {
        chunks.push(buf);
        buf = word;
      } else {
        buf = next;
      }
    });
    if (buf) chunks.push(buf);
  };

  sentences.forEach((sentence) => {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length <= maxLength) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      if (sentence.length > maxLength) {
        pushWrapped(sentence);
        current = '';
      } else {
        current = sentence;
      }
    }
  });

  if (current) chunks.push(current);
  return chunks;
};

const findLocalSystemVoice = (langCode) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const targetLocale = (BCP47_LOCALE_MAP[langCode] || langCode).toLowerCase();
  const shortCode = langCode.toLowerCase();

  // Only trust true local OS voices here; remote browser voices often stall or stay silent
  const localVoices = voices.filter((v) => v.localService === true);
  return (
    localVoices.find((v) => v.lang?.toLowerCase() === targetLocale) ||
    localVoices.find((v) => v.lang?.toLowerCase().startsWith(`${shortCode}-`)) ||
    localVoices.find((v) => v.lang?.toLowerCase() === shortCode) ||
    null
  );
};

export const createVoiceReaderController = () => {
  let activeAudio = null;
  let activeObjectUrl = null;
  let stopped = true;
  let paused = false;
  let mode = null; // 'speech' | 'audio'
  let currentRate = 1;
  let onStateChangeCb = () => {};
  let onErrorCb = () => {};

  const notify = (state) => onStateChangeCb(state);

  const revokeUrl = () => {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
  };

  const stop = () => {
    stopped = true;
    paused = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (activeAudio) {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.removeAttribute('src');
      activeAudio.load();
      activeAudio = null;
    }
    revokeUrl();
    mode = null;
    notify('idle');
  };

  const pause = () => {
    if (stopped || paused) return;
    paused = true;
    if (mode === 'speech' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    } else if (mode === 'audio' && activeAudio) {
      activeAudio.pause();
    }
    notify('paused');
  };

  const resume = () => {
    if (stopped || !paused) return;
    paused = false;
    if (mode === 'speech' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    } else if (mode === 'audio' && activeAudio) {
      activeAudio.play().catch(() => {});
    }
    notify('playing');
  };

  const setRate = (rate) => {
    currentRate = rate;
    if (mode === 'audio' && activeAudio) {
      activeAudio.playbackRate = rate;
    }
  };

  const fetchAudioBlobUrl = async (chunk, langCode) => {
    const response = await api.get('/books/tts', {
      params: { lang: langCode, text: chunk },
      responseType: 'blob',
      timeout: 15000,
    });
    return URL.createObjectURL(response.data);
  };

  const playAudioChunks = async (chunks, langCode, sharedAudio) => {
    mode = 'audio';
    activeAudio = sharedAudio || new Audio();
    let nextPromise = fetchAudioBlobUrl(chunks[0], langCode);

    for (let i = 0; i < chunks.length; i += 1) {
      if (stopped) return;

      const blobUrl = await nextPromise;
      if (stopped) {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        return;
      }

      if (i + 1 < chunks.length) {
        nextPromise = fetchAudioBlobUrl(chunks[i + 1], langCode).catch(() => null);
      } else {
        nextPromise = null;
      }

      if (!blobUrl) continue;

      revokeUrl();
      activeObjectUrl = blobUrl;

      await new Promise((resolve, reject) => {
        if (stopped) return resolve();
        activeAudio.src = blobUrl;
        activeAudio.playbackRate = currentRate;

        activeAudio.onended = () => resolve();
        activeAudio.onerror = () => reject(new Error('Audio playback failed'));

        activeAudio
          .play()
          .then(() => {
            if (!stopped && !paused) notify('playing');
          })
          .catch(reject);
      });
    }

    if (!stopped) {
      stop();
    }
  };

  const playSpeechChunks = (chunks, langCode, voice, onSpeechFailure) => {
    mode = 'speech';
    const synth = window.speechSynthesis;
    synth.cancel();
    let index = 0;

    const speakNext = () => {
      if (stopped || index >= chunks.length) {
        if (!stopped) stop();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang = voice?.lang || BCP47_LOCALE_MAP[langCode] || langCode;
      if (voice) utterance.voice = voice;
      utterance.rate = currentRate;

      utterance.onend = () => {
        index += 1;
        speakNext();
      };
      utterance.onerror = () => {
        if (!stopped && onSpeechFailure) {
          onSpeechFailure();
        } else if (!stopped) {
          stop();
          onErrorCb('Voice playback failed.');
        }
      };

      synth.speak(utterance);
    };

    notify('playing');
    speakNext();
  };

  const speak = async ({ text, lang = 'en', rate = 1, onStateChange, onError } = {}) => {
    stop();
    onStateChangeCb = onStateChange || (() => {});
    onErrorCb = onError || (() => {});
    currentRate = rate;

    const chunks = splitIntoSpeechChunks(text, 120);
    if (chunks.length === 0) {
      onErrorCb('No readable text on this page.');
      return;
    }

    stopped = false;
    paused = false;
    notify('loading');

    // Create and unlock audio element synchronously inside the user click gesture
    const sharedAudio = typeof Audio !== 'undefined' ? new Audio() : null;
    if (sharedAudio) {
      sharedAudio.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      sharedAudio.play().catch(() => {});
    }

    const startAudioFallback = async () => {
      try {
        await playAudioChunks(chunks, lang, sharedAudio);
      } catch {
        if (!stopped) {
          stop();
          onErrorCb('Voice reader is unavailable for this language right now.');
        }
      }
    };

    const localVoice = findLocalSystemVoice(lang);
    if (localVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      playSpeechChunks(chunks, lang, localVoice, startAudioFallback);
      return;
    }

    await startAudioFallback();
  };

  return {
    speak,
    pause,
    resume,
    stop,
    setRate,
  };
};
