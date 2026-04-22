import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score, davies_bouldin_score
from sklearn.decomposition import PCA
from sklearn.preprocessing import MinMaxScaler
import warnings
warnings.filterwarnings('ignore')

def generate_mock_data(n_samples=500):
    np.random.seed(42)
    
    # 1. Period Data
    cycle_lengths = np.random.normal(loc=28, scale=5, size=n_samples)
    variability = np.random.uniform(0, 5, size=n_samples)
    phase_ratio = np.random.uniform(0.1, 0.5, size=n_samples)
    
    # 2. Symptom Data
    severity = np.random.uniform(1, 5, size=n_samples)
    sleep = np.random.uniform(3, 9, size=n_samples)
    stress = np.random.uniform(1, 10, size=n_samples)
    activity = np.random.uniform(0, 10, size=n_samples)
    
    # 3. Meal Data
    carbs = np.random.uniform(10, 60, size=n_samples)
    protein = np.random.uniform(5, 40, size=n_samples)
    fat = np.random.uniform(5, 30, size=n_samples)
    energy_level = np.random.uniform(1, 10, size=n_samples)
    
    data = pd.DataFrame({
        'cycle_length': cycle_lengths,
        'variability': variability,
        'phase_ratio': phase_ratio,
        'severity': severity,
        'sleep': sleep,
        'stress': stress,
        'activity': activity,
        'carbs': carbs,
        'protein': protein,
        'fat': fat,
        'energy_level': energy_level
    })
    
    # Add some structure for clustering (e.g., highly stressed = poor sleep, short cycle)
    stressed_idx = np.random.choice(n_samples, int(n_samples * 0.3), replace=False)
    data.loc[stressed_idx, 'stress'] += 3
    data.loc[stressed_idx, 'sleep'] -= 2
    data.loc[stressed_idx, 'severity'] += 2
    
    return data

def evaluate_clustering(name, data, features, max_k=10):
    print(f"\nEvaluating Module: {name}")
    X = data[features].values
    
    # Normalize
    scaler = MinMaxScaler()
    X_scaled = scaler.fit_transform(X)
    
    # Find optimal k using Elbow method and Silhouette score
    inertias = []
    silhouette_scores = []
    
    k_range = range(2, max_k + 1)
    for k in k_range:
        kmeans = KMeans(n_clusters=k, random_state=42)
        labels = kmeans.fit_predict(X_scaled)
        inertias.append(kmeans.inertia_)
        silhouette_scores.append(silhouette_score(X_scaled, labels))
    
    # Best K based on silhouette score
    best_k = k_range[np.argmax(silhouette_scores)]
    print(f"Optimal number of clusters (Silhouette): {best_k}")
    
    # Final model evaluate
    kmeans = KMeans(n_clusters=best_k, random_state=42)
    labels = kmeans.fit_predict(X_scaled)
    
    sil_score = silhouette_score(X_scaled, labels)
    db_score = davies_bouldin_score(X_scaled, labels)
    
    print(f"Final Silhouette Score: {sil_score:.4f}")
    print(f"Final Davies-Bouldin Index: {db_score:.4f}")
    
    # Plots
    fig, axs = plt.subplots(1, 3, figsize=(18, 5))
    
    # Elbow
    axs[0].plot(k_range, inertias, marker='o')
    axs[0].set_title(f"{name} - Elbow Method")
    axs[0].set_xlabel("Number of clusters (k)")
    axs[0].set_ylabel("Inertia")
    
    # Silhouette
    axs[1].plot(k_range, silhouette_scores, marker='o', color='green')
    axs[1].set_title(f"{name} - Silhouette Scores")
    axs[1].set_xlabel("Number of clusters (k)")
    axs[1].set_ylabel("Silhouette Score")
    
    # PCA
    pca = PCA(n_components=2)
    X_pca = pca.fit_transform(X_scaled)
    scatter = axs[2].scatter(X_pca[:, 0], X_pca[:, 1], c=labels, cmap='viridis')
    axs[2].set_title(f"{name} - 2D PCA Clusters")
    axs[2].set_xlabel("PCA 1")
    axs[2].set_ylabel("PCA 2")
    plt.colorbar(scatter, ax=axs[2])
    
    plt.tight_layout()
    plt.savefig(f"{name.lower().replace(' ', '_')}_evaluation.png")
    print(f"Saved evaluation plot as {name.lower().replace(' ', '_')}_evaluation.png")

if __name__ == "__main__":
    print("Generating mock dataset...")
    df = generate_mock_data(800)
    df.to_csv("health_data.csv", index=False)
    print("Saved health_data.csv\n")
    
    # 1. Period Tracking
    evaluate_clustering("Period Tracking", df, ['cycle_length', 'variability', 'phase_ratio'])
    
    # 2. Symptom Logging
    evaluate_clustering("Symptom Logging", df, ['severity', 'sleep', 'stress', 'activity'])
    
    # 3. Meal Planning
    evaluate_clustering("Meal Planning", df, ['carbs', 'protein', 'fat', 'energy_level'])
    
    print("\nEvaluation complete. Plots saved.")
