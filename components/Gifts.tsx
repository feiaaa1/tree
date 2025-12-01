import React from 'react';
import { Box } from '@react-three/drei';

const GiftBox = ({ position, color, size, rotation }: { position: [number, number, number], color: string, size: [number, number, number], rotation: [number, number, number] }) => {
  return (
    <group position={position} rotation={rotation}>
      {/* Box */}
      <Box args={size} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.1} />
      </Box>
      {/* Ribbon Vertical */}
      <Box args={[size[0] * 1.02, size[1], size[2] * 0.2]}>
        <meshStandardMaterial color="#fff" roughness={0.8} />
      </Box>
      {/* Ribbon Horizontal */}
      <Box args={[size[0] * 0.2, size[1], size[2] * 1.02]}>
        <meshStandardMaterial color="#fff" roughness={0.8} />
      </Box>
    </group>
  );
};

const Gifts: React.FC = () => {
  return (
    <group position={[0, -2, 0]}>
        <GiftBox position={[1, 0.4, 1]} size={[0.8, 0.8, 0.8]} color="#d62828" rotation={[0, 0.2, 0]} />
        <GiftBox position={[-1.2, 0.3, 0.5]} size={[0.6, 0.6, 0.6]} color="#003049" rotation={[0, -0.5, 0]} />
        <GiftBox position={[0.5, 0.25, -1]} size={[0.5, 0.5, 0.5]} color="#f77f00" rotation={[0, 0.8, 0]} />
        <GiftBox position={[-0.5, 0.5, 1.2]} size={[1.0, 0.4, 0.6]} color="#bc4749" rotation={[0, -0.2, 0]} />
    </group>
  );
};

export default Gifts;
