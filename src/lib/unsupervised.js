// Simple Online K-Means implementation for real-time frontend evaluation

// Centroids established offline via external evaluation script
export const PERIOD_CENTROIDS = [
  { label: "Stable", coords: [28.0, 1.0, 0.2] }, // cycle_length, variability, phase_ratio
  { label: "Mild irregular", coords: [32.0, 3.5, 0.35] },
  { label: "Highly irregular", coords: [22.0, 6.0, 0.45] }
];

export const SYMPTOM_CENTROIDS = [
  { label: "Mild/Normal", coords: [1.5, 8.0, 2.0, 7.0] }, // severity, sleep, stress, activity
  { label: "Stress-induced", coords: [3.5, 4.5, 8.5, 3.0] },
  { label: "Hormonal fatigue", coords: [4.5, 6.5, 6.0, 2.0] }
];

export const MEAL_CENTROIDS = [
  { label: "Optimal Response", coords: [30.0, 25.0, 15.0, 8.5] }, // carbs, protein, fat, energy_level
  { label: "Carb Crash", coords: [60.0, 10.0, 10.0, 4.0] },
  { label: "Low Energy", coords: [15.0, 15.0, 5.0, 3.5] }
];

// Euclidean distance utility
const getDistance = (pointA, pointB) => {
  return Math.sqrt(pointA.reduce((sum, val, idx) => sum + Math.pow(val - pointB[idx], 2), 0));
};

// Predict cluster based on minimum distance to established centroids
export const predictCluster = (vector, centroids) => {
  let minDistance = Infinity;
  let bestCluster = centroids[0].label;

  centroids.forEach(centroid => {
    const dist = getDistance(vector, centroid.coords);
    if (dist < minDistance) {
      minDistance = dist;
      bestCluster = centroid.label;
    }
  });

  return bestCluster;
};

// Main processing function called by the hardware sync hook
export const processUnsupervisedInsights = (mockData, manualLogs = {}) => {
  // Extract features for Period Matching
  // Prioritize explicit manual logs over implicit hardware mock data
  const cycle_length = manualLogs.period?.cycleLength || mockData.cycleLength || 28;
  const variability = manualLogs.period?.variability || (mockData.stressLevel > 70 ? 5.0 : 1.5);
  const phase_ratio = manualLogs.period?.phaseRatio || (mockData.estrogen / (mockData.estrogen + mockData.progesterone));
  const periodVector = [cycle_length, variability, phase_ratio];
  const periodCluster = predictCluster(periodVector, PERIOD_CENTROIDS);

  // Extract features for Symptom Matching
  const severity = manualLogs.symptoms?.severity || (mockData.crampsLevel / 20); // 0-5 scale
  const sleep = manualLogs.symptoms?.sleep || (mockData.sleepQuality / 10); // 0-10 scale
  const stress = manualLogs.symptoms?.stress || (mockData.stressLevel / 10); // 0-10 scale
  const activity = manualLogs.symptoms?.activity || mockData.activityLevel || 5.0; 
  const symptomVector = [severity, sleep, stress, activity];
  const symptomCluster = predictCluster(symptomVector, SYMPTOM_CENTROIDS);

  // Extract features for Meal Matching
  const carbs = manualLogs.meals?.carbs || mockData.lastMealCarbs || 30.0;
  const protein = manualLogs.meals?.protein || mockData.lastMealProtein || 25.0;
  const fat = manualLogs.meals?.fat || mockData.lastMealFat || 15.0;
  const energy_level = manualLogs.meals?.energyLevel || mockData.energyLevel || 7.0;
  const mealVector = [carbs, protein, fat, energy_level];
  const mealCluster = predictCluster(mealVector, MEAL_CENTROIDS);

  return {
    periodCluster,
    symptomCluster,
    mealCluster,
    featureVectors: {
      periodVector,
      symptomVector,
      mealVector
    }
  };
};
