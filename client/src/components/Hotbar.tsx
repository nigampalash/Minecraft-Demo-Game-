import { useEffect } from 'react';
import { BLOCK } from '../game/constants';
import { useStore } from '../store/useStore';

export const Hotbar = () => {
  const { activeSlot, hotbar, setActiveSlot } = useStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Keys 1-9
      if (e.key >= '1' && e.key <= '9') {
        setActiveSlot(parseInt(e.key) - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveSlot]);

  // A very simple helper to get a color/name for a block
  const getBlockStyle = (blockId: number) => {
    switch (blockId) {
      case BLOCK.DIRT: return { backgroundColor: '#8B4513' };
      case BLOCK.GRASS: return { backgroundColor: '#228B22' };
      case BLOCK.STONE: return { backgroundColor: '#808080' };
      case BLOCK.WOOD: return { backgroundColor: '#A0522D' };
      case BLOCK.LEAVES: return { backgroundColor: '#006400' };
      case BLOCK.PORKCHOP: return { backgroundColor: '#FF7F7F', borderRadius: '4px' };
      case BLOCK.ROTTEN_FLESH: return { backgroundColor: '#5C4033', borderRadius: '4px' };
      case BLOCK.GLASS: return { backgroundColor: 'rgba(224, 247, 250, 0.6)', border: '1px solid #FFF', borderRadius: '2px' };
      case BLOCK.COBBLESTONE: return { backgroundColor: '#616161', border: '1px solid #444' };
      case BLOCK.IRON_INGOT: return { backgroundColor: '#ECEFF1', borderRadius: '3px', width: '20px', height: '14px', border: '1px solid #B0BEC5' };
      case BLOCK.SNOW: return { backgroundColor: '#FFFFFF', border: '1px solid #ECEFF1' };
      case BLOCK.ICE: return { backgroundColor: 'rgba(129, 212, 250, 0.6)', border: '1px solid #FFF' };
      case BLOCK.WATER: return { backgroundColor: 'rgba(13, 71, 161, 0.7)', border: '1px solid #0D47A1' };
      case BLOCK.FISH: return { backgroundColor: '#FF9800', borderRadius: '3px', width: '22px', height: '12px', border: '1px solid #E65100' };
      default: return {};
    }
  };

  return (
    <div style={{
      position: 'absolute',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      gap: '2px',
      padding: '4px',
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      borderRadius: '4px',
      zIndex: 100
    }}>
      {hotbar.map((blockId, index) => (
        <div
          key={index}
          style={{
            width: '40px',
            height: '40px',
            border: activeSlot === index ? '3px solid white' : '3px solid #555',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            boxSizing: 'border-box',
          }}
        >
          {blockId !== BLOCK.AIR && (
            <div style={{
              width: '24px',
              height: '24px',
              border: '1px solid black',
              ...getBlockStyle(blockId)
            }} />
          )}
        </div>
      ))}
    </div>
  );
};
