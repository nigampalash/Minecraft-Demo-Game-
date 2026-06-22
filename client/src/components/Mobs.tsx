import { useEffect } from 'react';
import { useMobStore } from '../store/useMobStore';
import { Mob } from './Mob';
import { DroppedItem } from './DroppedItem';

export const Mobs = () => {
  const { mobs, drops, spawnMob } = useMobStore();

  useEffect(() => {
    // 1. Initial Mob Spawn
    const initialMobs = [
      { type: 'pig' as const, pos: [-10, 40, -10] as [number, number, number] },
      { type: 'pig' as const, pos: [8, 40, -12] as [number, number, number] },
      { type: 'pig' as const, pos: [-12, 40, 15] as [number, number, number] },
      
      { type: 'zombie' as const, pos: [12, 40, -18] as [number, number, number] },
      { type: 'zombie' as const, pos: [-15, 40, -8] as [number, number, number] },
      { type: 'zombie' as const, pos: [18, 40, 12] as [number, number, number] },
      
      { type: 'golem' as const, pos: [5, 40, 5] as [number, number, number] },
      { type: 'golem' as const, pos: [-5, 40, -5] as [number, number, number] },

      { type: 'villager' as const, pos: [3, 40, 3] as [number, number, number] },
      { type: 'villager' as const, pos: [-6, 40, 8] as [number, number, number] },
      { type: 'villager' as const, pos: [8, 40, -4] as [number, number, number] },

      { type: 'fish' as const, pos: [10, 25, 10] as [number, number, number] },
      { type: 'fish' as const, pos: [-10, 25, -10] as [number, number, number] },
      { type: 'fish' as const, pos: [0, 25, 15] as [number, number, number] },
      { type: 'fish' as const, pos: [-15, 25, 5] as [number, number, number] },
    ];

    initialMobs.forEach((m) => {
      spawnMob(m.type, m.pos);
    });

    // 2. Periodic spawning logic
    const interval = setInterval(() => {
      const currentMobs = useMobStore.getState().mobs;
      const golemsCount = currentMobs.filter((m) => m.type === 'golem').length;
      const villagersCount = currentMobs.filter((m) => m.type === 'villager').length;
      const fishCount = currentMobs.filter((m) => m.type === 'fish').length;

      if (golemsCount < 2) {
        const x = Math.random() * 20 - 10;
        const z = Math.random() * 20 - 10;
        spawnMob('golem', [x, 40, z]);
      } else if (villagersCount < 3) {
        const x = Math.random() * 20 - 10;
        const z = Math.random() * 20 - 10;
        spawnMob('villager', [x, 40, z]);
      } else if (fishCount < 4) {
        const x = Math.random() * 30 - 15;
        const z = Math.random() * 30 - 15;
        spawnMob('fish', [x, 25, z]);
      } else if (currentMobs.length < 25) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 15 + Math.random() * 15;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        
        const rand = Math.random();
        const type = 
          rand < 0.4 ? ('pig' as const) : 
          rand < 0.7 ? ('zombie' as const) : 
          rand < 0.85 ? ('villager' as const) : 
          rand < 0.95 ? ('fish' as const) : 
          ('golem' as const);
        
        const spawnY = type === 'fish' ? 25 : 40;
        spawnMob(type, [x, spawnY, z]);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [spawnMob]);

  return (
    <group>
      {/* Render all Mobs */}
      {mobs.map((mob) => (
        <Mob
          key={mob.id}
          id={mob.id}
          type={mob.type}
          initialPosition={mob.position}
          health={mob.health}
          maxHealth={mob.maxHealth}
          lastHurtTime={mob.lastHurtTime}
        />
      ))}

      {/* Render all Dropped Items */}
      {drops.map((drop) => (
        <DroppedItem
          key={drop.id}
          id={drop.id}
          type={drop.type}
          position={drop.position}
        />
      ))}
    </group>
  );
};
