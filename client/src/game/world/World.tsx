import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { CHUNK_SIZE, RENDER_DISTANCE } from '../constants';
import { Chunk } from './Chunk';
import { useWorldStore } from '../../store/useWorldStore';
import WorldWorker from './world.worker?worker';

// Define the chunk data type we get back from the worker
interface ChunkData {
  chunkX: number;
  chunkZ: number;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
}

// Generate a simple texture atlas programmatically
function createTextureAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  
  // 16x16 grid -> each tile is 16x16 pixels
  // Dirt [0,0]
  ctx.fillStyle = '#8B4513';
  ctx.fillRect(0, 0, 16, 16);
  // Grass Top [0,1]
  ctx.fillStyle = '#228B22';
  ctx.fillRect(16, 0, 16, 16);
  // Grass Side [0,2]
  ctx.fillStyle = '#8B4513';
  ctx.fillRect(32, 0, 16, 16);
  ctx.fillStyle = '#228B22';
  ctx.fillRect(32, 0, 16, 4); // Top 4 pixels green
  // Stone [0,3]
  ctx.fillStyle = '#808080';
  ctx.fillRect(48, 0, 16, 16);

  // Wood Side [0,4] (X: 64)
  ctx.fillStyle = '#5C4033';
  ctx.fillRect(64, 0, 16, 16);
  ctx.fillStyle = '#3E2723';
  ctx.fillRect(64, 2, 16, 3);
  ctx.fillRect(64, 8, 16, 3);

  // Wood Top [0,5] (X: 80)
  ctx.fillStyle = '#D7CCC8';
  ctx.fillRect(80, 0, 16, 16);
  ctx.fillStyle = '#5C4033';
  ctx.strokeRect(82, 2, 12, 12);
  ctx.strokeRect(84, 4, 8, 8);

  // Leaves [0,6] (X: 96)
  ctx.fillStyle = '#2E7D32';
  ctx.fillRect(96, 0, 16, 16);
  ctx.fillStyle = '#1B5E20';
  for (let i = 0; i < 16; i += 4) {
    for (let j = 0; j < 16; j += 4) {
      if ((i + j) % 8 === 0) ctx.fillRect(96 + i, j, 2, 2);
    }
  }

  // Glass [0,7] (X: 112)
  // Transparent center, light-blue outline, diagonal reflections
  ctx.strokeStyle = '#E0F7FA';
  ctx.lineWidth = 1;
  ctx.strokeRect(112, 0, 16, 16);
  ctx.fillStyle = 'rgba(224, 247, 250, 0.3)';
  ctx.fillRect(113, 1, 14, 14);
  ctx.beginPath();
  ctx.moveTo(114, 12);
  ctx.lineTo(124, 2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Cobblestone [0,8] (X: 128)
  ctx.fillStyle = '#616161';
  ctx.fillRect(128, 0, 16, 16);
  ctx.fillStyle = '#9E9E9E';
  ctx.fillRect(128, 0, 8, 4);
  ctx.fillRect(137, 0, 7, 4);
  ctx.fillRect(132, 5, 8, 4);
  ctx.fillRect(128, 10, 6, 4);
  ctx.fillRect(135, 10, 9, 4);

  // Snow [0,9] (X: 144)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(144, 0, 16, 16);
  ctx.fillStyle = '#ECEFF1';
  ctx.fillRect(145, 2, 2, 2);
  ctx.fillRect(150, 8, 2, 2);
  ctx.fillRect(154, 4, 2, 2);
  ctx.fillRect(148, 12, 2, 2);

  // Ice [0,10] (X: 160)
  ctx.fillStyle = 'rgba(129, 212, 250, 0.55)';
  ctx.fillRect(160, 0, 16, 16);
  ctx.strokeStyle = '#FFFFFF';
  ctx.strokeRect(160, 0, 16, 16);
  ctx.beginPath();
  ctx.moveTo(162, 14);
  ctx.lineTo(172, 4);
  ctx.stroke();

  // Water [0,11] (X: 176)
  ctx.fillStyle = 'rgba(13, 71, 161, 0.7)';
  ctx.fillRect(176, 0, 16, 16);
  ctx.fillStyle = 'rgba(25, 118, 210, 0.8)';
  ctx.fillRect(176, 2, 16, 3);
  ctx.fillRect(176, 10, 16, 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const World = () => {
  const { camera } = useThree();
  const [chunks, setChunks] = useState<Record<string, ChunkData>>({});
  const workerRef = useRef<Worker | null>(null);

  // Store the active chunk coordinates so we don't spam the worker
  const requestedChunks = useRef<Set<string>>(new Set());

  const material = useMemo(() => {
    const atlas = createTextureAtlas();
    return new THREE.MeshStandardMaterial({ 
      map: atlas, 
      transparent: true, 
      alphaTest: 0.1 
    });
  }, []);

  const lastModifiedChunk = useWorldStore(state => state.lastModifiedChunk);

  useEffect(() => {
    workerRef.current = new WorldWorker();
    
    workerRef.current.onmessage = (e: MessageEvent<ChunkData>) => {
      const { chunkX, chunkZ } = e.data;
      const key = `${chunkX},${chunkZ}`;
      setChunks(prev => ({ ...prev, [key]: e.data }));
    };

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  useEffect(() => {
    if (lastModifiedChunk && workerRef.current) {
      const [cx, cz] = lastModifiedChunk.split(',').map(Number);
      // We pass the latest modifications to the worker
      const mods = useWorldStore.getState().modifications;
      workerRef.current.postMessage({ chunkX: cx, chunkZ: cz, modifications: mods });
    }
  }, [lastModifiedChunk]);

  useFrame(() => {
    const playerX = camera.position.x;
    const playerZ = camera.position.z;

    const currentChunkX = Math.floor(playerX / CHUNK_SIZE);
    const currentChunkZ = Math.floor(playerZ / CHUNK_SIZE);

    // Find chunks that should be loaded
    const chunksNeeded = new Set<string>();

    for (let x = -RENDER_DISTANCE; x <= RENDER_DISTANCE; x++) {
      for (let z = -RENDER_DISTANCE; z <= RENDER_DISTANCE; z++) {
        const targetX = currentChunkX + x;
        const targetZ = currentChunkZ + z;
        // Simple circle check
        if (x * x + z * z <= RENDER_DISTANCE * RENDER_DISTANCE) {
          const key = `${targetX},${targetZ}`;
          if (!chunks[key] && !requestedChunks.current.has(key) && workerRef.current) {
            requestedChunks.current.add(key);
            const mods = useWorldStore.getState().modifications;
            workerRef.current.postMessage({ chunkX: targetX, chunkZ: targetZ, modifications: mods });
          }
          chunksNeeded.add(key);
        }
      }
    }

    // Optionally: Unload chunks outside of range
    // (Skipping for now to keep it simple, but in a real game we would delete keys from `chunks` and `requestedChunks`)
  });

  return (
    <group>
      {Object.entries(chunks).map(([key, data]) => (
        <Chunk
          key={key}
          chunkX={data.chunkX}
          chunkZ={data.chunkZ}
          positions={data.positions}
          normals={data.normals}
          uvs={data.uvs}
          indices={data.indices}
          material={material}
        />
      ))}
    </group>
  );
};
