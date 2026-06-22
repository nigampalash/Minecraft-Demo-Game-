import { InstancedRigidBodies } from '@react-three/rapier';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

// Temporary texture placeholder for now
const textureLoader = new THREE.TextureLoader();
const dirtTexture = textureLoader.load('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='); // small dirt colored pixel
dirtTexture.magFilter = THREE.NearestFilter;
dirtTexture.minFilter = THREE.NearestFilter;

export const Cubes = () => {
  const cubeCount = 100;
  const [positions, setPositions] = useState<[number, number, number][]>([]);

  useEffect(() => {
    // Generate some random positions for our blocks
    const newPositions: [number, number, number][] = [];
    for (let i = 0; i < cubeCount; i++) {
      newPositions.push([
        Math.floor(Math.random() * 20 - 10),
        Math.floor(Math.random() * 5 + 1), // Above ground
        Math.floor(Math.random() * 20 - 10),
      ]);
    }
    setPositions(newPositions);
  }, []);

  const instancedMeshRef = useRef<THREE.InstancedMesh>(null);

  const instances = useMemo(() => {
    return positions.map((pos, i) => ({
      key: i,
      position: pos,
    }));
  }, [positions]);

  useEffect(() => {
    if (instancedMeshRef.current) {
      const dummy = new THREE.Object3D();
      positions.forEach((pos, i) => {
        dummy.position.set(pos[0], pos[1], pos[2]);
        dummy.updateMatrix();
        instancedMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      instancedMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [positions]);

  if (positions.length === 0) return null;

  return (
    <InstancedRigidBodies
      instances={instances}
      colliders="cuboid"
      type="fixed"
    >
      <instancedMesh ref={instancedMeshRef} args={[undefined, undefined, cubeCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={dirtTexture} />
      </instancedMesh>
    </InstancedRigidBodies>
  );
};
