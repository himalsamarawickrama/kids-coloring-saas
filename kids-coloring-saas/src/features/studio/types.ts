export type ToolType = 'brush' | 'fill' | 'eraser';

export interface SvgRegion {
  id: string;
  label: string;
  d: string; // SVG path data (must be closed with Z)
  /** IDs of smaller regions sitting visually inside/above this region */
  subtractIds?: string[];
}

export interface ColoringPageData {
  id: string;
  title: string;
  viewBox: { width: number; height: number };
  regions: SvgRegion[];
  outlines: string[]; // Black outline SVG paths rendered on top
}

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
}

export interface BrushStroke {
  id: string;
  regionId: string | null; // null = started on background (clipped to union of all regions)
  color: string;
  baseWidth: number;
  isEraser: boolean;
  points: StrokePoint[];
}

export interface StudioSnapshot {
  fills: Record<string, string>;
  strokes: BrushStroke[];
  palette: string[];
}

export type HistoryAction =
  | { type: 'LOAD'; payload: StudioSnapshot }
  | { type: 'FILL_REGION'; regionId: string; color: string }
  | { type: 'ADD_STROKE'; stroke: BrushStroke }
  | { type: 'RESET' };

export interface HistoryState {
  past: StudioSnapshot[];
  present: StudioSnapshot;
  future: StudioSnapshot[];
}