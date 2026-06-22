import { useEffect } from 'react';
import { useStore } from '../store/useStore';

export const HUD = () => {
  const { health, hunger, isDead, setIsDead } = useStore();

  // Reset the death state back to false after a 2-second respawn delay
  useEffect(() => {
    if (isDead) {
      const timer = setTimeout(() => {
        setIsDead(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isDead, setIsDead]);

  const renderHearts = () => {
    const hearts = [];
    for (let i = 0; i < 10; i++) {
      hearts.push(
        <div
          key={i}
          style={{
            width: '20px',
            height: '20px',
            backgroundColor: i < health ? '#E53935' : 'rgba(0, 0, 0, 0.4)', // Minecraft Red
            clipPath: 'polygon(50% 15%, 80% 0, 100% 25%, 100% 50%, 50% 100%, 0 50%, 0 25%, 20% 0)',
            display: 'inline-block',
            marginRight: '2px',
            border: '1px solid rgba(0,0,0,0.2)',
          }}
        />
      );
    }
    return hearts;
  };

  const renderHunger = () => {
    const drums = [];
    for (let i = 0; i < 10; i++) {
      drums.push(
        <div
          key={i}
          style={{
            width: '18px',
            height: '18px',
            backgroundColor: i < hunger ? '#8D6E63' : 'rgba(0, 0, 0, 0.4)', // Hunger brown/flesh
            borderRadius: '50% 50% 40% 40%',
            display: 'inline-block',
            marginLeft: '2px',
            border: '1px solid rgba(0,0,0,0.2)',
          }}
        />
      );
    }
    return drums;
  };

  return (
    <>
      {/* 1. Main Player Stats HUD (Bottom Centered above Hotbar) */}
      <div
        style={{
          position: 'absolute',
          bottom: '75px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '360px',
          display: 'flex',
          justifyContent: 'space-between',
          zIndex: 100,
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex' }}>{renderHearts()}</div>
        <div style={{ display: 'flex' }}>{renderHunger()}</div>
      </div>

      {/* 2. Full-Screen Red Death Overlay */}
      {isDead && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(180, 0, 0, 0.55)', // Bloody red overlay
            zIndex: 999,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            fontFamily: '"Courier New", Courier, monospace', // Blocky feel
            userSelect: 'none',
          }}
        >
          <h1
            style={{
              color: '#FF1744',
              fontSize: '4.5rem',
              fontWeight: 'bold',
              margin: 0,
              textShadow: '3px 3px 0px #000000',
              letterSpacing: '4px',
            }}
          >
            YOU DIED!
          </h1>
          <p
            style={{
              color: '#FFFFFF',
              fontSize: '1.5rem',
              margin: '20px 0 0 0',
              textShadow: '2px 2px 0px #000000',
              opacity: 0.8,
            }}
          >
            Respawning...
          </p>
        </div>
      )}
    </>
  );
};
