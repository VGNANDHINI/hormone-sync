// Actor-Critic AI Engine for Hardware Sensor Data (MAX30100, MPU6050, Thermistor, LDR)

export function normalizeState(data, baseline) {
  const hr = data.heartRate || 72;
  const spo2 = data.SpO2 || 97;
  const movement = data.movement || 0; // mapped to 0-10 intensity
  const temp = data.temperature || 36.8;
  const light = data.lightLevel || 300;
  
  // Basic time check for Day/Night simulation based on actual hour
  const hour = new Date(data.timestamp || Date.now()).getHours();
  const isNight = hour >= 21 || hour < 6;
  const isMorning = hour >= 6 && hour < 10;

  // 1. Stress Index (0-100)
  // High HR + Low movement -> High Stress
  let stressIndex = 30; // base calm
  if (hr > 80 && movement <= 2) {
    stressIndex += (hr - 80) * 1.5; // Starts climbing 
  }
  if (hr > 100) {
    stressIndex += 30; // Critical jump
  }
  stressIndex = Math.min(Math.max(Math.round(stressIndex), 0), 100);

  // 2. Activity Level (0-10)
  let activityLevel = Math.round(movement);
  activityLevel = Math.min(Math.max(activityLevel, 0), 10);

  // 3. Sleep Quality Proxy (0-1 to map to 0-100% implicitly)
  // Low movement = good sleep, sudden spikes/light exposure = bad sleep
  let sleepQuality = 0.8; // default
  if (isNight) {
    if (movement > 3) sleepQuality -= 0.3; // sudden spikes
    if (light > 500) sleepQuality -= 0.3; // bright light
  }
  sleepQuality = Math.max(Math.round(sleepQuality * 100) / 100, 0.1);

  // 4. Thermal Comfort Score (0-1)
  // <36 low metabolism, 36-37.5 normal, >37.5 heat stress
  let thermalComfort = 0.9;
  if (temp > 37.5) {
    thermalComfort = Math.max(0, 1 - (temp - 37.5));
  } else if (temp < 36) {
    thermalComfort = 0.5;
  }

  // 5. Circadian Health Score (0-1)
  let circadianScore = 0.8;
  if (isNight && light > 800) {
    circadianScore -= 0.5; // bad
  } else if (isNight && light < 50) {
    circadianScore += 0.1; // good
  } else if (isMorning && light > 1000) {
    circadianScore += 0.2; // good
  }
  circadianScore = Math.min(Math.round(circadianScore * 100) / 100, 1.0);

  // 6. Recovery State (0-1)
  // Good if low stress and good sleep quality
  let recoveryScore = ( (1 - stressIndex / 100) + sleepQuality ) / 2;
  recoveryScore = Math.min(Math.round(recoveryScore * 100) / 100, 1.0);

  return {
    heartRate: hr,
    SpO2: spo2,
    stressIndex,
    activityLevel,
    sleepQuality,
    temperature: temp,
    thermalComfort,
    lightLevel: light,
    circadianScore,
    recoveryScore,

    // Base RL params
    activity_score: activityLevel / 10,
    sleep_score: sleepQuality,
    stress_score: stressIndex / 100,
    env_score: (thermalComfort + circadianScore) / 2
  };
}

export function actor(state, weights) {
  const alerts = [];
  const recommendations = [];
  let status = "Optimal Wellness";
  let maxRiskScore = 0;

  const hour = new Date().getHours();
  const isNight = hour >= 21 || hour < 6;

  // Case 1: High Stress
  if (state.heartRate > 80 && state.activityLevel <= 2) {
    alerts.push("High Stress");
    recommendations.push("reduce noise", "dim lights", "breathing exercise", "avoid screen");
    maxRiskScore = Math.max(maxRiskScore, 3);
  }

  // Case 2: Poor Sleep Pattern
  if (isNight && (state.activityLevel > 3 || state.lightLevel > 500)) {
    alerts.push("Sleep Disruption");
    recommendations.push("dark room", "reduce blue light", "fixed sleep schedule");
    maxRiskScore = Math.max(maxRiskScore, 2);
  }

  // Case 3: Sedentary Lifestyle
  if (!isNight && state.activityLevel <= 2) {
    alerts.push("Sedentary");
    recommendations.push("walk 10–15 mins", "light stretching", "sunlight exposure");
    maxRiskScore = Math.max(maxRiskScore, 1);
  }

  // Case 4: Thermal Discomfort
  if (state.temperature > 37.5) {
    alerts.push("Thermal Discomfort");
    recommendations.push("cool environment", "hydration", "avoid heat exposure");
    maxRiskScore = Math.max(maxRiskScore, 2);
  }

  // Case 5: Circadian Disruption
  if (isNight && state.lightLevel > 800) {
    alerts.push("Circadian Disruption");
    recommendations.push("dim lights after 9 PM", "avoid phone usage");
    maxRiskScore = Math.max(maxRiskScore, 2);
  }
  
  if (maxRiskScore === 3) status = "Critical Stress/Risk";
  else if (maxRiskScore === 2) status = "Moderate Risk";
  else if (maxRiskScore === 1) status = "Mild Inactivity";

  // Deduplicate recommendations
  const uniqueRecommendations = [...new Set(recommendations)];

  return {
    status,
    alerts,
    recommendations: uniqueRecommendations
  };
}

export function critic(currentState, previousState, weights) {
  if (!previousState) return 0;
  
  const w = weights || { sleep: 1, stress: 1, activity: 1 };
  
  const rCurrent = w.sleep * currentState.sleep_score + 
                   w.activity * currentState.activity_score - 
                   w.stress * currentState.stress_score;
                   
  const rPrev = w.sleep * previousState.sleep_score + 
                w.activity * previousState.activity_score - 
                w.stress * previousState.stress_score;

  const delta = (rCurrent - rPrev) * 100;
  return Math.round(Math.max(-100, Math.min(100, delta)));
}

export function updateWeights(currentWeights, currentState, deltaHealth) {
  const alpha = 0.02; // learning rate
  
  let w_sleep = currentWeights.sleep + alpha * (deltaHealth * currentState.sleep_score);
  let w_activity = currentWeights.activity + alpha * (deltaHealth * currentState.activity_score);
  let w_stress = currentWeights.stress - alpha * (deltaHealth * currentState.stress_score);
  
  w_sleep = Math.max(0.1, w_sleep);
  w_activity = Math.max(0.1, w_activity);
  w_stress = Math.max(0.1, w_stress);

  const sum = w_sleep + w_activity + w_stress;
  return {
    sleep: (w_sleep / sum) * 3,
    activity: (w_activity / sum) * 3,
    stress: (w_stress / sum) * 3
  };
}

export function computeHealthScore(state) {
  return Math.round(
    (state.activity_score * 20 +
      state.sleep_score * 25 +
      (1 - state.stress_score) * 30 +
      state.env_score * 25)
  );
}

export function generateMockIoTData(previous) {
  const base = previous || {
    heartRate: 72,
    SpO2: 97,
    movement: 2,
    temperature: 36.8,
    lightLevel: 500,
  };
  
  const vary = (val, range, min, max) => {
    let newVal = val + (Math.random() - 0.5) * range;
    return Math.max(min, Math.min(max, newVal));
  };

  const hour = new Date().getHours();
  // Simulate day/night cycle for light
  let tgtLight = (hour > 6 && hour < 19) ? 1200 : 200;

  return {
    heartRate: parseFloat(vary(base.heartRate, 10, 50, 150).toFixed(1)), // Simulate HR variations
    SpO2: Math.round(vary(base.SpO2, 2, 90, 100)),
    movement: parseFloat(vary(base.movement, 4, 0, 10).toFixed(1)), // 0-10 intensity
    temperature: parseFloat(vary(base.temperature, 0.4, 35.0, 40.0).toFixed(1)),
    lightLevel: Math.round(vary(tgtLight, 100, 0, 1500)),
    timestamp: new Date().toISOString(),
  };
}
