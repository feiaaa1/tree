import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GestureState } from '../types';

// Constants
const COUNT = 3200; // Reduced by ~30% from 4500
const ORNAMENT_COUNT = 120;
const LIGHT_COUNT = 80;

interface TreeParticlesProps {
  gestureState: GestureState;
}

const tempColor = new THREE.Color();
const tempObj = new THREE.Object3D();
const tempPos = new THREE.Vector3();

// --- Star Topper Component ---
const StarTopper = () => {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    const points = 5;
    const outerRadius = 0.4;
    const innerRadius = 0.2;
    
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points;
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  }, []);

  const geom = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.02 }), [shape]);

  return (
    <mesh position={[0, 3.8, 0]} rotation={[0, 0, 0]}>
      <primitive object={geom} />
      <meshStandardMaterial 
        color="#ffdd00" 
        emissive="#ffaa00"
        emissiveIntensity={4} // High intensity for bloom
        roughness={0.2}
        metalness={0.8}
      />
    </mesh>
  );
};

const TreeParticles: React.FC<TreeParticlesProps> = ({ gestureState }) => {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const ornamentRef = useRef<THREE.InstancedMesh>(null);
  const lightRef = useRef<THREE.InstancedMesh>(null);

  // --- Geometry ---
  // 2D Plane: Increased size by ~30% (was 0.1, 0.18)
  const needleGeometry = useMemo(() => {
    return new THREE.PlaneGeometry(0.14, 0.24);
  }, []);
  
  const sphereGeometry = useMemo(() => new THREE.SphereGeometry(0.12, 16, 16), []);
  const lightGeometry = useMemo(() => new THREE.SphereGeometry(0.04, 8, 8), []);

  // --- Materials ---
  const needleMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#0d361e", // Darker base green
    roughness: 0.7,
    metalness: 0.1,
    side: THREE.DoubleSide,
    emissive: "#1a472a",
    emissiveIntensity: 0.4, 
  }), []);

  const ornamentMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 0.9,
    roughness: 0.1,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  }), []);

  const lightMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#fffae0",
    emissive: "#ffb700",
    emissiveIntensity: 3,
    toneMapped: false,
  }), []);

  // --- Data Generation ---
  const data = useMemo(() => {
    const treeParticles = [];
    const ornamentParticles = [];
    const lightParticles = [];

    const treeHeight = 5.5;
    const maxRadius = 2.4;
    const dummy = new THREE.Object3D();
    const starPos = new THREE.Vector3(0, 3.8, 0); // Position of the star

    const getTreePoint = (yPct: number, radiusScale = 1.0) => {
      const y = yPct * treeHeight;
      // Cone shape function
      const radiusAtY = (1 - yPct) * maxRadius * radiusScale;
      const theta = Math.random() * Math.PI * 2;
      
      // Distribution: Push more leaves to the surface, fewer inside
      const rRandom = Math.sqrt(Math.random()); 
      const r = rRandom * radiusAtY;
      
      const x = r * Math.cos(theta);
      const z = r * Math.sin(theta);
      
      // Center the tree vertically around Y=1 (approx)
      return new THREE.Vector3(x, y - treeHeight / 2 + 1, z);
    };

    // 1. Needles/Branches (2D Planes)
    for (let i = 0; i < COUNT; i++) {
      let yPct = Math.pow(Math.random(), 0.9); // Slight bias to bottom
      
      // "Stray leaves" logic:
      // 30% of leaves are "wild" - they stick out further or detach slightly
      const isStray = Math.random() < 0.30;
      const radiusMult = isStray ? 1.3 : 1.05; // Strays go wider
      
      const pos = getTreePoint(yPct, radiusMult);
      
      // Calculate Rotation:
      dummy.position.copy(pos);
      
      // Point towards the star at the top
      dummy.lookAt(starPos); 
      
      // Align Geometry:
      // PlaneGeometry is XY plane. Z is normal.
      // lookAt makes Z point to target.
      // We want the "length" (Y axis of plane) to point roughly to the star,
      // and the face to be visible. 
      // Rotating X by -90 makes local Y axis point to target (star).
      dummy.rotateX(-Math.PI / 2);
      
      // Randomize the "roll" so they aren't all perfectly flat facing the center
      // This gives the "stacked/shingled" look.
      dummy.rotateY(Math.random() * Math.PI * 2);

      // Add Random Tilt (X-axis relative) to simulate gravity/messiness
      dummy.rotateX((Math.random() - 0.5) * 0.5);

      if (isStray) {
        // Strays are more chaotic
        dummy.rotateX((Math.random() - 0.5) * 1.5);
        dummy.rotateZ((Math.random() - 0.5) * 1.5);
      }

      const explodeDir = new THREE.Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).normalize();
      const explodePos = explodeDir.multiplyScalar(5 + Math.random() * 5);

      treeParticles.push({
        home: pos.clone(),
        explode: explodePos,
        scale: 0.8 + Math.random() * 0.6,
        rotation: dummy.rotation.clone(),
      });
    }

    // 2. Ornaments
    for (let i = 0; i < ORNAMENT_COUNT; i++) {
      const yPct = Math.random() * 0.85; 
      const pos = getTreePoint(yPct, 1.0); 
      // Push ornaments to the very tip of branches
      pos.x *= 1.1; 
      pos.z *= 1.1;

      const explodeDir = new THREE.Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).normalize();
      const explodePos = explodeDir.multiplyScalar(6 + Math.random() * 4);

      const type = Math.random();
      let color = new THREE.Color("#ffd700"); 
      if (type > 0.33) color = new THREE.Color("#d00000"); 
      if (type > 0.66) color = new THREE.Color("#silver"); 

      ornamentParticles.push({
        home: pos.clone(),
        explode: explodePos,
        scale: 0.7 + Math.random() * 0.4,
        color: color,
      });
    }

    // 3. Lights
    for (let i = 0; i < LIGHT_COUNT; i++) {
      const t = i / LIGHT_COUNT;
      const yPct = t * 0.9;
      // Spiral
      const radiusAtY = (1 - yPct) * maxRadius * 1.15; // Floating slightly off tree
      const theta = t * Math.PI * 14; 
      const x = radiusAtY * Math.cos(theta);
      const y = yPct * treeHeight - treeHeight / 2 + 1;
      const z = radiusAtY * Math.sin(theta);
      const pos = new THREE.Vector3(x, y, z);

      const explodeDir = new THREE.Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).normalize();
      const explodePos = explodeDir.multiplyScalar(7 + Math.random() * 3);

      lightParticles.push({
        home: pos.clone(),
        explode: explodePos,
        scale: 1,
      });
    }

    return { treeParticles, ornamentParticles, lightParticles };
  }, []);

  const animation = useRef({ progress: 0 }); 

  useLayoutEffect(() => {
    if (meshRef.current) {
        data.treeParticles.forEach((d, i) => {
            tempObj.position.copy(d.home);
            tempObj.rotation.copy(d.rotation);
            tempObj.scale.setScalar(d.scale);
            tempObj.updateMatrix();
            meshRef.current!.setMatrixAt(i, tempObj.matrix);
        });
        meshRef.current.instanceMatrix.needsUpdate = true;
    }
    if (ornamentRef.current) {
        data.ornamentParticles.forEach((d, i) => {
            tempObj.position.copy(d.home);
            tempObj.scale.setScalar(d.scale);
            tempObj.updateMatrix();
            ornamentRef.current!.setMatrixAt(i, tempObj.matrix);
            ornamentRef.current!.setColorAt(i, d.color);
        });
        ornamentRef.current.instanceMatrix.needsUpdate = true;
    }
    if (lightRef.current) {
        data.lightParticles.forEach((d, i) => {
            tempObj.position.copy(d.home);
            tempObj.scale.setScalar(d.scale);
            tempObj.updateMatrix();
            lightRef.current!.setMatrixAt(i, tempObj.matrix);
        });
        lightRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [data]);

  useFrame((state, delta) => {
    // Auto Rotation
    if (groupRef.current) {
        groupRef.current.rotation.y += delta * 0.2;
    }

    let targetProgress = 0;
    let speed = 1.0;

    if (gestureState === GestureState.EXPLODE) {
        targetProgress = 1;
        speed = 2.5;
    } else if (gestureState === GestureState.ASSEMBLE) {
        targetProgress = 0;
        speed = 1.5;
    } else {
        targetProgress = 0; 
        speed = 0.5;
    }

    const diff = targetProgress - animation.current.progress;
    if (Math.abs(diff) > 0.001) {
        animation.current.progress += diff * Math.min(delta * speed, 1);
    }

    const t = animation.current.progress;
    const easeT = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

    // Update Needles
    if (meshRef.current) {
        for (let i = 0; i < COUNT; i++) {
            const d = data.treeParticles[i];
            tempPos.lerpVectors(d.home, d.explode, easeT);
            
            tempObj.position.copy(tempPos);
            
            // Start with original planned rotation
            tempObj.rotation.copy(d.rotation);

            // Add chaos rotation when exploding
            if (t > 0.01) {
               tempObj.rotation.x += t * (Math.random() - 0.5) * 5;
               tempObj.rotation.y += t * (Math.random() - 0.5) * 5;
               tempObj.rotation.z += t * (Math.random() - 0.5) * 5;
            }

            tempObj.scale.setScalar(d.scale * (1 - easeT * 0.5));
            tempObj.updateMatrix();
            meshRef.current.setMatrixAt(i, tempObj.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Update Ornaments
    if (ornamentRef.current) {
        for (let i = 0; i < ORNAMENT_COUNT; i++) {
            const d = data.ornamentParticles[i];
            tempPos.lerpVectors(d.home, d.explode, easeT);
            
            tempObj.position.copy(tempPos);
            tempObj.scale.setScalar(d.scale);
            tempObj.rotation.set(t * i, t * i, 0);
            
            tempObj.updateMatrix();
            ornamentRef.current.setMatrixAt(i, tempObj.matrix);
        }
        ornamentRef.current.instanceMatrix.needsUpdate = true;
    }

    // Update Lights
    if (lightRef.current) {
        for (let i = 0; i < LIGHT_COUNT; i++) {
            const d = data.lightParticles[i];
            tempPos.lerpVectors(d.home, d.explode, easeT);
            tempObj.position.copy(tempPos);
            tempObj.scale.setScalar(d.scale);
            tempObj.updateMatrix();
            lightRef.current.setMatrixAt(i, tempObj.matrix);
        }
        lightRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      <instancedMesh 
        ref={meshRef} 
        args={[needleGeometry, needleMaterial, COUNT]} 
        castShadow 
        receiveShadow 
      />
      <instancedMesh 
        ref={ornamentRef} 
        args={[sphereGeometry, ornamentMaterial, ORNAMENT_COUNT]} 
        castShadow 
      />
      <instancedMesh 
        ref={lightRef} 
        args={[lightGeometry, lightMaterial, LIGHT_COUNT]} 
      />
      <StarTopper />
    </group>
  );
};

export default TreeParticles;