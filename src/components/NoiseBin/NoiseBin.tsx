import { useState, useCallback } from "react";
import { useProjectStore } from "../../store/useProjectStore";
import { getTreeNoiseBin } from "../../store/selectors";
import { NODE_COLORS } from "../../constants";
import { useToast } from "../shared/ToastContext";
import type { NodeCategory, NoiseBinItem } from "../../types";

const TYPE_LABELS: Record<NodeCategory, string> = {
  action: "Action",
  belief: "Belief",
  constraint: "Constraint",
};

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (diff > 24 * 60 * 60 * 1000) {
    return new Date(timestamp).toLocaleDateString();
  }
  if (hours > 0) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  return "just now";
}

export default function NoiseBin() {
  const { showToast } = useToast();
  const store = useProjectStore;
  const activeTreeId = useProjectStore((s) => s.project?.activeTreeId);
  const items = useProjectStore((s) =>
    activeTreeId ? getTreeNoiseBin(s, activeTreeId) : []
  );

  const [expanded, setExpanded] = useState(false);

  if (!activeTreeId) return null;

  return (
    <div
      style={{
        borderTop: "1px solid #E5E7EB",
        background: "#FAFAFA",
        flexShrink: 0,
      }}
    >
      {/* Header bar */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "6px 12px",
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#6B7280",
            }}
          >
            Noise Bin
          </span>
          {items.length > 0 && (
            <span
              style={{
                fontSize: 10,
                background: "#E5E7EB",
                color: "#6B7280",
                padding: "1px 6px",
                borderRadius: 8,
                fontWeight: 500,
              }}
            >
              {items.length}
            </span>
          )}
        </div>
        <span
          style={{
            fontSize: 10,
            color: "#9CA3AF",
            transform: expanded ? "rotate(180deg)" : undefined,
            transition: "transform 0.15s",
          }}
        >
          &#9650;
        </span>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div
          style={{
            height: 200,
            overflowY: "auto",
            padding: "0 12px 8px",
          }}
        >
          {items.length === 0 ? (
            <p
              style={{
                fontSize: 12,
                color: "#9CA3AF",
                textAlign: "center",
                padding: "24px 0",
                margin: 0,
              }}
            >
              No discarded items.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {items.map((item) => (
                <NoiseBinItemRow
                  key={item.id}
                  item={item}
                  treeId={activeTreeId}
                  store={store}
                  showToast={showToast}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Item Row ----------

function NoiseBinItemRow({
  item,
  treeId,
  store,
  showToast,
}: {
  item: NoiseBinItem;
  treeId: string;
  store: typeof useProjectStore;
  showToast: (message: string, type: "success" | "error" | "warning" | "neutral") => void;
}) {
  const colors = NODE_COLORS[item.originalType];
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleRestore = useCallback(() => {
    store.getState().restoreFromNoiseBin(item.id, treeId);
    showToast("Restored. No connections were preserved.", "neutral");
  }, [item.id, treeId, store, showToast]);

  const handleDelete = useCallback(() => {
    store.getState().deleteFromNoiseBin(item.id);
    setConfirmingDelete(false);
  }, [item.id, store]);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
        padding: 8,
        background: "white",
        border: "1px solid #E5E7EB",
        borderRadius: 4,
        fontSize: 12,
      }}
    >
      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
          <span
            style={{
              background: colors.bg,
              color: colors.text,
              border: `1px solid ${colors.border}`,
              padding: "0 6px",
              borderRadius: 3,
              fontSize: 10,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {TYPE_LABELS[item.originalType]}
          </span>
          <span style={{ color: "#9CA3AF", fontSize: 10, flexShrink: 0 }}>
            {formatRelativeTime(item.discardedAt)}
          </span>
        </div>
        <div
          style={{
            color: "#374151",
            lineHeight: 1.4,
            wordBreak: "break-word",
          }}
        >
          {item.text || (
            <span style={{ color: "#9CA3AF", fontStyle: "italic" }}>Empty</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", flexDirection: "column", gap: 4, flexShrink: 0 }}>
        <button
          onClick={handleRestore}
          style={{
            fontSize: 11,
            padding: "2px 8px",
            background: "#3B82F6",
            color: "white",
            border: "none",
            borderRadius: 3,
            cursor: "pointer",
          }}
        >
          Restore
        </button>
        {confirmingDelete ? (
          <div style={{ display: "flex", gap: 2 }}>
            <button
              onClick={handleDelete}
              style={{
                fontSize: 10,
                padding: "2px 6px",
                background: "#EF4444",
                color: "white",
                border: "none",
                borderRadius: 3,
                cursor: "pointer",
              }}
            >
              Yes
            </button>
            <button
              onClick={() => setConfirmingDelete(false)}
              style={{
                fontSize: 10,
                padding: "2px 6px",
                background: "white",
                border: "1px solid #D1D5DB",
                borderRadius: 3,
                cursor: "pointer",
              }}
            >
              No
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmingDelete(true)}
            style={{
              fontSize: 11,
              padding: "2px 8px",
              background: "white",
              color: "#EF4444",
              border: "1px solid #EF4444",
              borderRadius: 3,
              cursor: "pointer",
            }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
