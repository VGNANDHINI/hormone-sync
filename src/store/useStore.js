import { create } from 'zustand';
import { rtdb } from '../lib/firebase';
import { ref, push, set as firebaseSet } from 'firebase/database';

const defaultState = {
  baseline: { baselineHR: 0, baselineSpO2: 0, baselineMovement: 0, iterations: 0 },
  healthData: null,
  previousHealthData: null,
  state: {
    heartRate: 0,
    SpO2: 0,
    stressIndex: 0,
    activityLevel: 0,
    sleepQuality: 0,
    temperature: 0,
    thermalComfort: 0,
    lightLevel: 0,
    circadianScore: 0,
    recoveryScore: 0,
    activity_score: 0,
    sleep_score: 0,
    stress_score: 0,
    env_score: 0
  },
  weights: {
    sleep: 1,
    stress: 1,
    activity: 1
  },
  previousState: null,
  healthScore: 0,
  reward: 0,
  cumulativeReward: 0,
  finalOutputData: null,
  recommendations: [],
  alerts: [],
  streak: 0,
  history: [],
  showPeriodTracker: false,
  manualLogs: {
    period: null,
  },
  periodHistory: [],
};

const useStore = create((set, get) => ({
  ...defaultState,
  isFirebaseConnected: false,
  showDashboard: true,
  user: null,

  resetData: () => set({ ...defaultState }),
  setUser: (user) => set({ user }),
  setFirebaseConnected: (val) => set({ isFirebaseConnected: val }),
  toggleDashboard: () => set(s => ({ showDashboard: !s.showDashboard })),
  togglePeriodTracker: () => set(s => ({ showPeriodTracker: !s.showPeriodTracker })),
  
  fetchPeriodHistory: () => {
    import('firebase/database').then(({ ref, onValue }) => {
      if (rtdb) {
        const userId = useStore.getState().user?.uid || 'guest_user';
        const logsRef = ref(rtdb, `users/${userId}/manualLogs/period`);
        onValue(logsRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const history = Object.values(data).map(log => log.startDate).filter(Boolean);
            useStore.setState({ periodHistory: history });
          }
        });
      }
    });
  },

  logManualData: (type, data) => set(s => {
    if (rtdb) {
      try {
        const userId = get().user?.uid || 'guest_user';
        const logsRef = ref(rtdb, `users/${userId}/manualLogs/${type}`);
        const newLogRef = push(logsRef);
        firebaseSet(newLogRef, { ...data, timestamp: Date.now() });
        console.log(`Verified save to Firebase => users/${userId}/manualLogs/${type}`);
      } catch (err) {
        console.error("Firebase manual log sync failed:", err);
      }
    }
    return { manualLogs: { ...s.manualLogs, [type]: data } };
  }),
  dismissAlert: (id) => set(state => ({ alerts: state.alerts.filter(a => a.id !== id) })),

  updateHealthData: (data, normalizedState, recsOutput, reward, healthScore, newWeights) => {
    const prev      = get().healthData;
    const prevState = get().state;
    const baseline  = get().baseline;
    const iter      = baseline.iterations;

    let newBaseline = { ...baseline };
    if (iter < 7) {
      const n = iter + 1;
      newBaseline.baselineHR   = (baseline.baselineHR * iter + (data.heartRate || 72)) / n;
      newBaseline.baselineSpO2 = (baseline.baselineSpO2 * iter + (data.SpO2 || 97)) / n;
      newBaseline.baselineMovement = (baseline.baselineMovement * iter + (data.movement || 2)) / n;
      newBaseline.iterations    = n;
    }

    const newStreak  = reward > 0 ? get().streak + 1 : 0;
    const newHistory = [...get().history.slice(-29), { ...normalizedState, healthScore, timestamp: data.timestamp }];

    let newAlerts = [];
    if (recsOutput && recsOutput.alerts) {
      newAlerts = recsOutput.alerts.map((a, i) => ({
        message: a,
        severity: "warning",
        id: `alert-${i}-${data.timestamp}`,
      }));
    }

    // Unified Dataset Output as requested by the user
    const finalJSONOutput = {
      status: recsOutput?.status || "Moderate Risk",
      alerts: recsOutput?.alerts || [],
      recommendations: recsOutput?.recommendations || []
    };

    // Firebase storage of the unified dataset output
    if (rtdb && get().isFirebaseConnected) {
      try {
        const userId = get().user?.uid || 'guest_user';
        const statusRef = ref(rtdb, `users/${userId}/liveStatus`);
        firebaseSet(statusRef, {
          ...finalJSONOutput,
          data: {
             heartRate: normalizedState.heartRate,
             SpO2: normalizedState.SpO2,
             stressIndex: normalizedState.stressIndex,
             activityLevel: normalizedState.activityLevel,
             sleepQuality: normalizedState.sleepQuality,
             temperature: normalizedState.temperature,
             thermalComfort: normalizedState.thermalComfort,
             lightLevel: normalizedState.lightLevel,
             circadianScore: normalizedState.circadianScore,
             recoveryScore: normalizedState.recoveryScore
          },
          timestamp: Date.now()
        });
      } catch(e) {
        // ignore
      }
    }

    set(state => {
      return {
        healthData:         data,
        previousHealthData: prev,
        state:              normalizedState,
        previousState:      prevState,
        weights:            newWeights || get().weights,
        finalOutputData:    finalJSONOutput,
        recommendations:    recsOutput?.recommendations || [],
        reward,
        cumulativeReward:   get().cumulativeReward + reward,
        healthScore,
        streak:             newStreak,
        baseline:           newBaseline,
        history:            newHistory,
        alerts:             newAlerts,
      };
    });
  },
}));

export default useStore;
