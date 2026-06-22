import { RigidBody } from '@react-three/rapier';
import { useMemo } from 'react';
import * as THREE from 'three';
import { CHUNK_SIZE } from '../constants';

interface ChunkProps {
  chunkX: number;
  chunkZ: number;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
  material: THREE.Material;
}

export const Chunk = ({ chunkX, chunkZ, positions, normals, uvs, indices, material }: ChunkProps) => {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.computeBoundingSphere();
    return geo;
  }, [positions, normals, uvs, indices]);

  const worldX = chunkX * CHUNK_SIZE;
  const worldZ = chunkZ * CHUNK_SIZE;

  return (
    <RigidBody type="fixed" colliders="trimesh" position={[worldX, 0, worldZ]}>
      <mesh geometry={geometry} material={material} receiveShadow castShadow />
    </RigidBody>
  );
};
