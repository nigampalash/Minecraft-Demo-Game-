import { Cloud, Clouds, Sky, Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

export const Environment = () => {
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const skyRef = useRef<any>(null);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime() * 0.1; // Speed of day/night cycle
    
    // Calculate sun position based on a circle
    const sunX = Math.cos(time) * 100;
    const sunY = Math.sin(time) * 100;
    const sunZ = Math.sin(time * 0.5) * 50;

    if (sunLightRef.current) {
      sunLightRef.current.position.set(sunX, sunY, sunZ);
      // Dim light during night
      sunLightRef.current.intensity = Math.max(0.1, sunY / 100 * 1.5);
    }
    
    // Update sky
    if (skyRef.current) {
      skyRef.current.material.uniforms.sunPosition.value.set(sunX, sunY, sunZ);
    }
  });

  return (
    <>
      <Sky ref={skyRef} distance={450000} sunPosition={[0, 1, 0]} inclination={0} azimuth={0.25} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      <Clouds material={THREE.MeshBasicMaterial}>
        <Cloud segments={40} bounds={[100, 2, 100]} volume={10} color="#ffffff" position={[0, 60, 0]} />
      </Clouds>

      <ambientLight intensity={0.3} />
      <directionalLight 
        ref={sunLightRef}
        castShadow 
        intensity={1.5} 
        position={[100, 100, 100]} 
        shadow-mapSize={[2048, 2048]} 
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
      />
    </>
  );
};
