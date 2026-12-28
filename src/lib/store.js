import { useCallback, useEffect, useRef, useState } from "react";
import { useClaude } from "./claude.js";

export const readLocal = key => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
export const writeLocal = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // brak pamięci przeglądarki: aplikacja działa dalej, tylko bez zapisu
  }
};

const STATS_KEY = "engmaster_pro_18_stats_v2"; // ten sam klucz co w pierwszej wersji
const CUSTOM_KEY = "engmaster_custom_readings_v1";

const withDefaults = s => ({
  completedSets: 0, bestByStructure: {}, masteredVerbIds: [], masteredAdjectives: [], readings: {}, updated: 0, ...(s || {})
});

// Postęp: od razu do przeglądarki, a w artefakcie Claude także na konto (prywatnie dla każdej osoby).
export function useStats() {
  const { db, uid } = useClaude();
  const [stats, setStats] = useState(() => withDefaults(readLocal(STATS_KEY)));
  const [cloud, setCloud] = useState(false);
  const latest = useRef(stats);
  const synced = useRef(false); // nic nie wysyłamy, dopóki nie wiemy, co już leży na koncie
  const timer = useRef(null);
  latest.current = stats;

  const push = useCallback(() => {
    if (!db || !uid || !synced.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      db.collection("data/users/" + uid).doc("progress").set(latest.current).then(() => setCloud(true), () => setCloud(false));
    }, 1000);
  }, [db, uid]);

  useEffect(() => {
    if (!db || !uid) return;
    return db.collection("data/users/" + uid).doc("progress").onSnapshot(
      snap => {
        if (!snap.exists && snap.metadata?.fromCache) return;
        const remote = snap.exists ? withDefaults(snap.data()) : null;
        synced.current = true;
        setCloud(true);
        if (remote && remote.updated > latest.current.updated) {
          setStats(remote);
          writeLocal(STATS_KEY, remote);
        } else if (latest.current.updated > (remote?.updated ?? 0) && !snap.metadata?.fromCache) push();
      },
      () => setCloud(false)
    );
  }, [db, uid, push]);

  const updateStats = useCallback(fn => {
    const next = { ...fn(latest.current), updated: Date.now() };
    latest.current = next;
    setStats(next);
    writeLocal(STATS_KEY, next);
    push();
  }, [push]);

  return { stats, updateStats, cloud };
}

// Czytanki od Claude: każda to osobny dokument na koncie, z kopią w przeglądarce.
export function useCustomReadings() {
  const { db, uid } = useClaude();
  const [list, setList] = useState(() => readLocal(CUSTOM_KEY) ?? []);
  const latest = useRef(list);
  latest.current = list;
  const col = db && uid ? db.collection("data/users/" + uid + "/lists/readings") : null;

  const save = next => {
    latest.current = next;
    setList(next);
    writeLocal(CUSTOM_KEY, next);
  };

  useEffect(() => {
    if (!col) return;
    let first = true;
    return col.onSnapshot(snap => {
      if (snap.metadata?.fromCache) return;
      const remote = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      if (first) {
        first = false;
        const ids = new Set(remote.map(r => r.id));
        for (const r of latest.current.filter(x => !x.saved && !ids.has(x.id))) {
          remote.push(r);
          col.doc(r.id).set({ ...r, saved: true }).catch(() => {});
        }
      }
      save(remote.sort((a, b) => b.created - a.created));
    }, () => {});
  }, [db, uid]);

  return {
    custom: list,
    addReading: r => {
      save([r, ...latest.current]);
      col?.doc(r.id).set({ ...r, saved: true }).catch(() => {});
    },
    removeReading: id => {
      save(latest.current.filter(r => r.id !== id));
      col?.doc(id).delete().catch(() => {});
    }
  };
}
