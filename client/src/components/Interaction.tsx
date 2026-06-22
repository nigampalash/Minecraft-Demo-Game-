import { useThree } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import { useEffect } from 'react';
import * as THREE from 'three';
import { useStore } from '../store/useStore';
import { useWorldStore } from '../store/useWorldStore';
import { BLOCK } from '../game/constants';
import { useMobStore } from '../store/useMobStore';
import { spawnBreakParticles, spawnCombatParticles } from '../game/particles';

export const Interaction = () => {
  const { camera } = useThree();
  const { rapier, world } = useRapier();
  const { activeSlot, hotbar } = useStore();

  const getBlockColor = (x: number, y: number, z: number): string => {
    const key = `${x},${y},${z}`;
    const modBlock = useWorldStore.getState().modifications[key];
    const blockId = modBlock !== undefined ? modBlock : (y >= 30 ? BLOCK.GRASS : y >= 27 ? BLOCK.DIRT : BLOCK.STONE);
    
    switch (blockId) {
      case BLOCK.DIRT: return '#8B4513';
      case BLOCK.GRASS: return '#228B22';
      case BLOCK.STONE: return '#808080';
      case BLOCK.WOOD: return '#A0522D';
      case BLOCK.LEAVES: return '#006400';
      case BLOCK.GLASS: return '#E0F7FA';
      case BLOCK.COBBLESTONE: return '#616161';
      default: return '#808080';
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'F5') {
        e.preventDefault();
        const modes: ('FIRST_PERSON' | 'THIRD_PERSON_BACK' | 'THIRD_PERSON_FRONT')[] = [
          'FIRST_PERSON',
          'THIRD_PERSON_BACK',
          'THIRD_PERSON_FRONT'
        ];
        const currentIndex = modes.indexOf(useStore.getState().cameraMode);
        const nextIndex = (currentIndex + 1) % modes.length;
        useStore.getState().setCameraMode(modes[nextIndex]);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleMouseClick = (e: MouseEvent) => {
      if (document.pointerLockElement !== document.body) return;

      // 1. Intercept eating right-clicks anywhere (sky or blocks)
      if (e.button === 2) {
        const blockToPlace = hotbar[activeSlot];
        if (blockToPlace === BLOCK.PORKCHOP || blockToPlace === BLOCK.ROTTEN_FLESH) {
          const hungerRestore = blockToPlace === BLOCK.PORKCHOP ? 4 : 2;
          const healthRestore = blockToPlace === BLOCK.PORKCHOP ? 1 : 0;
          
          const dir = new THREE.Vector3();
          camera.getWorldDirection(dir);
          const particlePos = new THREE.Vector3()
            .copy(camera.position)
            .addScaledVector(dir, 0.4);
            
          const crumbsColor = blockToPlace === BLOCK.PORKCHOP ? '#FF7F7F' : '#5C4033';
          spawnBreakParticles(particlePos.x, particlePos.y, particlePos.z, crumbsColor);
          
          useStore.getState().consumeFood(activeSlot, hungerRestore, healthRestore);
          return;
        }
      }

      // 2. Raycasting for block actions / combat
      const origin = camera.position;
      const direction = new THREE.Vector3();
      camera.getWorldDirection(direction);

      const ray = new rapier.Ray(origin, direction);
      // Max reach 5 blocks
      const hit = world.castRayAndGetNormal(ray, 5, true) as any; 

      if (hit) {
        const point = ray.pointAt(hit.toi);
        const normal = hit.normal;
        const collider = hit.collider;
        const parentBody = collider.parent ? collider.parent() : null;
        const userData = parentBody ? parentBody.userData : null;

        if (e.button === 0) {
          // Attack mob if hit
          if (userData && userData.type === 'mob') {
            useMobStore.getState().damageMob(userData.id, 2);
            spawnCombatParticles(point.x, point.y, point.z);
          } else {
            // Break block
            const x = Math.floor(point.x - normal.x * 0.1);
            const y = Math.floor(point.y - normal.y * 0.1);
            const z = Math.floor(point.z - normal.z * 0.1);
            
            const color = getBlockColor(x, y, z);
            spawnBreakParticles(x + 0.5, y + 0.5, z + 0.5, color);
            
            useWorldStore.getState().setBlock(x, y, z, BLOCK.AIR);
          }
        } else if (e.button === 2) {
          // Place block - prevent placing block inside a mob
          if (userData && userData.type === 'mob') return;

          const blockToPlace = hotbar[activeSlot];
          if (blockToPlace === 0) return; // AIR

          const x = Math.floor(point.x + normal.x * 0.1);
          const y = Math.floor(point.y + normal.y * 0.1);
          const z = Math.floor(point.z + normal.z * 0.1);
          useWorldStore.getState().setBlock(x, y, z, blockToPlace);
        }
      }
    };

    document.addEventListener('mousedown', handleMouseClick);
    return () => document.removeEventListener('mousedown', handleMouseClick);
  }, [camera, world, rapier, activeSlot, hotbar]);

  return null;
};
