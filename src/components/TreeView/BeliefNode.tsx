import { Handle, Position } from "reactflow";
import type { NodeProps } from "reactflow";
import type { NodeData } from "../../types";
import { NODE_COLORS, LANGUAGE_PREFIXES, STOPPED_STYLE } from "../../constants";

export interface BeliefNodeData {
  nodeData: NodeData;
}

const colors = NODE_COLORS.belief;
const prefix = LANGUAGE_PREFIXES.belief;

export default function BeliefNode({ data }: NodeProps<BeliefNodeData>) {
  const { nodeData } = data;
  const isStopped = nodeData.stopped !== null;
  const hasWarnings = nodeData.warnings.length > 0;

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

      {!isStopped && <Handle type="source" position={Position.Bottom} />}
    </div>
  );
}
