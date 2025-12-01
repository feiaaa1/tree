export enum GestureState {
  IDLE = 'IDLE',
  EXPLODE = 'EXPLODE',
  ASSEMBLE = 'ASSEMBLE'
}

export interface ParticleData {
  id: number;
  initialPos: [number, number, number];
  targetPos: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: string;
  type: 'LEAF' | 'ORNAMENT_GOLD' | 'ORNAMENT_RED' | 'LIGHT';
}

export interface HandControllerProps {
  setGestureState: (state: GestureState) => void;
  currentGesture: GestureState;
}
