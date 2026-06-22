import { useFrame, useThree } from '@react-three/fiber';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import { useRef } from 'react';
import { Vector3 } from 'three';
import { useKeyboard } from '../hooks/useKeyboard';
import { useStore } from '../store/useStore';
import { PlayerModel } from './PlayerModel';

const SPEED = 5;
const JUMP_FORCE = 5;

export const Player = () => {
  const { moveBackward, moveForward, moveRight, moveLeft, jump } = useKeyboard();
  const { cameraMode } = useStore();
  const { camera } = useThree();
  const rigidBody = useRef<RapierRigidBody>(null);
  const velocityRef = useRef<[number, number, number]>([0, 0, 0]);
  const tickTimerRef = useRef(0);
  const movementAccumulatorRef = useRef(0);

  useFrame((_, delta) => {
    if (!rigidBody.current) return;

    const currentVelocity = rigidBody.current.linvel();
    velocityRef.current = [currentVelocity.x, currentVelocity.y, currentVelocity.z];

    const translation = rigidBody.current.translation();
    
    // Teleport back to spawn if player falls into the void (Y < -10)
    if (translation.y < -10) {
      rigidBody.current.setTranslation({ x: 0, y: 40, z: 0 }, true);
      rigidBody.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }

    // --- Survival Mechanics Loop ---
    const { health, hunger, setHealth, setHunger, respawnPlayer } = useStore.getState();

    // 1. Death detection
    if (health <= 0) {
      rigidBody.current.setTranslation({ x: 0, y: 40, z: 0 }, true);
      rigidBody.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      respawnPlayer();
      return;
    }

    // 2. Hunger decay from walking/movement
    const speedSq = currentVelocity.x * currentVelocity.x + currentVelocity.z * currentVelocity.z;
    if (speedSq > 0.2) {
      movementAccumulatorRef.current += delta;
      if (movementAccumulatorRef.current > 35) { // decay 1 hunger point every 35s of active running
        movementAccumulatorRef.current = 0;
        setHunger(Math.max(0, hunger - 1));
      }
    }

    // 3. Stats update tick (every 4 seconds)
    tickTimerRef.current += delta;
    if (tickTimerRef.current >= 4.0) {
      tickTimerRef.current = 0;
      
      // Natural Health Regeneration (requires food level >= 8)
      if (hunger >= 8 && health < 10) {
        setHealth(Math.min(10, health + 1));
      }
      
      // Starvation damage (food level is 0)
      if (hunger === 0) {
        setHealth(Math.max(0, health - 1));
      }
    }
    
    // Setup camera based on mode
    if (cameraMode === 'FIRST_PERSON') {
      camera.position.set(translation.x, translation.y + 0.8, translation.z);
      // Let PointerLockControls handle rotation
    } else if (cameraMode === 'THIRD_PERSON_BACK') {
      // Calculate a position behind the player based on camera rotation
      const offset = new Vector3(0, 0, 4); // 4 units back
      offset.applyEuler(camera.rotation);
      camera.position.set(translation.x + offset.x, translation.y + 1.5 + offset.y, translation.z + offset.z);
    } else if (cameraMode === 'THIRD_PERSON_FRONT') {
      // Calculate a position in front of the player
      const offset = new Vector3(0, 0, -4); // 4 units forward
      offset.applyEuler(camera.rotation);
      camera.position.set(translation.x + offset.x, translation.y + 1.5 + offset.y, translation.z + offset.z);
    }

    // Handle movement
    const direction = new Vector3();
    const frontVector = new Vector3(
      0,
      0,
      (moveBackward ? 1 : 0) - (moveForward ? 1 : 0)
    );
    const sideVector = new Vector3(
      (moveLeft ? 1 : 0) - (moveRight ? 1 : 0),
      0,
      0
    );

    direction
      .subVectors(frontVector, sideVector)
      .normalize()
      .multiplyScalar(SPEED)
      .applyEuler(camera.rotation);


    // Preserve Y velocity for falling/jumping, apply X/Z for movement
    rigidBody.current.setLinvel(
      { x: direction.x, y: currentVelocity.y, z: direction.z },
      true
    );

    // Jumping (Simple check for vertical velocity near 0 to avoid double jumps)
    if (jump && Math.abs(currentVelocity.y) < 0.05) {
      rigidBody.current.setLinvel(
        { x: currentVelocity.x, y: JUMP_FORCE, z: currentVelocity.z },
        true
      );
    }
  });

  return (
    <>
      <RigidBody
        ref={rigidBody}
        colliders="ball"
        mass={1}
        type="dynamic"
        position={[0, 50, 0]}
        enabledRotations={[false, false, false]} // Don't let the player sphere roll around
      >
        {cameraMode !== 'FIRST_PERSON' && (
          <group rotation-y={camera.rotation.y + Math.PI}>
            <PlayerModel velocity={velocityRef} />
          </group>
        )}
        <mesh>
          <sphereGeometry args={[1]} />
          <meshStandardMaterial transparent opacity={0} />
        </mesh>
      </RigidBody>
    </>
  );
};
