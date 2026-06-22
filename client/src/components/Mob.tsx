import { useFrame, useThree } from '@react-three/fiber';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMobStore } from '../store/useMobStore';
import { useStore } from '../store/useStore';
import { spawnCombatParticles } from '../game/particles';

interface MobProps {
  id: string;
  type: 'pig' | 'zombie' | 'golem' | 'villager' | 'fish';
  initialPosition: [number, number, number];
  health: number;
  maxHealth: number;
  lastHurtTime: number;
}

export const Mob = ({ id, type, initialPosition, health, lastHurtTime }: MobProps) => {
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const { camera } = useThree();
  const [isHurt, setIsHurt] = useState(false);
  const prevHealth = useRef(health);

  // AI State
  const decisionTimer = useRef(0);
  const wanderDir = useRef(new THREE.Vector3());
  const isMoving = useRef(false);
  
  // Golem specific AI
  const isAngryAtPlayer = useRef(false);
  const attackCooldown = useRef(0);
  const attackStartTime = useRef(0);
  const isAttacking = useRef(false);

  // Animation Refs
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftLegBackRef = useRef<THREE.Mesh>(null);
  const rightLegBackRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  
  // Fish Refs
  const fishTailRef = useRef<THREE.Mesh>(null);
  const fishGroupRef = useRef<THREE.Group>(null);

  // Red hurt flash & damage knockback physics
  useEffect(() => {
    if (lastHurtTime > 0) {
      setIsHurt(true);
      const timer = setTimeout(() => setIsHurt(false), 250);
      
      // Apply pop knockback (unless fish)
      if (rigidBodyRef.current && health < prevHealth.current) {
        const angle = Math.random() * Math.PI * 2;
        const pushUp = type === 'fish' ? 2.0 : 6.0;
        rigidBodyRef.current.setLinvel(
          {
            x: Math.cos(angle) * 3.5,
            y: pushUp,
            z: Math.sin(angle) * 3.5,
          },
          true
        );

        if (type === 'golem') {
          isAngryAtPlayer.current = true;
        }
      }
      prevHealth.current = health;
      return () => clearTimeout(timer);
    }
  }, [lastHurtTime, health, type]);

  useFrame((state, delta) => {
    if (!rigidBodyRef.current) return;

    const currentPos = rigidBodyRef.current.translation();
    const vel = rigidBodyRef.current.linvel();
    const time = state.clock.getElapsedTime();

    // Sync position back to store
    useMobStore.getState().updateMobPosition(id, [currentPos.x, currentPos.y, currentPos.z]);

    // Check if Golem attacking
    if (attackCooldown.current > 0) {
      attackCooldown.current -= delta;
    }

    // AI Check
    decisionTimer.current += delta;
    
    const playerPos = camera.position;
    const distanceToPlayer = Math.hypot(playerPos.x - currentPos.x, playerPos.z - currentPos.z);
    
    // Find closest Zombie (for Golem) or closest Zombie (for Villager flee)
    let closestZombieId = '';
    let closestZombieDist = 999;
    let closestZombiePos = new THREE.Vector3();

    const isGolem = type === 'golem';
    const isVillager = type === 'villager';
    const isFish = type === 'fish';

    if (isGolem || isVillager) {
      const activeMobs = useMobStore.getState().mobs;
      activeMobs.forEach((m) => {
        if (m.type === 'zombie') {
          const dist = Math.hypot(m.position[0] - currentPos.x, m.position[2] - currentPos.z);
          if (dist < closestZombieDist) {
            closestZombieDist = dist;
            closestZombieId = m.id;
            closestZombiePos.set(m.position[0], m.position[1], m.position[2]);
          }
        }
      });
    }

    // Fish Environment Check: Water level is Y <= 27
    const inWater = isFish && currentPos.y <= 27.2;

    if (decisionTimer.current > 0.6) {
      decisionTimer.current = 0;

      if (type === 'zombie' && distanceToPlayer < 16) {
        // Zombie Chasing Player
        isMoving.current = true;
        wanderDir.current.set(playerPos.x - currentPos.x, 0, playerPos.z - currentPos.z).normalize();
      } else if (isGolem && isAngryAtPlayer.current && distanceToPlayer < 16) {
        // Golem Angry at Player
        isMoving.current = true;
        wanderDir.current.set(playerPos.x - currentPos.x, 0, playerPos.z - currentPos.z).normalize();
      } else if (isGolem && closestZombieDist < 16) {
        // Golem Chasing Zombie
        isMoving.current = true;
        wanderDir.current.set(closestZombiePos.x - currentPos.x, 0, closestZombiePos.z - currentPos.z).normalize();
      } else if (isVillager && closestZombieDist < 10) {
        // Villager fleeing Zombie!
        isMoving.current = true;
        // Run in opposite direction
        wanderDir.current.set(currentPos.x - closestZombiePos.x, 0, currentPos.z - closestZombiePos.z).normalize();
      } else if (isFish) {
        if (inWater) {
          // Fish swimming around
          isMoving.current = true;
          const angle = Math.random() * Math.PI * 2;
          // Random swim up/down direction
          let swimUp = (Math.random() - 0.5) * 0.8;
          if (currentPos.y < 23) swimUp = 0.5; // Swim up if too low
          if (currentPos.y > 27) swimUp = -0.5; // Swim down if near surface
          wanderDir.current.set(Math.cos(angle), swimUp, Math.sin(angle));
        } else {
          // Fish flopping on land!
          isMoving.current = false;
          // Apply a flopping jump impulse
          rigidBodyRef.current.setLinvel(
            {
              x: (Math.random() - 0.5) * 2.5,
              y: 4.5,
              z: (Math.random() - 0.5) * 2.5,
            },
            true
          );
        }
      } else {
        // Normal wandering
        const rand = Math.random();
        if (rand < 0.25) {
          isMoving.current = false;
          wanderDir.current.set(0, 0, 0);
        } else {
          isMoving.current = true;
          const angle = Math.random() * Math.PI * 2;
          wanderDir.current.set(Math.cos(angle), 0, Math.sin(angle));
        }
      }
    }

    // Golem Attack Trigger
    if (isGolem && attackCooldown.current <= 0) {
      if (isAngryAtPlayer.current && distanceToPlayer < 2.2) {
        attackCooldown.current = 1.2;
        attackStartTime.current = time;
        isAttacking.current = true;
        const currentHealth = useStore.getState().health;
        useStore.getState().setHealth(Math.max(0, currentHealth - 2));
        spawnCombatParticles(playerPos.x, playerPos.y, playerPos.z);
      } else if (closestZombieDist < 2.2 && closestZombieId) {
        attackCooldown.current = 1.0;
        attackStartTime.current = time;
        isAttacking.current = true;
        useMobStore.getState().damageMob(closestZombieId, 4);
        spawnCombatParticles(closestZombiePos.x, closestZombiePos.y, closestZombiePos.z);
      }
    }

    // Physics movement application
    if (isFish) {
      if (inWater) {
        // Disable gravity in water
        rigidBodyRef.current.setGravityScale(0, true);
        const swimSpeed = 1.2;
        
        // Face moving direction (including pitch rotation for swimming up/down)
        const yaw = Math.atan2(wanderDir.current.x, wanderDir.current.z);
        rigidBodyRef.current.setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), true);

        rigidBodyRef.current.setLinvel(
          {
            x: wanderDir.current.x * swimSpeed,
            y: wanderDir.current.y * swimSpeed,
            z: wanderDir.current.z * swimSpeed,
          },
          true
        );
      } else {
        // Re-enable gravity on land so they fall
        rigidBodyRef.current.setGravityScale(1.0, true);
      }
    } else {
      let speed = 1.5;
      if (type === 'zombie' && distanceToPlayer < 16) speed = 2.8;
      else if (isGolem && (isAngryAtPlayer.current || closestZombieDist < 16)) speed = 3.2;
      else if (isVillager && closestZombieDist < 10) speed = 3.6; // Sprint fleeing!

      if (isMoving.current) {
        const angle = Math.atan2(wanderDir.current.x, wanderDir.current.z);
        rigidBodyRef.current.setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), true);

        rigidBodyRef.current.setLinvel(
          { x: wanderDir.current.x * speed, y: vel.y, z: wanderDir.current.z * speed },
          true
        );

        // Jump if hitting an obstacle
        const currentSpeedSq = vel.x * vel.x + vel.z * vel.z;
        if (currentSpeedSq < 0.1 && Math.abs(vel.y) < 0.01) {
          rigidBodyRef.current.setLinvel({ x: vel.x, y: 5.5, z: vel.z }, true);
        }
      } else {
        rigidBodyRef.current.setLinvel({ x: vel.x * 0.8, y: vel.y, z: vel.z * 0.8 }, true);
      }
    }

    // Attack anim reset
    if (isAttacking.current && time - attackStartTime.current > 0.5) {
      isAttacking.current = false;
    }

    // Limb Animations
    const movingSpeed = Math.hypot(vel.x, vel.z);
    
    if (isFish) {
      // Fish tail fin wiggle
      if (fishTailRef.current) {
        const wiggleFreq = inWater ? 14 : 25; // Wiggle rapidly when out of water flopping
        fishTailRef.current.rotation.y = Math.sin(time * wiggleFreq) * 0.45;
      }
      if (fishGroupRef.current) {
        fishGroupRef.current.rotation.z = inWater ? 0 : Math.PI * 0.4;
      }
    } else if (isAttacking.current) {
      // Golem dual arm swing
      const attackProgress = (time - attackStartTime.current) / 0.5;
      const angle = Math.sin(attackProgress * Math.PI) * -1.2;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -Math.PI / 2 + angle;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.PI / 2 + angle;
    } else if (movingSpeed > 0.2) {
      const swingFreq = type === 'pig' ? 8 : 10;
      const swingAmp = 0.55;
      const swing = Math.sin(time * swingFreq) * swingAmp;
      
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      
      if (leftLegBackRef.current) leftLegBackRef.current.rotation.x = -swing;
      if (rightLegBackRef.current) rightLegBackRef.current.rotation.x = swing;

      if (type === 'zombie') {
        if (leftArmRef.current) leftArmRef.current.rotation.x = -Math.PI / 2 + Math.sin(time * 3) * 0.05;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.PI / 2 + Math.sin(time * 3 + Math.PI) * 0.05;
      } else if (isGolem) {
        if (leftArmRef.current) leftArmRef.current.rotation.x = swing * 0.5;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -swing * 0.5;
      }
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
      if (leftLegBackRef.current) leftLegBackRef.current.rotation.x = 0;
      if (rightLegBackRef.current) rightLegBackRef.current.rotation.x = 0;
      
      if (type === 'zombie') {
        if (leftArmRef.current) leftArmRef.current.rotation.x = -Math.PI / 2;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.PI / 2;
      } else if (isGolem) {
        if (leftArmRef.current) leftArmRef.current.rotation.x = 0;
        if (rightArmRef.current) rightArmRef.current.rotation.x = 0;
      }
    }
  });

  const hurtColor = isHurt ? '#ff4d4d' : undefined;

  return (
    <RigidBody
      ref={rigidBodyRef}
      position={initialPosition}
      type="dynamic"
      colliders="cuboid"
      enabledRotations={type === 'fish' ? [false, true, true] : [false, true, false]} // Fish rotates on side when flopping
      userData={{ type: 'mob', id }}
      mass={type === 'golem' ? 5.0 : type === 'fish' ? 0.3 : 2.0}
    >
      {type === 'pig' ? (
        /* PIG Model */
        <group>
          <mesh castShadow receiveShadow position={[0, 0.4, 0]}>
            <boxGeometry args={[0.9, 0.6, 1.2]} />
            <meshStandardMaterial color={hurtColor || '#FFC0CB'} roughness={0.8} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.7, 0.6]}>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
            <meshStandardMaterial color={hurtColor || '#FFB6C1'} roughness={0.8} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.6, 0.9]}>
            <boxGeometry args={[0.25, 0.15, 0.15]} />
            <meshStandardMaterial color={hurtColor || '#FF69B4'} roughness={0.8} />
          </mesh>
          <mesh ref={leftLegRef} castShadow receiveShadow position={[-0.3, 0.05, 0.35]}>
            <boxGeometry args={[0.2, 0.4, 0.2]} />
            <meshStandardMaterial color={hurtColor || '#FFB6C1'} roughness={0.8} />
          </mesh>
          <mesh ref={rightLegRef} castShadow receiveShadow position={[0.3, 0.05, 0.35]}>
            <boxGeometry args={[0.2, 0.4, 0.2]} />
            <meshStandardMaterial color={hurtColor || '#FFB6C1'} roughness={0.8} />
          </mesh>
          <mesh ref={leftLegBackRef} castShadow receiveShadow position={[-0.3, 0.05, -0.35]}>
            <boxGeometry args={[0.2, 0.4, 0.2]} />
            <meshStandardMaterial color={hurtColor || '#FFB6C1'} roughness={0.8} />
          </mesh>
          <mesh ref={rightLegBackRef} castShadow receiveShadow position={[0.3, 0.05, -0.35]}>
            <boxGeometry args={[0.2, 0.4, 0.2]} />
            <meshStandardMaterial color={hurtColor || '#FFB6C1'} roughness={0.8} />
          </mesh>
        </group>
      ) : type === 'zombie' ? (
        /* ZOMBIE Model */
        <group position={[0, 0.8, 0]}>
          <mesh castShadow receiveShadow position={[0, 0.7, 0]}>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
            <meshStandardMaterial color={hurtColor || '#43A047'} roughness={0.8} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
            <boxGeometry args={[0.5, 0.6, 0.25]} />
            <meshStandardMaterial color={hurtColor || '#1E88E5'} roughness={0.8} />
          </mesh>
          <mesh ref={leftArmRef} castShadow receiveShadow position={[-0.35, 0.35, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.18, 0.5, 0.18]} />
            <meshStandardMaterial color={hurtColor || '#4CAF50'} roughness={0.8} />
          </mesh>
          <mesh ref={rightArmRef} castShadow receiveShadow position={[0.35, 0.35, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.18, 0.5, 0.18]} />
            <meshStandardMaterial color={hurtColor || '#4CAF50'} roughness={0.8} />
          </mesh>
          <mesh ref={leftLegRef} castShadow receiveShadow position={[-0.15, -0.4, 0]}>
            <boxGeometry args={[0.18, 0.6, 0.18]} />
            <meshStandardMaterial color={hurtColor || '#3949AB'} roughness={0.8} />
          </mesh>
          <mesh ref={rightLegRef} castShadow receiveShadow position={[0.15, -0.4, 0]}>
            <boxGeometry args={[0.18, 0.6, 0.18]} />
            <meshStandardMaterial color={hurtColor || '#3949AB'} roughness={0.8} />
          </mesh>
        </group>
      ) : type === 'golem' ? (
        /* IRON GOLEM Model */
        <group position={[0, 1.1, 0]}>
          <group position={[0, 0.95, 0.05]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.35, 0.4, 0.35]} />
              <meshStandardMaterial color={hurtColor || '#E0E0E0'} roughness={0.7} />
            </mesh>
            <mesh castShadow receiveShadow position={[0, -0.1, 0.2]}>
              <boxGeometry args={[0.08, 0.18, 0.1]} />
              <meshStandardMaterial color={hurtColor || '#B0BEC5'} roughness={0.7} />
            </mesh>
          </group>
          <mesh castShadow receiveShadow position={[0, 0.35, 0]}>
            <boxGeometry args={[0.9, 0.8, 0.5]} />
            <meshStandardMaterial color={hurtColor || '#CFD8DC'} roughness={0.7} />
          </mesh>
          <mesh ref={leftArmRef} castShadow receiveShadow position={[-0.55, 0.25, 0]}>
            <boxGeometry args={[0.18, 1.1, 0.18]} />
            <meshStandardMaterial color={hurtColor || '#ECEFF1'} roughness={0.7} />
          </mesh>
          <mesh ref={rightArmRef} castShadow receiveShadow position={[0.55, 0.25, 0]}>
            <boxGeometry args={[0.18, 1.1, 0.18]} />
            <meshStandardMaterial color={hurtColor || '#ECEFF1'} roughness={0.7} />
          </mesh>
          <mesh ref={leftLegRef} castShadow receiveShadow position={[-0.2, -0.6, 0]}>
            <boxGeometry args={[0.22, 1.1, 0.22]} />
            <meshStandardMaterial color={hurtColor || '#B0BEC5'} roughness={0.7} />
          </mesh>
          <mesh ref={rightLegRef} castShadow receiveShadow position={[0.2, -0.6, 0]}>
            <boxGeometry args={[0.22, 1.1, 0.22]} />
            <meshStandardMaterial color={hurtColor || '#B0BEC5'} roughness={0.7} />
          </mesh>
        </group>
      ) : type === 'villager' ? (
        /* VILLAGER Model */
        <group position={[0, 0.8, 0]}>
          {/* Head & Nose */}
          <group position={[0, 0.65, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.42, 0.42]} />
              <meshStandardMaterial color={hurtColor || '#FFCC80'} roughness={0.8} />
            </mesh>
            <mesh castShadow receiveShadow position={[0, -0.08, 0.24]}>
              <boxGeometry args={[0.08, 0.16, 0.1]} />
              <meshStandardMaterial color={hurtColor || '#E0A96D'} roughness={0.8} />
            </mesh>
          </group>
          {/* Robe Body */}
          <mesh castShadow receiveShadow position={[0, 0.1, 0]}>
            <boxGeometry args={[0.45, 0.75, 0.42]} />
            <meshStandardMaterial color={hurtColor || '#8D6E63'} roughness={0.8} />
          </mesh>
          {/* Crossed Arms */}
          <mesh castShadow receiveShadow position={[0, 0.22, 0.23]}>
            <boxGeometry args={[0.52, 0.18, 0.2]} />
            <meshStandardMaterial color={hurtColor || '#5D4037'} roughness={0.8} />
          </mesh>
          {/* Left Leg */}
          <mesh ref={leftLegRef} castShadow receiveShadow position={[-0.12, -0.4, 0]}>
            <boxGeometry args={[0.16, 0.5, 0.16]} />
            <meshStandardMaterial color={hurtColor || '#FFCC80'} roughness={0.8} />
          </mesh>
          {/* Right Leg */}
          <mesh ref={rightLegRef} castShadow receiveShadow position={[0.12, -0.4, 0]}>
            <boxGeometry args={[0.16, 0.5, 0.16]} />
            <meshStandardMaterial color={hurtColor || '#FFCC80'} roughness={0.8} />
          </mesh>
        </group>
      ) : (
        /* FISH Model */
        <group ref={fishGroupRef} position={[0, 0.1, 0]}>
          {/* Body */}
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[0.12, 0.22, 0.42]} />
            <meshStandardMaterial color={hurtColor || '#FF9800'} roughness={0.6} />
          </mesh>
          {/* Tail Fin */}
          <mesh ref={fishTailRef} castShadow position={[0, 0, -0.27]}>
            <boxGeometry args={[0.02, 0.16, 0.16]} />
            <meshStandardMaterial color={hurtColor || '#FFEB3B'} roughness={0.6} />
          </mesh>
        </group>
      )}
    </RigidBody>
  );
};
