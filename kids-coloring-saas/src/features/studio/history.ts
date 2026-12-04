import type { HistoryAction, HistoryState, StudioSnapshot } from './types';

export const DEFAULT_PALETTE = [
  '#FF595E',
  '#FF924C',
  '#FFCA3A',
  '#8AC926',
  '#1982C4',
  '#6A4C93',
  '#FF85A1',
  '#A06CD5',
  '#4CC9F0',
  '#8D5B4C',
  '#333533',
  '#FFFFFF',
];

export const createInitialSnapshot = (): StudioSnapshot => ({
  fills: {},
  strokes: [],
  palette: DEFAULT_PALETTE,
});

export const createInitialHistory = (): HistoryState => ({
  past: [],
  present: createInitialSnapshot(),
  future: [],
});

const MAX_HISTORY = 40;

export function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case 'LOAD':
      return {
        past: [],
        present: {
          fills: action.payload.fills ?? {},
          strokes: action.payload.strokes ?? [],
          palette: action.payload.palette?.length ? action.payload.palette : DEFAULT_PALETTE,
        },
        future: [],
      };

    case 'FILL_REGION': {
      const currentFill = state.present.fills[action.regionId];
      if (currentFill === action.color) return state;
      const nextPast = [...state.past.slice(-(MAX_HISTORY - 1)), state.present];
      return {
        past: nextPast,
        present: {
          ...state.present,
          fills: {
            ...state.present.fills,
            [action.regionId]: action.color,
          },
        },
        future: [],
      };
    }

    case 'ADD_STROKE': {
      if (action.stroke.points.length === 0) return state;
      const nextPast = [...state.past.slice(-(MAX_HISTORY - 1)), state.present];
      return {
        past: nextPast,
        present: {
          ...state.present,
          strokes: [...state.present.strokes, action.stroke],
        },
        future: [],
      };
    }

    case 'RESET': {
      const hasContent =
        Object.keys(state.present.fills).length > 0 || state.present.strokes.length > 0;
      if (!hasContent) return state;
      const nextPast = [...state.past.slice(-(MAX_HISTORY - 1)), state.present];
      return {
        past: nextPast,
        present: {
          ...state.present,
          fills: {},
          strokes: [],
        },
        future: [],
      };
    }

    default:
      return state;
  }
}