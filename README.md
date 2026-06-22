# CraftVerse 🌍

CraftVerse is a high-performance, feature-rich 3D Minecraft clone built on the web. It uses **React**, **Three.js** (React Three Fiber), **Rapier** for 3D physics, and **Zustand** for state management. It features a fully procedural, multi-biome terrain generator, dynamic weather systems, particle effects, survival mechanics, and a custom mob AI engine.

---

## 📸 Screenshots of the World

### 1. The Survival World & Player Character
Explore rolling plains, deep rivers, village structures, and interactive farm crops.
![CraftVerse World View](docs/screenshots/screenshot1.png)

### 2. Mob Interactions & Ambient Elements
Encounter passive pigs, aggressive zombies, guardian Iron Golems, villagers fleeing threats, and swimming fish.
![Combat & Combat Particles](docs/screenshots/screenshot2.png)

---

## 🚀 Key Features

### 🌲 Multi-Biome Terrain Generation
- **Biomes**: Seamless procedural generation of **Plains** (grassy, oak trees), **Tundra** (snowy, pine trees), and **Mountain** ranges (rocky peaks, snow caps).
- **Rivers**: Winding river pathways carved down to water level ($Y=27$), freezing into solid ice sheets in Tundra zones.
- **Village Structures**: Procedurally generated village houses (wooden walls, glass windows, cobblestone foundations) and **agricultural farm plots** with irrigation channels and growing crops.

### ⚔️ Mob Engine & Custom AI
- **Zombies**: Aggressive mobs that chase the player and deal damage.
- **Pigs**: Peaceful animals that wander around and drop porkchops.
- **Iron Golems**: Protect villagers and players by chasing and attacking zombies with high-impact dual-arm swings. Retaliates if hit!
- **Villagers**: Peaceful robed villagers who panic and sprint away at high speed when zombies draw near.
- **Fish**: Swimming AI with realistic gravity-scale cancellation under water. If pushed or spawned onto land, they tilt on their side and flop around executing jump impulses trying to reach water.

### 🍎 Survival Gameplay Loop
- **Eating & Nutrition**: Consume Porkchops and Rotten Flesh to restore hunger points and health. Trigger eating crumb particles colored to match the food.
- **Hunger Decay & Regeneration**: Deplete your hunger drumsticks by running, jumping, and walking. Health regenerates naturally when full; hunger drops to 0 trigger starvation damage.
- **Death & Respawn**: Custom bloody-red death overlay banner reading `YOU DIED!` upon health reaching 0, followed by safe respawning at coordinate `[0, 40, 0]`.

### 🌧️ Weather & Instanced Particles
- **Weather Cycles**: Dynamic weather transitions (Rain/Snow storms) centered on the player with high-performance `InstancedMesh` particles preserving 60 FPS.
- **Interact Particles**: Block breaking, combat hits, golem attacks, and food consumption trigger colored physics particles with unique velocities and gravity.

---

## 🎮 Controls

| Action | Control |
|---|---|
| **Move** | `W` `A` `S` `D` |
| **Jump** | `Spacebar` |
| **Camera View (F5)** | `F` |
| **Select Slot 1 - 9** | `1` - `9` |
| **Interact / Place Block**| `Right-Click` |
| **Destroy Block / Attack**| `Left-Click` |
| **Eat Selected Food** | `Right-Click` with Food selected |

---

## 🛠️ Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.

### Setup and Running Locally

1. Navigate to the client directory:
   ```bash
   cd client
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to **`http://localhost:5173`**. Enjoy the game!
