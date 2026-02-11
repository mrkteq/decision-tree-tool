import { useEffect, useState } from "react";
import { useProjectStore } from "./store/useProjectStore";
import { loadFromDb } from "./store/persistence";
import { useAutoSave } from "./hooks/useAutoSave";
import { ToastProvider } from "./components/shared/ToastContext";
import AppShell from "./components/Layout/AppShell";

function App() {
  const [loading, setLoading] = useState(true);
  const hydrated = useProjectStore((s) => s.hydrated);

  useAutoSave();

  useEffect(() => {
    loadFromDb().then((data) => {
      if (data) {
        useProjectStore.getState().loadProject({
          version: 1,
          project: data.project,
          trees: data.trees,
          nodes: data.nodes,
          edges: data.edges,
          chainLinks: data.chainLinks,
          noiseBin: data.noiseBin,
        });
      } else {
        useProjectStore.setState({ hydrated: true });
      }
      setLoading(false);
    });
  }, []);

  if (loading || !hydrated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

export default App;
