# HormoneSync 

HormoneSync is a highly immersive, personalized 3D web application designed for non-verbal, intelligent real-time health intelligence, fundamentally aimed at supporting hormonal balance and long-term vitality. By leveraging an autonomous Actor-Critic reinforcement learning engine, HormoneSync provides personalized adaptation mapping for an individual user's state.

## Project Goal & Architecture

The key objective of HormoneSync is to translate dense numerical health datastreams—typically represented as spreadsheets or 2D graphs—into an intuitive, visceral, avatar-based visualization. The application simulates taking hardware-provided metrics (from wearables or continuous monitors) and interpreting them spatially.

### Architecture Flow

1. **Hardware / Mock Data**: IoT health metrics such as Heart Rate Variability (HRV), continuous glucose levels, temperature, noise levels, motion, and sleep efficiency are collected.
2. **Firebase Realtime Database (RTDB)**: The system posts instantaneous data metrics to a centralized Firebase cluster, serving as the live data pump.
3. **React Application Layer**: The primary front-end container captures real-time syncs, manages global client state (Zustand), and houses the dynamic dashboard.
4. **Three.js / React Three Fiber Layer**: Serves the deeply immersive 3D environment, rendering personalized avatars and energy auras calculated dynamically by custom GLSL shaders representing different health vectors.
5. **Actor-Critic AI Engine**: Calculates the distance from established baseline norms and optimizes feedback to drive the user back toward their ideal physiological state.

## Data Pipeline

HormoneSync utilizes highly granular metrics to construct an accurate baseline of physiological state:

- **activityLevel & motion**: Directly mapped from inertial sensors. In isolation, low motion may indicate rest, but tied to an anomalous `HRV` may indicate crash.
- **glucose & insulinRisk**: Evaluates metabolic performance and stability, particularly to aid with glycemic variation modeling for hormonal health (like PCOS).
- **stressIndex & HRV**: A measure of the user's autonomic nervous system flexibility and immediate physiological taxation.
- **noiseLevel & temperature**: Contextualizes environmental constraints, offering background context as to *why* stress might be rising or sleep might be poor.

These metrics bypass simplistic thresholds, instead flowing directly into a holistic state formula.

## Core AI Logic: Continuous Actor-Critic Reinforcement Learning

The AI Engine acts as an unsupervised continuous optimization tool aimed at personalizing your health baseline over thousands of cycles.

### Normalization & The Critic
All diverse metrics are squashed down to standard matrices representing fundamental properties:
*   `activity_score`, `sleep_score`, `stress_score`, `env_score` and `routine_consistency`.

**The Critic** mathematically gauges the state-transition delta. It subtracts your previous state's performance from your current state's performance with applied weightings (e.g. `(currentState.sleep_score - previousState.sleep_score) * 30`). The Critic outputs a *scalar reward value*. If you adopted positive lifestyle changes that pushed your state back to baseline, you receive a positive reward.

### Policy Bounds & The Actor
**The Actor** calculates policy parameters. If the current values drift sharply from a defined acceptable bound (e.g., `stress_score > 0.6`), the Actor triggers an intervention action—an alert or a recommendation. Over time, following the Actor's policy pushes the environment closer to an optimized baseline, proven by an upward convergence in Cumulative Rewards and Health Stabilization graphs.

## Tech Stack

HormoneSync utilizes modern web infrastructure optimized for frame-rate performance and responsiveness:

- **Frontend Core**: Vite + React
- **3D Rendering Engine**: Three.js & React Three Fiber (@react-three/fiber & @react-three/drei)
- **Visuals**: Custom GLSL Shaders for procedural energy visuals mapping health states.
- **State Management**: Zustand (Clean, boilerplate-free state, handling 1:1 instantaneous alert mappings cleanly wiped before iterative data updates).
- **Backend & Transport**: Firebase Realtime Database.
- **AI Analytics**: Custom Python implementation generated via `matplotlib` for graphing the Actor-Critic environment optimization.

## Personalized Female Avatar Integration (Ready Player Me Pathway)

To make the non-verbal visual feedback deeply personal, HormoneSync includes an integration pathway using the **Ready Player Me (RPM)** API to create highly realistic personalized female avatars.

**Pathway Overview:**
1. **Selfie Capture**: Users take a quick selfie through an integration link provided by the RPM portal.
2. **Machine Learning Generation**: RPM's backend uses machine learning to construct a realistic 3D mesh based on the selfie mapping proportional head, body and facial structures.
3. **Rigged Generation**: It generates a fully rigged, standard `.glb` female avatar mesh.
4. **Integration in React Three Fiber**:
   - Save the exported `.glb` file to the `public/models` directory.
   - Use the `@react-three/fiber` loader `useGLTF()` to import it.
   - Example implementation:
     ```jsx
     import { useGLTF } from '@react-three/drei'

     export function Avatar(props) {
       const { nodes, materials } = useGLTF('/models/your-avatar.glb')
       return (
         <group {...props} dispose={null}>
           <primitive object={nodes.Hips} />
           <skinnedMesh geometry={nodes.Wolf3D_Body.geometry} material={materials.Wolf3D_Body} skeleton={nodes.Wolf3D_Body.skeleton} />
           {/* Apply our custom energy shader over parts of the avatar to reflect health! */}
         </group>
       )
     }
     ```
This bridges the gap between our abstract GLSL energy fields and a highly realistic, customized anatomical model.
