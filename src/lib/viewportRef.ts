type ScreenToFlowFn = (pos: { x: number; y: number }) => { x: number; y: number };

export const viewportRef = {
  screenToFlowPosition: null as ScreenToFlowFn | null,
};
