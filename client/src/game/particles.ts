export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  type: 'break' | 'combat';
}

export const activeParticles: Particle[] = [];

// Helper to map hexadecimal block color to a slightly randomized shade
function getRandomizedColor(baseColor: string): string {
  // If it's transparent glass, return light blue
  if (baseColor.startsWith('rgba')) return '#E0F7FA';
  
  // Parse hex
  const hex = baseColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Add slight noise to color
  const offset = Math.floor((Math.random() - 0.5) * 30);
  const clamp = (val: number) => Math.max(0, Math.min(255, val));
  
  const newR = clamp(r + offset).toString(16).padStart(2, '0');
  const newG = clamp(g + offset).toString(16).padStart(2, '0');
  const newB = clamp(b + offset).toString(16).padStart(2, '0');

  return `#${newR}${newG}${newB}`;
}

export function spawnBreakParticles(x: number, y: number, z: number, baseColor: string) {
  // Limit active particles to 300 to protect rendering performance
  if (activeParticles.length > 300) return;

  const count = 16;
  for (let i = 0; i < count; i++) {
    const rx = x + (Math.random() - 0.5) * 0.8;
    const ry = y + (Math.random() - 0.5) * 0.8;
    const rz = z + (Math.random() - 0.5) * 0.8;

    activeParticles.push({
      x: rx,
      y: ry,
      z: rz,
      vx: (Math.random() - 0.5) * 4.0,
      vy: Math.random() * 4.0 + 2.0, // Initial upward pop
      vz: (Math.random() - 0.5) * 4.0,
      color: getRandomizedColor(baseColor),
      size: 0.08 + Math.random() * 0.08,
      life: 0.6 + Math.random() * 0.4,
      maxLife: 1.0,
      type: 'break',
    });
  }
}

export function spawnCombatParticles(x: number, y: number, z: number) {
  if (activeParticles.length > 300) return;

  const count = 10;
  for (let i = 0; i < count; i++) {
    // Combat sparks fly out from center
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3.0 + 1.5;
    
    activeParticles.push({
      x,
      y: y + 0.5,
      z,
      vx: Math.cos(angle) * speed,
      vy: Math.random() * 3.0 + 1.0,
      vz: Math.sin(angle) * speed,
      color: Math.random() < 0.5 ? '#FFD700' : '#FFEB3B', // Golden spark colors
      size: 0.06 + Math.random() * 0.06,
      life: 0.3 + Math.random() * 0.25,
      maxLife: 0.55,
      type: 'combat',
    });
  }
}

export function updateParticles(delta: number) {
  // Loop backward to safely remove items from the array
  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    
    // Apply gravity
    if (p.type === 'break') {
      p.vy -= 18.0 * delta; // standard gravity
    } else {
      p.vy -= 8.0 * delta; // light floaty gravity for combat sparks
    }

    // Drag / deceleration
    p.vx *= 0.96;
    p.vz *= 0.96;

    // Update positions
    p.x += p.vx * delta;
    p.y += p.vy * delta;
    p.z += p.vz * delta;

    // Decay life
    p.life -= delta;

    // Remove if dead
    if (p.life <= 0) {
      activeParticles.splice(i, 1);
    }
  }
}
