import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { useMobStore } from '../store/useMobStore';

interface DroppedItemProps {
  id: string;
  type: 'porkchop' | 'rotten_flesh' | 'iron_ingot' | 'fish';
  position: [number, number, number];
}

export const DroppedItem = ({ id, type, position }: DroppedItemProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const time = state.clock.getElapsedTime();

    // 1. Spinning & Hovering animation
    meshRef.current.rotation.y += delta * 1.5;
    meshRef.current.position.y = position[1] + Math.sin(time * 4) * 0.15;

    // 2. Collection check (check distance to player / camera position)
    const playerPos = camera.position;
    const distance = Math.hypot(
      playerPos.x - position[0],
      playerPos.y - position[1],
      playerPos.z - position[2]
    );

    if (distance < 1.8) {
      // Collect the drop!
      useMobStore.getState().collectDrop(id);
    }
  });

  // Porkchop color is pinkish-red, Rotten Flesh is dark green-brown, Iron Ingot is light-grey, Fish is orange
  const color = 
    type === 'porkchop' ? '#E57373' : 
    type === 'rotten_flesh' ? '#4E342E' : 
    type === 'iron_ingot' ? '#ECEFF1' : 
    '#FF9800';

  return (
    <mesh ref={meshRef} position={position} castShadow>
      <boxGeometry args={[0.3, 0.3, 0.3]} />
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
    </mesh>
  );
};
