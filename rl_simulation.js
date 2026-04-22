import fs from 'fs';

// Constants and initial values
const baseline = { baselineHRV: 60, baselineGlucose: 85, baselineStressIndex: 50 };
let currentData = {
  HRV: 40,
  activityLevel: 2,
  glucose: 120,
  heartRate: 85,
  noiseLevel: 60,
  sleepScore: 0.4,
  stressIndex: 80,
  temperature: 37.5
};

const epochs = 500;
const history = [];

// AI Engine equivalents
function normalizeState(data) {
  const activity_score = Math.min(Math.max((data.activityLevel || 0) / 10, 0), 1);
  const sleep_score = Math.min(Math.max((data.sleepScore || 0), 0), 1);
  const stress_score = Math.min(Math.max((data.stressIndex || 0) / 100, 0), 1);
  const noise_factor = Math.max(0, 1 - (data.noiseLevel || 40) / 80);
  const temp_factor = Math.max(0, 1 - Math.abs((data.temperature || 37) - 37) / 2);
  const env_score = noise_factor * 0.5 + temp_factor * 0.5;
  const routine_consistency = Math.max(0, 1 - Math.abs((data.glucose || 80) - (baseline.baselineGlucose || 80)) / 40);

  return { activity_score, sleep_score, stress_score, env_score, routine_consistency };
}

function computeHealthScore(state) {
  return Math.round(
    (state.activity_score * 25 +
      state.sleep_score * 30 +
      (1 - state.stress_score) * 25 +
      state.env_score * 10 +
      state.routine_consistency * 10)
  );
}

function critic(currentState, previousState) {
  if (!previousState) return 0;
  const delta =
    (currentState.activity_score - previousState.activity_score) * 25 +
    (currentState.sleep_score - previousState.sleep_score) * 30 +
    (previousState.stress_score - currentState.stress_score) * 25 +
    (currentState.env_score - previousState.env_score) * 20;
  return Math.round(Math.max(-100, Math.min(100, delta * 100)));
}

let prevState = normalizeState(currentData);
let cumulativeReward = 0;

for (let i = 0; i < epochs; i++) {
  // Actor steps: The engine gives recommendations, and the user (env) slowly adapts
  // Shift values towards optimal
  currentData.activityLevel = Math.min(10, currentData.activityLevel + (Math.random() * 0.5));
  currentData.sleepScore = Math.min(1, currentData.sleepScore + (Math.random() * 0.05));
  currentData.stressIndex = Math.max(0, currentData.stressIndex - (Math.random() * 2));
  currentData.glucose = currentData.glucose > 85 ? currentData.glucose - (Math.random() * 1.5) : currentData.glucose;

  const state = normalizeState(currentData);
  const healthScore = computeHealthScore(state);
  const reward = critic(state, prevState);
  cumulativeReward += reward;

  history.push({ step: i, healthScore, reward, cumulativeReward });

  prevState = state;
}

fs.writeFileSync('rl_data.json', JSON.stringify(history, null, 2));
console.log("rl_data.json generated successfully.");
