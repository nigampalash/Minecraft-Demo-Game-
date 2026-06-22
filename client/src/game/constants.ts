export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64; // Max height for now to keep it manageable
export const RENDER_DISTANCE = 3; // Number of chunks in each direction

export const BLOCK = {
  AIR: 0,
  DIRT: 1,
  GRASS: 2,
  STONE: 3,
  WOOD: 4,
  LEAVES: 5,
  PORKCHOP: 6,
  ROTTEN_FLESH: 7,
  GLASS: 8,
  COBBLESTONE: 9,
  IRON_INGOT: 10,
  SNOW: 11,
  ICE: 12,
  WATER: 13,
  FISH: 14,
};

// Texture Atlas coordinates (assuming a 16x16 grid on a 256x256 image, so each texture is 16x16 pixels)
// Format: [row, col]
export const BLOCK_FACES = {
  [BLOCK.DIRT]: { all: [0, 0] },
  [BLOCK.GRASS]: { top: [0, 1], bottom: [0, 0], side: [0, 2] },
  [BLOCK.STONE]: { all: [0, 3] },
  [BLOCK.WOOD]: { top: [0, 5], bottom: [0, 5], side: [0, 4] },
  [BLOCK.LEAVES]: { all: [0, 6] },
  [BLOCK.GLASS]: { all: [0, 7] },
  [BLOCK.COBBLESTONE]: { all: [0, 8] },
  [BLOCK.SNOW]: { all: [0, 9] },
  [BLOCK.ICE]: { all: [0, 10] },
  [BLOCK.WATER]: { all: [0, 11] },
};
