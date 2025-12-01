import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import HandController from './components/HandController';
import ChristmasTreeScene from './components/ChristmasTreeScene';
import { GestureState } from './types';

const App: React.FC = () => {
  const [gestureState, setGestureState] = useState<GestureState>(GestureState.IDLE);

  return (
    <div className="relative w-full h-full bg-black">
      {/* --- UI / Logic --- */}
      <HandController 
        setGestureState={setGestureState} 
        currentGesture={gestureState} 
      />

      {/* --- 3D Scene --- */}
      <Canvas
        shadows
        camera={{ position: [0, 2, 8], fov: 45 }}
        dpr={[1, 2]} // Handle high DPI screens
        gl={{ antialias: false, toneMappingExposure: 1.2 }} // Post-processing handles AA usually, but standard simple Setup
      >
        <Suspense fallback={null}>
          <ChristmasTreeScene gestureState={gestureState} />
        </Suspense>
      </Canvas>
      
      <Loader />
      
      {/* Instructions Overlay */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-white/50 text-sm text-center pointer-events-none select-none">
        <p>🖐 Open Hand = Explode &nbsp; | &nbsp; ✊ Closed Fist = Assemble</p>
        <p className="text-xs mt-1 opacity-60">Use your webcam to interact</p>
      </div>
    </div>
  );
};

export default App;
