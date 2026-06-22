import { create } from 'zustand';

interface WorldState {
  // Key format: "x,y,z"
  modifications: Record<string, number>;
  lastModifiedChunk: string | null;
  setBlock: (x: number, y: number, z: number, blockId: number) => void;
  getModificationsForChunk: (chunkX: number, chunkZ: number) => Record<string, number>;
}

export const useWorldStore = create<WorldState>((set, get) => ({
  modifications: {},
  lastModifiedChunk: null,
  setBlock: (x, y, z, blockId) =>
    set((state) => {
      const chunkX = Math.floor(x / 16); // Hardcoded 16 for now
      const chunkZ = Math.floor(z / 16);
      return {
        modifications: {
          ...state.modifications,
          [`${x},${y},${z}`]: blockId,
        },
        lastModifiedChunk: `${chunkX},${chunkZ}`,
      };
    }),
  getModificationsForChunk: (_chunkX, _chunkZ) => {
    // In a real optimized scenario, we'd partition modifications by chunk
    // For now, we'll just pass all or filter them
    const mods = get().modifications;
    // optimization: only return mods for this chunk (16x16)
    // Actually passing all is okay for small scale, but filtering is better.
    // We will let TerrainGenerator handle the filtering since it knows CHUNK_SIZE
    return mods;
  }
}));
