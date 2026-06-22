import { PointerLockControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { Player } from './components/Player';
import { World } from './game/world/World';
import { Hotbar } from './components/Hotbar';
import { HUD } from './components/HUD';
import { Interaction } from './components/Interaction';
import { Environment } from './components/Environment';
import { Mobs } from './components/Mobs';
import { Particles } from './components/Particles';
import { Weather } from './components/Weather';
import { EffectComposer, Bloom, N8AO } from '@react-three/postprocessing';
import './index.css';

function App() {
  return (
    <>
      <div className="crosshair">+</div>
      <HUD />
      <Hotbar />
      <Canvas shadows camera={{ fov: 75 }}>
        <color attach="background" args={['#87CEEB']} />
        <fog attach="fog" args={['#87CEEB', 20, 100]} />
        <Environment />
        <Weather />
        <Particles />
        
        <Physics gravity={[0, -20, 0]}>
          <Player />
          <World />
          <Interaction />
          <Mobs />
        </Physics>

        <EffectComposer {...({ disableNormalPass: true } as any)}>
          <N8AO distanceFalloff={1} aoRadius={2} intensity={2} />
          <Bloom luminanceThreshold={0.8} mipmapBlur intensity={0.5} />
        </EffectComposer>

        <PointerLockControls />
      </Canvas>
    </>
  );
}

export default App;
