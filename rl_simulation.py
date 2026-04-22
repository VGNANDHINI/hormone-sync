import sys
import matplotlib.pyplot as plt
import random

def normalize_state(data, baseline):
    activity_score = min(max((data.get('activityLevel', 0)) / 10, 0), 1)
    sleep_score = min(max((data.get('sleepScore', 0)), 0), 1)
    stress_score = min(max((data.get('stressIndex', 0)) / 100, 0), 1)
    
    noise_factor = max(0, 1 - (data.get('noiseLevel', 40)) / 80)
    temp_factor = max(0, 1 - abs((data.get('temperature', 37)) - 37) / 2)
    env_score = noise_factor * 0.5 + temp_factor * 0.5
    
    glucose_stability = max(0, 1 - abs((data.get('glucose', 80)) - (baseline.get('baselineGlucose', 80))) / 40)
    routine_consistency = glucose_stability
    
    return {
        'activity_score': activity_score,
        'sleep_score': sleep_score,
        'stress_score': stress_score,
        'env_score': env_score,
        'routine_consistency': routine_consistency
    }

def actor(state):
    recommendations = []
    if state['activity_score'] < 0.4:
        recommendations.append("movement")
    if state['stress_score'] > 0.6:
        recommendations.append("relaxation")
    if state['sleep_score'] < 0.5:
        recommendations.append("sleep")
    if state['env_score'] < 0.5:
        recommendations.append("environment")
    return recommendations

def critic(current_state, previous_state):
    if not previous_state: return 0
    delta = (
        (current_state['activity_score'] - previous_state['activity_score']) * 25 +
        (current_state['sleep_score'] - previous_state['sleep_score']) * 30 +
        (previous_state['stress_score'] - current_state['stress_score']) * 25 +
        (current_state['env_score'] - previous_state['env_score']) * 20
    )
    return round(max(-100, min(100, delta * 100)))

def compute_health_score(state):
    return round(
        state['activity_score'] * 25 +
        state['sleep_score'] * 30 +
        (1 - state['stress_score']) * 25 +
        state['env_score'] * 10 +
        state['routine_consistency'] * 10
    )

def apply_recommendation_effects(data, recs):
    if "movement" in recs:
        data['activityLevel'] = min(10, data['activityLevel'] + random.uniform(1, 3))
    if "relaxation" in recs:
        data['stressIndex'] = max(0, data['stressIndex'] - random.uniform(5, 15))
    if "sleep" in recs:
        data['sleepScore'] = min(1.0, data['sleepScore'] + random.uniform(0.1, 0.3))
    if "environment" in recs:
        data['noiseLevel'] = max(0, data['noiseLevel'] - random.uniform(5, 15))
    
    data['activityLevel'] = max(0, min(10, data['activityLevel'] + random.uniform(-0.5, 0.5)))
    data['stressIndex'] = max(0, min(100, data['stressIndex'] + random.uniform(-2, 2)))
    data['sleepScore'] = max(0, min(1.0, data['sleepScore'] + random.uniform(-0.05, 0.05)))
    data['noiseLevel'] = max(0, min(100, data['noiseLevel'] + random.uniform(-2, 2)))
    data['temperature'] = max(35, min(40, data['temperature'] + random.uniform(-0.1, 0.1)))
    data['glucose'] = max(60, min(140, data['glucose'] + random.uniform(-3, 3)))
    
    return data

def run_simulation(steps=500):
    baseline = {'baselineGlucose': 85}
    
    data = {
        'activityLevel': 2,
        'sleepScore': 0.4,
        'stressIndex': 80,
        'noiseLevel': 60,
        'temperature': 37.5,
        'glucose': 110
    }
    
    history_health = []
    history_cumulative_reward = []
    
    cumulative_reward = 0
    previous_state = None
    
    for i in range(steps):
        state = normalize_state(data, baseline)
        health_score = compute_health_score(state)
        
        recs = actor(state)
        reward = critic(state, previous_state)
        cumulative_reward += reward
        
        history_health.append(health_score)
        history_cumulative_reward.append(cumulative_reward)
        
        data = apply_recommendation_effects(data, recs)
        
        previous_state = state

    plt.figure(figsize=(10, 5))
    
    plt.subplot(1, 2, 1)
    plt.plot(history_health, color='green')
    plt.title("Health Score Stabilization")
    plt.xlabel("Simulation Steps")
    plt.ylabel("Health Score (0-100)")
    plt.grid(True)
    
    plt.subplot(1, 2, 2)
    plt.plot(history_cumulative_reward, color='blue')
    plt.title("Cumulative Reward (Actor-Critic)")
    plt.xlabel("Simulation Steps")
    plt.ylabel("Cumulative Reward")
    plt.grid(True)
    
    plt.tight_layout()
    plt.savefig("rl_performance_graph.png")
    print("Graph saved as rl_performance_graph.png")

if __name__ == "__main__":
    run_simulation(500)
