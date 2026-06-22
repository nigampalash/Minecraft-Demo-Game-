import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';

const PARTICLE_COUNT = 600;
const BOUNDS_SIZE = 30; // 30x30 block area centered on player
const VERTICAL_HEIGHT = 20;

interface WeatherParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  seed: number;
}

export const Weather = () => {
  const { camera, scene } = useThree();
  const [weather, setWeather] = useState<'clear' | 'rain' | 'snow'>('clear');
  const meshRef = useRef<THREE.InstancedMesh>(null);
  
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Initialize weather particles with randomized local coordinates relative to center
  const particles = useMemo(() => {
    const list: WeatherParticle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      list.push({
        x: (Math.random() - 0.5) * BOUNDS_SIZE,
        y: Math.random() * VERTICAL_HEIGHT,
        z: (Math.random() - 0.5) * BOUNDS_SIZE,
        speed: 1.0 + Math.random() * 0.5,
        seed: Math.random() * 100,
      });
    }
    return list;
  }, []);

  // Weather state rotation cycle (Clear, Rain, Snow)
  useEffect(() => {
    const interval = setInterval(() => {
      // 40% Clear, 30% Rain, 30% Snow
      const rand = Math.random();
      const nextWeather = rand < 0.4 ? 'clear' : rand < 0.7 ? 'rain' : 'snow';
      setWeather(nextWeather);
    }, 40000); // Change weather every 40 seconds

    return () => clearInterval(interval);
  }, []);

  // Dynamic skybox and fog coloring based on weather transitions
  useEffect(() => {
    const transitionFogAndSky = () => {
      let skyColor = '#87CEEB'; // Clear Sky
      let fogColor = '#87CEEB';
      let fogNear = 20;
      let fogFar = 100;

      if (weather === 'rain') {
        skyColor = '#4A5560'; // Dark overcast grey
        fogColor = '#4A5560';
        fogNear = 8;
        fogFar = 45; // Dense rainy fog
      } else if (weather === 'snow') {
        skyColor = '#CFD8DC'; // Soft white overcast grey
        fogColor = '#CFD8DC';
        fogNear = 12;
        fogFar = 65; // Soft snowy fog
      }

      // Smoothly set scene attributes
      scene.background = new THREE.Color(skyColor);
      if (scene.fog) {
        scene.fog.color.set(fogColor);
        (scene.fog as any).near = fogNear;
        (scene.fog as any).far = fogFar;
      }
    };

    transitionFogAndSky();
  }, [weather, scene]);

  useFrame((state, delta) => {
    if (weather === 'clear' || !meshRef.current) {
      if (meshRef.current) {
        meshRef.current.count = 0; // Draw 0 instances when clear
      }
      return;
    }

    const time = state.clock.getElapsedTime();
    const playerPos = camera.position;
    
    // Grid alignment base so particles stay anchored to camera region
    const snapX = Math.round(playerPos.x);
    const snapZ = Math.round(playerPos.z);

    const isRain = weather === 'rain';
    const fallSpeed = isRain ? 22.0 : 4.5;
    const windSpeedX = isRain ? 1.5 : 0.8;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];

      // Update particle relative height
      p.y -= fallSpeed * p.speed * delta;
      
      // Update lateral wind drifting
      if (isRain) {
        p.x += windSpeedX * delta;
      } else {
        // Snow drifts in a gentle sine wave pattern
        p.x += Math.sin(time * 1.5 + p.seed) * delta * 1.2;
        p.z += Math.cos(time * 1.2 + p.seed) * delta * 1.2;
      }

      // Boundary check & wrapping (relative to snapping player position)
      // Horizontal wrapping
      const halfSize = BOUNDS_SIZE / 2;
      const absoluteX = snapX + p.x;
      const absoluteZ = snapZ + p.z;
      
      if (absoluteX < playerPos.x - halfSize) p.x += BOUNDS_SIZE;
      if (absoluteX > playerPos.x + halfSize) p.x -= BOUNDS_SIZE;
      if (absoluteZ < playerPos.z - halfSize) p.z += BOUNDS_SIZE;
      if (absoluteZ > playerPos.z + halfSize) p.z -= BOUNDS_SIZE;

      // Vertical wrapping (wrap to top Y when falling below player feet Y)
      const baseFeetY = playerPos.y - 4;
      if (p.y < 0) {
        p.y = VERTICAL_HEIGHT;
        p.x = (Math.random() - 0.5) * BOUNDS_SIZE;
        p.z = (Math.random() - 0.5) * BOUNDS_SIZE;
      }

      // Compute matrix position relative to snapped player
      const finalX = snapX + p.x;
      const finalY = baseFeetY + p.y;
      const finalZ = snapZ + p.z;

      dummy.position.set(finalX, finalY, finalZ);
      
      // Scale and align models: rain is thin/tall needles, snow is small blocks
      if (isRain) {
        dummy.scale.set(0.015, 0.7, 0.015);
      } else {
        dummy.scale.set(0.08, 0.08, 0.08);
      }
      
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }

    meshRef.current.count = PARTICLE_COUNT;
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  const materialColor = weather === 'rain' ? '#90CAF9' : '#FFFFFF';

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, PARTICLE_COUNT]}
    >
      <boxGeometry args={[1, 1, 1]} />
      {/* Basic self-luminescent material for weather so they stand out */}
      <meshBasicMaterial color={materialColor} transparent opacity={0.65} />
    </instancedMesh>
  );
};
