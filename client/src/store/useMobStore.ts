import { create } from 'zustand';
import { BLOCK } from '../game/constants';
import { useStore } from './useStore';

export interface MobData {
  id: string;
  type: 'pig' | 'zombie' | 'golem' | 'villager' | 'fish';
  position: [number, number, number];
  health: number;
  maxHealth: number;
  lastHurtTime: number; // For red hurt flash effect
}

export interface DropData {
  id: string;
  type: 'porkchop' | 'rotten_flesh' | 'iron_ingot' | 'fish';
  position: [number, number, number];
}

interface MobStore {
  mobs: MobData[];
  drops: DropData[];
  spawnMob: (type: 'pig' | 'zombie' | 'golem' | 'villager' | 'fish', position: [number, number, number]) => void;
  damageMob: (id: string, amount: number) => void;
  killMob: (id: string) => void;
  spawnDrop: (type: 'porkchop' | 'rotten_flesh' | 'iron_ingot' | 'fish', position: [number, number, number]) => void;
  collectDrop: (id: string) => void;
  updateMobPosition: (id: string, position: [number, number, number]) => void;
}

export const useMobStore = create<MobStore>((set) => ({
  mobs: [],
  drops: [],

  spawnMob: (type, position) =>
    set((state) => {
      // Limit total mobs to 40 for biome expansions
      if (state.mobs.length >= 40) return {};
      
      let maxHealth = 5;
      if (type === 'zombie') maxHealth = 12;
      else if (type === 'golem') maxHealth = 35;
      else if (type === 'villager') maxHealth = 15;
      else if (type === 'fish') maxHealth = 3;

      return {
        mobs: [
          ...state.mobs,
          {
            id: Math.random().toString(36).substring(2, 9),
            type,
            position,
            health: maxHealth,
            maxHealth,
            lastHurtTime: 0,
          },
        ],
      };
    }),

  damageMob: (id, amount) =>
    set((state) => {
      const mob = state.mobs.find((m) => m.id === id);
      if (!mob) return {};

      const newHealth = mob.health - amount;
      if (newHealth <= 0) {
        let dropType: 'porkchop' | 'rotten_flesh' | 'iron_ingot' | 'fish' = 'porkchop';
        if (mob.type === 'zombie') dropType = 'rotten_flesh';
        else if (mob.type === 'golem') dropType = 'iron_ingot';
        else if (mob.type === 'fish') dropType = 'fish';
        else if (mob.type === 'villager') dropType = Math.random() < 0.2 ? 'iron_ingot' : 'porkchop';

        setTimeout(() => {
          useMobStore.getState().spawnDrop(dropType, mob.position);
        }, 50);

        return {
          mobs: state.mobs.filter((m) => m.id !== id),
        };
      }

      return {
        mobs: state.mobs.map((m) =>
          m.id === id ? { ...m, health: newHealth, lastHurtTime: Date.now() } : m
        ),
      };
    }),

  killMob: (id) =>
    set((state) => {
      const mob = state.mobs.find((m) => m.id === id);
      if (!mob) return {};
      
      let dropType: 'porkchop' | 'rotten_flesh' | 'iron_ingot' | 'fish' = 'porkchop';
      if (mob.type === 'zombie') dropType = 'rotten_flesh';
      else if (mob.type === 'golem') dropType = 'iron_ingot';
      else if (mob.type === 'fish') dropType = 'fish';
      else if (mob.type === 'villager') dropType = Math.random() < 0.2 ? 'iron_ingot' : 'porkchop';

      setTimeout(() => {
        useMobStore.getState().spawnDrop(dropType, mob.position);
      }, 50);
      return {
        mobs: state.mobs.filter((m) => m.id !== id),
      };
    }),

  spawnDrop: (type, position) =>
    set((state) => ({
      drops: [
        ...state.drops,
        {
          id: Math.random().toString(36).substring(2, 9),
          type,
          position: [position[0], position[1] + 0.5, position[2]],
        },
      ],
    })),

  collectDrop: (id) =>
    set((state) => {
      const drop = state.drops.find((d) => d.id === id);
      if (!drop) return {};

      const blockId = 
        drop.type === 'porkchop' ? BLOCK.PORKCHOP : 
        drop.type === 'rotten_flesh' ? BLOCK.ROTTEN_FLESH : 
        drop.type === 'iron_ingot' ? BLOCK.IRON_INGOT : 
        BLOCK.FISH;
        
      const hotbar = useStore.getState().hotbar;
      
      let slotIdx = hotbar.indexOf(blockId);
      if (slotIdx === -1) {
        slotIdx = hotbar.indexOf(BLOCK.AIR);
      }

      if (slotIdx !== -1) {
        useStore.getState().setHotbarItem(slotIdx, blockId);
      }

      return {
        drops: state.drops.filter((d) => d.id !== id),
      };
    }),

  updateMobPosition: (id, position) =>
    set((state) => ({
      mobs: state.mobs.map((m) => (m.id === id ? { ...m, position } : m)),
    })),
}));
