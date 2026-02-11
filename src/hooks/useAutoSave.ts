import { useEffect, useRef } from "react";
import { useProjectStore } from "../store/useProjectStore";
import { saveToDb } from "../store/persistence";

export function useAutoSave() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const unsubscribe = useProjectStore.subscribe((state) => {
      if (!state.hydrated) return;

      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        saveToDb({
          project: state.project,
          trees: state.trees,
          nodes: state.nodes,
          edges: state.edges,
          chainLinks: state.chainLinks,
          noiseBin: state.noiseBin,
        });
      }, 500);
    });

    return () => {
      unsubscribe();
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);
}
