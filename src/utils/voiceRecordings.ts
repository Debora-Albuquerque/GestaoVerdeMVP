export interface VoiceRecording {
  id: string;
  audio: Blob;
  transcript: string;
  step: string;
  createdAtMs: number;
  durationMs: number;
}

const DATABASE_NAME = 'gestao-verde-local';
const DATABASE_VERSION = 1;
const STORE_NAME = 'voice-recordings';
export const VOICE_RECORDING_SAVED_EVENT = 'gestao-verde-voice-recording-saved';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Não foi possível abrir o armazenamento local de áudios.'));
  });
}

export async function saveVoiceRecording(
  recording: Omit<VoiceRecording, 'id'>
): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).add({
      ...recording,
      id: crypto.randomUUID(),
    } satisfies VoiceRecording);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new Error('Não foi possível salvar o áudio neste navegador.'));
    transaction.onabort = () => reject(new Error('O salvamento do áudio foi cancelado.'));
  }).finally(() => database.close());
  window.dispatchEvent(new Event(VOICE_RECORDING_SAVED_EVENT));
}

export async function loadVoiceRecordings(): Promise<VoiceRecording[]> {
  const database = await openDatabase();
  return new Promise<VoiceRecording[]>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => {
      const recordings = request.result as VoiceRecording[];
      resolve(recordings.sort((a, b) => b.createdAtMs - a.createdAtMs));
    };
    request.onerror = () => reject(new Error('Não foi possível carregar os áudios salvos.'));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => database.close();
  });
}

export async function deleteVoiceRecording(id: string): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new Error('Não foi possível apagar o áudio salvo.'));
    transaction.onabort = () => reject(new Error('A exclusão do áudio foi cancelada.'));
  }).finally(() => database.close());
}
