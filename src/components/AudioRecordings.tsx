import { useCallback, useEffect, useState } from 'react';
import { Mic, Trash2 } from 'lucide-react';
import {
  deleteVoiceRecording,
  loadVoiceRecordings,
  VOICE_RECORDING_SAVED_EVENT,
  type VoiceRecording,
} from '../utils/voiceRecordings';

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function AudioRecordings() {
  const [recordings, setRecordings] = useState<VoiceRecording[]>([]);
  const [audioUrls, setAudioUrls] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState<string | null>(null);

  const refreshRecordings = useCallback(async () => {
    try {
      setRecordings(await loadVoiceRecordings());
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível carregar as gravações locais.'
      );
    }
  }, []);

  useEffect(() => {
    void refreshRecordings();
    window.addEventListener(VOICE_RECORDING_SAVED_EVENT, refreshRecordings);
    return () => {
      window.removeEventListener(VOICE_RECORDING_SAVED_EVENT, refreshRecordings);
    };
  }, [refreshRecordings]);

  useEffect(() => {
    const urls = new Map(
      recordings.map((recording) => [recording.id, URL.createObjectURL(recording.audio)])
    );
    setAudioUrls(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [recordings]);

  const handleDelete = async (id: string) => {
    try {
      await deleteVoiceRecording(id);
      await refreshRecordings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível apagar a gravação.');
    }
  };

  return (
    <section aria-labelledby="audio-recordings-heading" className="space-y-3">
      <div>
        <h3 id="audio-recordings-heading" className="text-sm font-bold text-slate-900">
          Áudios e transcrições salvos neste navegador
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          As gravações ficam neste dispositivo. A transcrição depende do reconhecimento de voz do navegador.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
          {error}
        </div>
      )}

      {recordings.length === 0 ? (
        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-slate-700">
          <Mic className="w-5 h-5 text-emerald-700 shrink-0" />
          <p className="text-sm">As gravações feitas no assistente de voz aparecerão aqui.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {recordings.map((recording) => (
            <article
              key={recording.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    {recording.step} · {formatDuration(recording.durationMs)}
                  </p>
                  <time className="text-[11px] text-slate-500">
                    {new Date(recording.createdAtMs).toLocaleString('pt-BR')}
                  </time>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(recording.id)}
                  aria-label="Apagar gravação"
                  className="min-h-9 min-w-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-red-700 hover:border-red-200 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <audio
                controls
                preload="metadata"
                src={audioUrls.get(recording.id)}
                className="w-full"
              >
                Seu navegador não consegue reproduzir este áudio.
              </audio>

              <p className="text-sm text-slate-700 whitespace-pre-wrap">
                {recording.transcript || 'Nenhuma transcrição foi reconhecida nesta gravação.'}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
