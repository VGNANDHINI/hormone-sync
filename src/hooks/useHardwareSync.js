import { useEffect, useRef } from 'react';
import { rtdb } from '../lib/firebase';
import { ref, onValue, set } from 'firebase/database';
import { normalizeState, actor, critic, computeHealthScore, updateWeights } from '../lib/aiEngine';
import { processUnsupervisedInsights } from '../lib/unsupervised';
import useStore from '../store/useStore';

export default function useHardwareSync() {
  const updateHealthData = useStore(s => s.updateHealthData);
  const userId = useStore(s => s.user?.uid);

  useEffect(() => {
    if (!rtdb) {
      console.warn("Firebase RTDB not initialized. Cannot sync hardware data.");
      return;
    }
    
    if (!userId) {
       console.log("No authenticated user. Pausing hardware sync.");
       return;
    }

    console.log(`Listening for LIVE hardware data from Realtime Database for user ${userId}...`);

    const dataRef = ref(rtdb, `users/${userId}/pcosData`);

    const unsubscribe = onValue(dataRef, (snapshot) => {
      if (snapshot.exists()) {
        const newData = snapshot.val();
        console.log("Received new hardware reading (RTDB):", newData);
        
        const currentStore = useStore.getState();
        const currentBaseline = currentStore.baseline;
        const currentLatestState = currentStore.state;
        const currentWeights = currentStore.weights;
        const history = currentStore.history;
        const manualLogs = currentStore.manualLogs;
        
        const baseNormalized = normalizeState(newData, currentBaseline);
        const healthScore = computeHealthScore(baseNormalized);
        
        const unsupervisedInsights = processUnsupervisedInsights(newData, manualLogs);
        
        // Unified State
        const normalized = {
          ...baseNormalized,
          unsupervised: unsupervisedInsights,
          manualLogs: manualLogs
        };
        
        let newWeights = currentWeights;
        // Delayed reward modeling: k=1 (previous state)
        if (history.length > 0) {
          const prevStateNode = history[history.length - 1];
          const deltaHealth = healthScore - prevStateNode.healthScore;
          newWeights = updateWeights(currentWeights, normalized, deltaHealth);
        }

        const recsOutput = actor(normalized, newWeights);
        const reward = critic(normalized, currentLatestState, newWeights);

        const enrichedData = { timestamp: new Date().toISOString(), ...newData };

        updateHealthData(enrichedData, normalized, recsOutput, reward, healthScore, newWeights);
      } else {
        console.log("No data available at pcosData node yet.");
      }
    }, (error) => {
      console.error("Error listening to hardware data from RTDB:", error);
    });

    return () => unsubscribe();
  }, [updateHealthData, userId]);
}
