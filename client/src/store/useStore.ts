import { create } from 'zustand';
import { BLOCK } from '../game/constants';

export type CameraMode = 'FIRST_PERSON' | 'THIRD_PERSON_BACK' | 'THIRD_PERSON_FRONT';

interface InventoryState {
  activeSlot: number;
  hotbar: number[];
  health: number;
  hunger: number;
  isDead: boolean;
  cameraMode: CameraMode;
  setActiveSlot: (slot: number) => void;
  setHotbarItem: (slot: number, blockId: number) => void;
  setHealth: (health: number) => void;
  setHunger: (hunger: number) => void;
  setIsDead: (isDead: boolean) => void;
  setCameraMode: (mode: CameraMode) => void;
  consumeFood: (slot: number, hungerRestore: number, healthRestore: number) => void;
  respawnPlayer: () => void;
}

export const useStore = create<InventoryState>((set) => ({
  activeSlot: 0,
  hotbar: [
    BLOCK.DIRT,
    BLOCK.GRASS,
    BLOCK.STONE,
    BLOCK.WOOD,
    BLOCK.LEAVES,
    BLOCK.GLASS,
    BLOCK.COBBLESTONE,
    BLOCK.SNOW,
    BLOCK.ICE,
  ],
  health: 10,
  hunger: 10,
  isDead: false,
  cameraMode: 'FIRST_PERSON',

  setActiveSlot: (slot) => set({ activeSlot: slot }),
  
  setHotbarItem: (slot, blockId) =>
    set((state) => {
      const newHotbar = [...state.hotbar];
      newHotbar[slot] = blockId;
      return { hotbar: newHotbar };
    }),
    
  setHealth: (health) => set({ health }),
  setHunger: (hunger) => set({ hunger }),
  setIsDead: (isDead) => set({ isDead }),
  setCameraMode: (mode) => set({ cameraMode: mode }),

  consumeFood: (slot, hungerRestore, healthRestore) =>
    set((state) => {
      const newHotbar = [...state.hotbar];
      newHotbar[slot] = BLOCK.AIR; // Remove food from hand

      const newHunger = Math.min(10, state.hunger + hungerRestore);
      const newHealth = Math.min(10, state.health + healthRestore);

      return {
        hotbar: newHotbar,
        hunger: newHunger,
        health: newHealth,
      };
    }),

  respawnPlayer: () =>
    set({
      health: 10,
      hunger: 10,
      isDead: true, // Will be set to false after a timeout in HUD/Player
    }),
}));
