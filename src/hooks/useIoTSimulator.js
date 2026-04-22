import { useEffect, useRef } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { generateMockIoTData, normalizeState, actor, critic, computeHealthScore } from '../lib/aiEngine';
import useStore from '../store/useStore';

const INTERVAL_MS = 4000; // 4 seconds for real-time demo

export default function useIoTSimulator() {
  const { baseline, healthData, state: currentState, updateHealthData } = useStore();
  const latestDataRef = useRef(healthData);
  const latestStateRef = useRef(currentState);

  useEffect(() => { latestDataRef.current = healthData; }, [healthData]);
  useEffect(() => { latestStateRef.current = currentState; }, [currentState]);

  useEffect(() => {
    const tick = async () => {
      const newData = generateMockIoTData(latestDataRef.current);
      const normalized = normalizeState(newData, baseline);
      const recsOutput = actor(normalized);
      const reward = critic(normalized, latestStateRef.current);
      const healthScore = computeHealthScore(normalized);

      updateHealthData(newData, normalized, recsOutput, reward, healthScore);

      // Write to Firestore if connected
      if (db) {
        try {
          await addDoc(collection(db, 'healthData'), { userId: 'user_01', ...newData });
          await addDoc(collection(db, 'rewards'), { userId: 'user_01', rewardScore: reward, healthScore, timestamp: newData.timestamp });
          
          if (recsOutput && recsOutput.alerts && recsOutput.alerts.length > 0) {
            for (const alert of recsOutput.alerts) {
               await addDoc(collection(db, 'alerts'), { userId: 'user_01', message: alert, severity: 'warning', timestamp: newData.timestamp });
            }
          }
        } catch (e) {
          console.warn('Firestore write failed (simulation continues):', e.message);
        }
      }
    };

    tick(); // immediate first tick
    const interval = setInterval(tick, INTERVAL_MS);
    return () => clearInterval(interval);
  }, [baseline]); // re-run if baseline changes (first 7 ticks)
}
