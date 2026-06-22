import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface PlayerModelProps {
  velocity: React.MutableRefObject<[number, number, number]>;
}

export const PlayerModel = ({ velocity }: PlayerModelProps) => {
  const group = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Mesh>(null);
  const rightArm = useRef<THREE.Mesh>(null);
  const leftLeg = useRef<THREE.Mesh>(null);
  const rightLeg = useRef<THREE.Mesh>(null);

  // Material (placeholder colors for Steve)
  const skinMaterial = new THREE.MeshStandardMaterial({ color: '#fcd3ba' });
  const shirtMaterial = new THREE.MeshStandardMaterial({ color: '#00a8ff' });
  const pantsMaterial = new THREE.MeshStandardMaterial({ color: '#273c75' });

  useFrame((state) => {
    // Basic walk animation based on horizontal velocity
    const speed = Math.sqrt(velocity.current[0] ** 2 + velocity.current[2] ** 2);
    
    // If moving, swing arms and legs. Otherwise return to idle.
    const time = state.clock.elapsedTime;
    const swingFactor = speed > 0.1 ? Math.sin(time * 10) * 0.5 : 0;

    if (leftArm.current) leftArm.current.rotation.x = -swingFactor;
    if (rightArm.current) rightArm.current.rotation.x = swingFactor;
    if (leftLeg.current) leftLeg.current.rotation.x = swingFactor;
    if (rightLeg.current) rightLeg.current.rotation.x = -swingFactor;
  });

  return (
    <group ref={group} position={[0, -0.2, 0]}> {/* Shift down slightly so feet touch ground */}
      {/* Head */}
      <mesh position={[0, 0.7, 0]} material={skinMaterial}>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
      </mesh>
      
      {/* Torso */}
      <mesh position={[0, 0.15, 0]} material={shirtMaterial}>
        <boxGeometry args={[0.5, 0.6, 0.25]} />
      </mesh>

      {/* Left Arm */}
      <group position={[0.375, 0.45, 0]}>
        <mesh ref={leftArm} position={[0, -0.3, 0]} material={skinMaterial}>
          <boxGeometry args={[0.25, 0.6, 0.25]} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[-0.375, 0.45, 0]}>
        <mesh ref={rightArm} position={[0, -0.3, 0]} material={skinMaterial}>
          <boxGeometry args={[0.25, 0.6, 0.25]} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group position={[0.125, -0.15, 0]}>
        <mesh ref={leftLeg} position={[0, -0.3, 0]} material={pantsMaterial}>
          <boxGeometry args={[0.25, 0.6, 0.25]} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[-0.125, -0.15, 0]}>
        <mesh ref={rightLeg} position={[0, -0.3, 0]} material={pantsMaterial}>
          <boxGeometry args={[0.25, 0.6, 0.25]} />
        </mesh>
      </group>
    </group>
  );
};
