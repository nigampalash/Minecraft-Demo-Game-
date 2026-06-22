import { generateChunkData } from './TerrainGenerator';
import { buildChunkMesh } from './ChunkMesher';

self.onmessage = (e: MessageEvent) => {
  const { chunkX, chunkZ, modifications } = e.data;
  
  // 1. Generate data
  const data = generateChunkData(chunkX, chunkZ, modifications);
  
  // 2. Build mesh
  const { positions, normals, uvs, indices } = buildChunkMesh(data);
  
  // 3. Send back to main thread using transferable objects
  (self as any).postMessage({
    chunkX,
    chunkZ,
    positions,
    normals,
    uvs,
    indices
  }, [positions.buffer, normals.buffer, uvs.buffer, indices.buffer]);
};
