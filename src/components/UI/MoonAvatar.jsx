import React from 'react';
import styles from './MoonAvatar.module.css';

/**
 * Moon Avatar Component
 * 
 * @param {number} cyclePhase - Between 0 and 1. (0 = Full Moon, 0.5 = Half Moon, 1 = New Moon)
 * @param {number} healthScore - Between 0 and 100.
 */
const MoonAvatar = ({ cyclePhase = 0, healthScore = 80 }) => {
  // Determine health state classes
  let glowClass = styles.glowHigh;
  let stateClass = '';
  
  if (healthScore < 40) {
    glowClass = styles.glowLow;
    stateClass = styles.stateLow;
  } else if (healthScore < 80) {
    glowClass = styles.glowMedium;
    stateClass = styles.stateMedium;
  } else {
    stateClass = styles.stateHigh;
  }

  // The phaseMask slides horizontally to cover the moon.
  // 1 = 100% (New Moon, fully covered)
  // 0 = 0% (Full Moon, not covered)
  // Since it slides from right to left, we use negative translate or just translateX 
  // and map 1 -> 0% translate (fully covering), 0 -> 100% translate (fully off)
  const maskTranslateX = cyclePhase * 100 - 100;

  return (
    <div className={styles.container}>
      <div className={styles.aura}></div>
      <div className={styles.orbitRing}></div>
      
      <div className={`${styles.moonWrapper} ${stateClass}`}>
        {/* Glow layer separate from the moon itself to control box-shadow without clipping */}
        <div className={`${styles.glowLayer} ${glowClass}`}></div>
        
        <div className={styles.moon}>
          {/* The dark mask simulates the moon phase shadow */}
          <div 
            className={styles.phaseMask}
            style={{ transform: `translateX(${maskTranslateX}%)` }}
          />
        </div>
      </div>
    </div>
  );
};

export default MoonAvatar;
