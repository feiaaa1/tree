import React from 'react';
import { Environment, OrbitControls, ContactShadows, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import TreeParticles from './TreeParticles';
import Gifts from './Gifts';
import Snow from './Snow';
import { GestureState } from '../types';

interface ChristmasTreeSceneProps {
  gestureState: GestureState;
}

const ChristmasTreeScene: React.FC<ChristmasTreeSceneProps> = ({ gestureState }) => {
  return (
    <>
      {/* --- Environment & Lighting --- */}
      {/* Dark background for night effect */}
      <color attach="background" args={['#020205']} />
      
      {/* Keep park environment for reflections, but don't show background */}
      <Environment preset="park" background={false} blur={0.6} />
      
      <ambientLight intensity={0.1} />
      
      {/* Warm spotlight for the tree - slightly reduced to let self-emission pop */}
      <spotLight 
        position={[5, 10, 5]} 
        angle={0.5} 
        penumbra={1} 
        intensity={150} 
        castShadow 
        shadow-bias={-0.0001}
        color="#fff0dd"
      />
      {/* Fill light - greatly reduced for contrast */}
      <pointLight position={[-5, 5, -5]} intensity={10} color="#1c2c40" />

      {/* --- Objects --- */}
      <group position={[0, -1, 0]}>
        <TreeParticles gestureState={gestureState} />
        <Gifts />
        
        {/* Floor Shadow */}
        <ContactShadows 
          resolution={1024} 
          scale={20} 
          blur={2} 
          opacity={0.5} 
          far={10} 
          color="#000000" 
        />
      </group>

      <Snow />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

      {/* --- Controls --- */}
      <OrbitControls 
        enablePan={false} 
        minPolarAngle={0} 
        maxPolarAngle={Math.PI / 2 - 0.1}
        minDistance={3}
        maxDistance={15}
      />

      {/* --- Post Processing --- */}
      <EffectComposer multisampling={0}>
        <Bloom 
            luminanceThreshold={1.0} // Threshold to pick up the tree emissive
            mipmapBlur 
            intensity={1.2} 
            radius={0.6}
        />
        <Vignette eskil={false} offset={0.1} darkness={0.6} />
      </EffectComposer>
    </>
  );
};

export default ChristmasTreeScene;