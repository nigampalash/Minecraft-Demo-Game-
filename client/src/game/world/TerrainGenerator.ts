import { BLOCK, CHUNK_HEIGHT, CHUNK_SIZE } from '../constants';
import { createNoise2D } from 'simplex-noise';

const noise2D = createNoise2D();

export function getBlockIndex(x: number, y: number, z: number): number {
  return x + z * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE;
}

// Deterministic 2D Hash function
function hash2D(x: number, z: number): number {
  const sinVal = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453123;
  return sinVal - Math.floor(sinVal);
}

export interface BiomeInfo {
  type: 'plains' | 'tundra' | 'mountain';
  surfaceHeight: number;
  isRiver: boolean;
}

// Low frequency noise to define biomes, surface heights, and rivers
export function getBiomeInfo(gx: number, gz: number): BiomeInfo {
  const biomeScale = 0.005; // Large biome regions
  const biomeVal = noise2D(gx * biomeScale, gz * biomeScale);
  
  // River carving channel
  const riverScale = 0.012;
  const riverVal = Math.abs(noise2D((gx + 300) * riverScale, (gz + 800) * riverScale));
  const isRiver = riverVal < 0.045; // Winding narrow path
  
  let type: 'plains' | 'tundra' | 'mountain' = 'plains';
  let surfaceHeight = 0;
  
  if (biomeVal < -0.22) {
    // Tundra: Flat, cold plain
    type = 'tundra';
    const n = noise2D(gx * 0.03, gz * 0.03);
    surfaceHeight = Math.floor(22 + (n + 1) * 3); // Y = 22 to 28
  } else if (biomeVal > 0.22) {
    // Mountains: Steep stone peaks
    type = 'mountain';
    const n = noise2D(gx * 0.012, gz * 0.012);
    const nDetail = noise2D(gx * 0.07, gz * 0.07) * 3;
    const baseHeight = 33 + (n + 1) * 13; // Y = 33 to 59
    surfaceHeight = Math.floor(baseHeight + nDetail);
  } else {
    // Plains: Rolling grassy hills
    type = 'plains';
    const n = noise2D(gx * 0.02, gz * 0.02);
    surfaceHeight = Math.floor(24 + (n + 1) * 6); // Y = 24 to 36
  }
  
  // Carve river path
  if (isRiver) {
    surfaceHeight = 23;
  }
  
  return { type, surfaceHeight, isRiver };
}

// Check if a coordinate falls within a procedural tree
function getTreeBlock(gx: number, gy: number, gz: number, biomeType: string, isRiver: boolean): number {
  if (biomeType === 'mountain' || isRiver) return BLOCK.AIR; // No trees in mountains or rivers

  const cellSize = 12;
  const cellX = Math.floor(gx / cellSize);
  const cellZ = Math.floor(gz / cellSize);

  // Check 3x3 grid of cells around coordinate
  for (let cx = cellX - 1; cx <= cellX + 1; cx++) {
    for (let cz = cellZ - 1; cz <= cellZ + 1; cz++) {
      const h1 = hash2D(cx, cz);
      const h2 = hash2D(cz, cx);
      
      const spawnChance = biomeType === 'tundra' ? 0.35 : 0.55; // Tundra has sparser pine trees
      
      if (h1 < spawnChance) {
        const offsetX = Math.floor(h2 * 8) + 2;
        const offsetZ = Math.floor(hash2D(cx + 5, cz - 3) * 8) + 2;
        const tx = cx * cellSize + offsetX;
        const tz = cz * cellSize + offsetZ;
        
        // Re-compute base surface info for center of tree
        const centerBiome = getBiomeInfo(tx, tz);
        if (centerBiome.isRiver || centerBiome.type === 'mountain') continue;
        const th = centerBiome.surfaceHeight;

        // Trunk check (height: 5 blocks for Oak, 6 blocks for Pine)
        const trunkHeight = biomeType === 'tundra' ? 6 : 5;
        if (gx === tx && gz === tz && gy > th && gy <= th + trunkHeight) {
          return BLOCK.WOOD;
        }

        // Leaves check
        const dx = Math.abs(gx - tx);
        const dz = Math.abs(gz - tz);
        
        if (biomeType === 'tundra') {
          // Pine tree canopy: conical/stepped shape
          const dy = gy - (th + 3); // dy = 0 to 4
          if (dx <= 2 && dz <= 2 && dy >= 0 && dy <= 4) {
            // Conical layout based on height
            if (dy === 0 && (dx > 2 || dz > 2)) continue;
            if (dy === 1 && (dx > 1 || dz > 1)) continue;
            if (dy === 2 && (dx > 2 || dz > 2)) continue;
            if (dy === 3 && (dx > 1 || dz > 1)) continue;
            if (dy === 4 && (dx > 0 || dz > 0)) continue;
            if (gx === tx && gz === tz && gy <= th + trunkHeight) continue;
            return BLOCK.LEAVES;
          }
        } else {
          // Oak canopy: 5x5x4 box
          const dy = gy - (th + 4); // dy = 0 to 3
          if (dx <= 2 && dz <= 2 && dy >= 0 && dy <= 3) {
            if (dx === 2 && dz === 2 && (dy === 0 || dy === 3)) continue; // cut corners
            if (gx === tx && gz === tz && gy <= th + trunkHeight) continue;
            return BLOCK.LEAVES;
          }
        }
      }
    }
  }
  return BLOCK.AIR;
}

// Check if a coordinate falls within a procedural village house
// Returns -1 if outside house bounding box, or the block ID if inside
function getHouseBlock(gx: number, gy: number, gz: number): number {
  const cellSize = 36;
  const cellX = Math.floor(gx / cellSize);
  const cellZ = Math.floor(gz / cellSize);

  // Check 3x3 grid of cells
  for (let cx = cellX - 1; cx <= cellX + 1; cx++) {
    for (let cz = cellZ - 1; cz <= cellZ + 1; cz++) {
      const h1 = hash2D(cx * 7, cz * 13);
      
      // 25% chance to spawn a village element
      if (h1 < 0.25) {
        const h2 = hash2D(cx, cz);
        
        // Spawn house only if h2 < 0.5 (the other 50% spawns a farm plot instead!)
        if (h2 < 0.5) {
          const h3 = hash2D(cz, cx);
          const hx = cx * cellSize + Math.floor(h2 * 16) + 8;
          const hz = cz * cellSize + Math.floor(h3 * 16) + 8;
          
          // Verify biome is Plains at structure center (no houses in mountains/rivers)
          const centerBiome = getBiomeInfo(hx + 2, hz + 2);
          if (centerBiome.type !== 'plains' || centerBiome.isRiver) continue;
          
          const hy = centerBiome.surfaceHeight;

          const dx = gx - hx;
          const dz = gz - hz;
          const dy = gy - hy;

          if (dx >= 0 && dx <= 4 && dz >= 0 && dz <= 4 && dy >= 0 && dy <= 4) {
            if (dy === 0) return BLOCK.COBBLESTONE;

            if (dy >= 1 && dy <= 3) {
              const isBorder = dx === 0 || dx === 4 || dz === 0 || dz === 4;
              if (isBorder) {
                // Doorway at front center
                if (dz === 4 && dx === 2 && (dy === 1 || dy === 2)) return BLOCK.AIR;

                // Windows at sides and back center
                if ((dx === 0 && dz === 2 && dy === 2) ||
                    (dx === 4 && dz === 2 && dy === 2) ||
                    (dz === 0 && dx === 2 && dy === 2)) {
                  return BLOCK.GLASS;
                }

                return BLOCK.WOOD;
              } else {
                return BLOCK.AIR;
              }
            }

            if (dy === 4) return BLOCK.WOOD;
          }
        }
      }
    }
  }
  return -1;
}

// Check if a coordinate falls within a procedural village crop farm
function getFarmBlock(gx: number, gy: number, gz: number): number {
  const cellSize = 36;
  const cellX = Math.floor(gx / cellSize);
  const cellZ = Math.floor(gz / cellSize);

  for (let cx = cellX - 1; cx <= cellX + 1; cx++) {
    for (let cz = cellZ - 1; cz <= cellZ + 1; cz++) {
      const h1 = hash2D(cx * 7, cz * 13);
      
      if (h1 < 0.25) {
        const h2 = hash2D(cx, cz);
        
        // Spawn farm plot if h2 >= 0.5 (50% chance in village cell)
        if (h2 >= 0.5) {
          const h3 = hash2D(cz, cx);
          const fx = cx * cellSize + Math.floor((h2 - 0.5) * 16) + 8;
          const fz = cz * cellSize + Math.floor(h3 * 16) + 8;

          // Verify biome at center is plains
          const centerBiome = getBiomeInfo(fx + 3, fz + 3);
          if (centerBiome.type !== 'plains' || centerBiome.isRiver) continue;

          const fy = centerBiome.surfaceHeight;

          const dx = gx - fx;
          const dz = gz - fz;
          const dy = gy - fy;

          // 7x7 farm layout
          if (dx >= 0 && dx <= 6 && dz >= 0 && dz <= 6 && dy >= 0 && dy <= 2) {
            // Cobblestone foundation
            if (dy === 0) return BLOCK.COBBLESTONE;

            if (dy === 1) {
              const isBorder = dx === 0 || dx === 6 || dz === 0 || dz === 6;
              if (isBorder) {
                return BLOCK.WOOD; // wood log border
              }
              // Water channel in center
              if (dx === 3) {
                return BLOCK.WATER;
              }
              // Soil
              return BLOCK.DIRT;
            }

            if (dy === 2) {
              const isBorder = dx === 0 || dx === 6 || dz === 0 || dz === 6;
              if (!isBorder && dx !== 3) {
                // 70% chance of crop green shoot
                if (hash2D(gx, gz) < 0.7) return BLOCK.LEAVES;
              }
              return BLOCK.AIR;
            }
          }
        }
      }
    }
  }
  return -1;
}

export function generateChunkData(chunkX: number, chunkZ: number, modifications: Record<string, number> = {}): Uint8Array {
  const data = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * CHUNK_HEIGHT);

  for (let x = 0; x < CHUNK_SIZE; x++) {
    for (let z = 0; z < CHUNK_SIZE; z++) {
      const globalX = chunkX * CHUNK_SIZE + x;
      const globalZ = chunkZ * CHUNK_SIZE + z;

      // Retrieve Biome details
      const biome = getBiomeInfo(globalX, globalZ);

      for (let y = 0; y < CHUNK_HEIGHT; y++) {
        const index = getBlockIndex(x, y, z);
        const modKey = `${globalX},${y},${globalZ}`;
        
        // 1. User placements/breaking modifications take total priority
        if (modifications[modKey] !== undefined) {
          data[index] = modifications[modKey];
          continue;
        }

        // 2. Village structures (houses & farms)
        const houseBlock = getHouseBlock(globalX, y, globalZ);
        if (houseBlock !== -1) {
          data[index] = houseBlock;
          continue;
        }

        const farmBlock = getFarmBlock(globalX, y, globalZ);
        if (farmBlock !== -1) {
          data[index] = farmBlock;
          continue;
        }

        // 3. Tree Spawning
        const treeBlock = getTreeBlock(globalX, y, globalZ, biome.type, biome.isRiver);
        if (treeBlock !== BLOCK.AIR) {
          data[index] = treeBlock;
          continue;
        }

        // 4. Default Procedural Biome Terrain
        if (biome.isRiver) {
          // River Carving
          if (y < 23) {
            data[index] = BLOCK.STONE;
          } else if (y === 23) {
            data[index] = BLOCK.DIRT;
          } else if (y > 23 && y <= 27) {
            data[index] = BLOCK.WATER; // Water surface is at Y = 27
          } else {
            data[index] = BLOCK.AIR;
          }
        } else if (biome.type === 'tundra') {
          // Cold Snowy Biome
          if (y < biome.surfaceHeight - 3) {
            data[index] = BLOCK.STONE;
          } else if (y < biome.surfaceHeight) {
            data[index] = BLOCK.DIRT;
          } else if (y === biome.surfaceHeight) {
            data[index] = BLOCK.SNOW; // Snow surface
          } else {
            // Freeze low water pockets
            if (y === 27) {
              data[index] = BLOCK.ICE; // Ice sheets
            } else if (y < 27) {
              data[index] = BLOCK.WATER;
            } else {
              data[index] = BLOCK.AIR;
            }
          }
        } else if (biome.type === 'mountain') {
          // Rocky Mountain peaks
          if (y < biome.surfaceHeight - 5) {
            data[index] = BLOCK.STONE;
          } else if (y < biome.surfaceHeight) {
            data[index] = y > 43 ? BLOCK.STONE : BLOCK.DIRT;
          } else if (y === biome.surfaceHeight) {
            if (y > 47) {
              data[index] = BLOCK.SNOW; // Snow caps
            } else if (y > 42) {
              data[index] = BLOCK.STONE;
            } else {
              data[index] = BLOCK.GRASS;
            }
          } else {
            data[index] = BLOCK.AIR;
          }
        } else {
          // Standard Plains
          if (y < biome.surfaceHeight - 3) {
            data[index] = BLOCK.STONE;
          } else if (y < biome.surfaceHeight) {
            data[index] = BLOCK.DIRT;
          } else if (y === biome.surfaceHeight) {
            data[index] = BLOCK.GRASS;
          } else {
            // Standard small lakes
            if (y <= 27) {
              data[index] = BLOCK.WATER;
            } else {
              data[index] = BLOCK.AIR;
            }
          }
        }
      }
    }
  }

  return data;
}
