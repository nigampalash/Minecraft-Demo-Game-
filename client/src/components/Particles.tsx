import { useFrame } from '@react-three/fiber';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { activeParticles, updateParticles } from '../game/particles';

const MAX_PARTICLES = 300;

export const Particles = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  
  // Reuse object3D and color instances to avoid GC allocations during useFrame
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    // 1. Update particle physics
    updateParticles(Math.min(delta, 0.1)); // Cap delta to avoid giant physics jumps

    const count = Math.min(activeParticles.length, MAX_PARTICLES);

    // 2. Set position, scale, and color for active particles
    for (let i = 0; i < count; i++) {
      const p = activeParticles[i];
      
      dummy.position.set(p.x, p.y, p.z);
      
      // Fade/shrink particle based on remaining life
      const lifeRatio = Math.max(0, Math.min(1, p.life / p.maxLife));
      const currentSize = p.size * (p.type === 'combat' ? lifeRatio : Math.sqrt(lifeRatio));
      dummy.scale.set(currentSize, currentSize, currentSize);
      
      // Add slight rotation for visual detail
      dummy.rotation.set(p.x * 2, p.y * 2, p.z * 2);
      dummy.updateMatrix();
      
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, tempColor.set(p.color));
    }

    // Tell Three.js how many instances to draw and trigger buffer updates
    meshRef.current.count = count;
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_PARTICLES]}
      castShadow
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.6} metalness={0.1} />
    </instancedMesh>
  );
};
