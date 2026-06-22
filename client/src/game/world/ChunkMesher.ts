import { BLOCK, BLOCK_FACES, CHUNK_HEIGHT, CHUNK_SIZE } from '../constants';
import { getBlockIndex } from './TerrainGenerator';

// A simple texture atlas implementation. We assume a 256x256 image with 16x16 tiles.
// Each tile is 16x16 pixels. Total 16 tiles per row/col.
const TILE_SIZE = 1 / 16; 

function getUVs(blockId: number, faceIndex: number): number[] {
  // faceIndex: 0: right, 1: left, 2: top, 3: bottom, 4: front, 5: back
  const facesInfo = (BLOCK_FACES as any)[blockId] || (BLOCK_FACES as any)[BLOCK.STONE];
  
  let tileCoords = facesInfo.all;
  if (!tileCoords) {
    if (faceIndex === 2) tileCoords = facesInfo.top;
    else if (faceIndex === 3) tileCoords = facesInfo.bottom;
    else tileCoords = facesInfo.side;
  }

  // Fallback to dirt if undefined
  if (!tileCoords) tileCoords = [0, 0];

  const [row, col] = tileCoords;
  
  // UV coordinates: Bottom-Left (u, v), Bottom-Right (u+w, v), Top-Left (u, v+h), Top-Right (u+w, v+h)
  // Three.js UV origin is bottom-left
  const u = col * TILE_SIZE;
  const v = 1 - ((row + 1) * TILE_SIZE); // Invert V

  return [
    u, v + TILE_SIZE, // Top Left
    u, v,             // Bottom Left
    u + TILE_SIZE, v + TILE_SIZE, // Top Right
    u + TILE_SIZE, v,             // Bottom Right
  ];
}

export function buildChunkMesh(data: Uint8Array) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let indexCount = 0;

  // Helper to check if a neighbor is transparent/air
  const isTransparent = (x: number, y: number, z: number) => {
    if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) {
      return true; // For now, render chunk boundaries. In a real engine, we'd check neighboring chunks.
    }
    const index = getBlockIndex(x, y, z);
    return data[index] === BLOCK.AIR;
  };

  for (let y = 0; y < CHUNK_HEIGHT; y++) {
    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const index = getBlockIndex(x, y, z);
        const blockId = data[index];

        if (blockId === BLOCK.AIR) continue;

        // Check all 6 faces
        const faces = [
          { dir: [1, 0, 0], corners: [ [1,1,1], [1,0,1], [1,1,0], [1,0,0] ], normal: [1, 0, 0], id: 0 }, // Right
          { dir: [-1, 0, 0], corners: [ [0,1,0], [0,0,0], [0,1,1], [0,0,1] ], normal: [-1, 0, 0], id: 1 }, // Left
          { dir: [0, 1, 0], corners: [ [0,1,0], [0,1,1], [1,1,0], [1,1,1] ], normal: [0, 1, 0], id: 2 }, // Top
          { dir: [0, -1, 0], corners: [ [0,0,1], [0,0,0], [1,0,1], [1,0,0] ], normal: [0, -1, 0], id: 3 }, // Bottom
          { dir: [0, 0, 1], corners: [ [0,1,1], [0,0,1], [1,1,1], [1,0,1] ], normal: [0, 0, 1], id: 4 }, // Front
          { dir: [0, 0, -1], corners: [ [1,1,0], [1,0,0], [0,1,0], [0,0,0] ], normal: [0, 0, -1], id: 5 }, // Back
        ];

        for (const face of faces) {
          const nx = x + face.dir[0];
          const ny = y + face.dir[1];
          const nz = z + face.dir[2];

          if (isTransparent(nx, ny, nz)) {
            // Add face
            const faceUVs = getUVs(blockId, face.id);
            for (let i = 0; i < 4; i++) {
              positions.push(
                x + face.corners[i][0],
                y + face.corners[i][1],
                z + face.corners[i][2]
              );
              normals.push(...face.normal);
            }
            
            uvs.push(
              faceUVs[0], faceUVs[1], // TL
              faceUVs[2], faceUVs[3], // BL
              faceUVs[4], faceUVs[5], // TR
              faceUVs[6], faceUVs[7]  // BR
            );

            indices.push(
              indexCount, indexCount + 1, indexCount + 2,
              indexCount + 2, indexCount + 1, indexCount + 3
            );
            indexCount += 4;
          }
        }
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices)
  };
}
