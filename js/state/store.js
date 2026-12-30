import { getRemoteState, putRemoteState } from "../api/syncClient.js";

const STORAGE_KEY = "raysa.central-comando.2027.v1";
const USER_ID_STORAGE_KEY = `${STORAGE_KEY}.userId`;
const UPDATED_AT_STORAGE_KEY = `${STORAGE_KEY}.updatedAt`;

export function createStateStore({ normalizeState, emptyState, onStatus, onError, onState }) {
  let syncTimer = null;
  let syncInFlight = false;
  let pendingSync = null;
  let syncRevision = 0;

  function getUserId() {
    let userId = localStorage.getItem(USER_ID_STORAGE_KEY);
    if (!userId) {
      userId = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(USER_ID_STORAGE_KEY, userId);
    }
    return userId;
  }

  function readLocalSnapshot() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = normalizeState(JSON.parse(raw));
    const updatedAt = localStorage.getItem(UPDATED_AT_STORAGE_KEY) || new Date(0).toISOString();
    if (!Number.isFinite(Date.parse(updatedAt))) throw new Error("A data de atualização local é inválida.");
    return { state, updatedAt };
  }

  function cacheSnapshot(snapshot) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot.state));
    localStorage.setItem(UPDATED_AT_STORAGE_KEY, snapshot.updatedAt);
  }

  function queueSync(snapshot) {
    pendingSync = {
      userId: getUserId(),
      state: snapshot.state,
      updatedAt: snapshot.updatedAt
    };
    syncRevision += 1;
    onStatus("pending", "Pendente · sincronizando…");
    clearTimeout(syncTimer);
    syncTimer = setTimeout(flushSync, 600);
  }

  async function flushSync() {
    if (syncInFlight) return;
    syncInFlight = true;
    try {
      while (pendingSync) {
        const payload = pendingSync;
        const revision = syncRevision;
        pendingSync = null;
        try {
          const saved = await putRemoteState(payload);
          if (revision !== syncRevision) continue;
          if (Date.parse(saved.updatedAt) > Date.parse(payload.updatedAt)) {
            const remoteSnapshot = { state: normalizeState(saved.state), updatedAt: saved.updatedAt };
            cacheSnapshot(remoteSnapshot);
            onState(remoteSnapshot.state);
          }
          onStatus("synced", "Sincronizado");
        } catch (error) {
          if (revision === syncRevision) onStatus("error", "Offline · alterações pendentes");
        }
      }
    } finally {
      syncInFlight = false;
      if (pendingSync) syncTimer = setTimeout(flushSync, 0);
    }
  }

  async function loadState() {
    onStatus("pending", "Conectando…");
    const localSnapshot = readLocalSnapshot();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      let remote;
      try {
        remote = await getRemoteState(getUserId(), { signal: controller.signal });
      } finally {
        clearTimeout(timeout);
      }

      if (remote.state !== null && remote.state !== undefined) {
        const remoteSnapshot = { state: normalizeState(remote.state), updatedAt: remote.updatedAt };
        if (localSnapshot && Date.parse(localSnapshot.updatedAt) > Date.parse(remoteSnapshot.updatedAt)) {
          queueSync(localSnapshot);
          return localSnapshot.state;
        }
        cacheSnapshot(remoteSnapshot);
        onStatus("synced", "Sincronizado");
        return remoteSnapshot.state;
      }

      if (localSnapshot) {
        queueSync(localSnapshot);
        return localSnapshot.state;
      }
      onStatus("synced", "Sincronizado");
      return emptyState();
    } catch (error) {
      onError(error);
      onStatus("error", "Offline · alterações pendentes");
      return localSnapshot ? localSnapshot.state : emptyState();
    }
  }

  function saveState(state) {
    try {
      const snapshot = { state: normalizeState(state), updatedAt: new Date().toISOString() };
      cacheSnapshot(snapshot);
      queueSync(snapshot);
      return true;
    } catch (error) {
      onError(error);
      onStatus("error", "Erro ao salvar");
      return false;
    }
  }

  function syncPending() {
    try {
      const snapshot = readLocalSnapshot();
      if (snapshot) queueSync(snapshot);
    } catch (error) {
      onError(error);
      onStatus("error", "Erro ao ler dados locais");
    }
  }

  return { loadState, saveState, syncPending };
}
