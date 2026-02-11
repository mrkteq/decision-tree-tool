import { Handle, Position } from "reactflow";
import type { NodeProps } from "reactflow";
import type { NodeData } from "../../types";
import { NODE_COLORS, LANGUAGE_PREFIXES, STOPPED_STYLE } from "../../constants";

export interface ActionNodeData {
  nodeData: NodeData;
}

const colors = NODE_COLORS.action;
const prefix = LANGUAGE_PREFIXES.action;

export default function ActionNode({ data }: NodeProps<ActionNodeData>) {
  const { nodeData } = data;
  const isStopped = nodeData.stopped !== null;
  const hasWarnings = nodeData.warnings.length > 0;
  const deferredCount = nodeData.deferredBeliefs.length;

  return (
    <div
      style={{
        background: colors.bg,
        border: `2px solid ${colors.border}`,
        borderRadius: 8,
        minWidth: 200,
        maxWidth: 300,
        padding: "10px 12px",
        position: "relative",
        ...(isStopped
          ? { borderStyle: STOPPED_STYLE.borderStyle, opacity: STOPPED_STYLE.opacity }
          : {}),
      }}
    >
      <Handle type="target" position={Position.Top} />

      {hasWarnings && (
        <div
          style={{
            position: "absolute",
            top: -4,
            right: -4,
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: "#F59E0B",
          }}
        />
      )}

      <div
        style={{
          color: colors.prefix,
          fontSize: 11,
          fontWeight: 500,
          marginBottom: 4,
          lineHeight: 1.3,
        }}
      >
        {prefix}
      </div>

      <div
        style={{
          color: colors.text,
          fontSize: 13,
          lineHeight: 1.4,
          wordWrap: "break-word",
          minHeight: 18,
        }}
      >
        {nodeData.text || (
          <span style={{ color: colors.prefix, fontStyle: "italic" }}>{prefix}</span>
        )}
      </div>

      {deferredCount > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: -4,
            left: -4,
            background: colors.border,
            color: "#fff",
            fontSize: 10,
            fontWeight: 600,
            width: 18,
            height: 18,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {deferredCount}
        </div>
      )}

      {!isStopped && <Handle type="source" position={Position.Bottom} />}
    </div>
  );
}
