import React, { useRef, useEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useStore from '../../store/useStore';

export default function MoonModel() {
  const { scene } = useGLTF('/models/moon.glb');
  const moonGroup = useRef();
  const haloRef = useRef();
  const outerGroup = useRef();

  // Data Bindings
  const healthScore = useStore(s => s.healthScore) || 60;
  const healthData = useStore(s => s.healthData);
  const stressIndex = healthData?.stressIndex || 50;
  const appState = useStore(s => s.state);
  const weights = useStore(s => s.weights) || { sleep: 1, stress: 1, activity: 1 };
  
  // Use activity score roughly mapped to a 0-100 scale for "lifestyleScore"
  const lifestyleScore = appState?.activity_score ? Math.round(appState.activity_score * 100) : 50;

  useEffect(() => {
    if (scene) {
      scene.traverse((child) => {
        if (child.isMesh) {
          // Replace material with MeshBasicMaterial for light independence
          if (!child.userData.hasBasicMaterial) {
            const oldMat = child.material;
            const oldMats = Array.isArray(oldMat) ? oldMat : [oldMat];
            
            const newMats = oldMats.map(mat => {
              const newMat = new THREE.MeshBasicMaterial({
                map: mat.map,
                color: new THREE.Color(0xffffff),
              });
              
              // Inject custom shader for phase logic
              newMat.onBeforeCompile = (shader) => {
                shader.uniforms.uPhase = { value: 0.5 };
                
                shader.vertexShader = `
                  varying vec3 vPosOverride;
                ` + shader.vertexShader;
                shader.vertexShader = shader.vertexShader.replace(
                  `#include <begin_vertex>`,
                  `#include <begin_vertex>
                   vPosOverride = normalize(position);`
                );
                
                shader.fragmentShader = `
                  uniform float uPhase;
                  varying vec3 vPosOverride;
                ` + shader.fragmentShader;
                
                shader.fragmentShader = shader.fragmentShader.replace(
                  `vec4 diffuseColor = vec4( diffuse, opacity );`,
                  `vec4 diffuseColor = vec4( diffuse, opacity );
                   
                   // Fake light direction based on uPhase to compute moon shadow
                   float angle = uPhase * 3.14159 * 2.0; 
                   vec3 lightDir = normalize(vec3(sin(angle), 0.0, cos(angle)));
                   float intensity = dot(vPosOverride, lightDir);
                   
                   // Smooth shadow mask
                   float mask = smoothstep(-0.2, 0.2, intensity);
                   
                   // Retain a baseline brightness of 0.2
                   diffuseColor.rgb *= (0.2 + mask * 0.8);
                  `
                );
                newMat.userData.shader = shader;
              };
              return newMat;
            });

            child.material = Array.isArray(oldMat) ? newMats : newMats[0];
            child.userData.hasBasicMaterial = true;
          }
        }
      });
    }
  }, [scene]);

  useFrame((state, delta) => {
    // 1. Color mapping (Overridden to solid white)
    const targetColorHex = 0xffffff;
    const targetColor = new THREE.Color(targetColorHex);
    
    // 2. Phase mapping (Lifestyle / Activity) -> modulated by w_activity
    // Smoothness / phase progression is prioritized by activity weight
    const basePhase = lifestyleScore / 100;
    const targetPhase = THREE.MathUtils.clamp(basePhase * (weights.activity / 1), 0, 1);
    
    // 3. Glow Opacity mapping (Glow intensity) -> modulated by w_sleep
    // Glow represents recovery, heavily tied to sleep impact
    const baseGlow = healthScore / 100;
    const targetOpacity = 0.1 + (baseGlow * (weights.sleep / 1)) * 0.3;
    
    // 4. Pulse Mapping (Stress) -> modulated by w_stress
    // Pulse speed and scale reflects stress fluctuations weighted by its learned importance
    const pulseScale = 1 + ((stressIndex / 200) * (weights.stress / 1));
    const pulseSpeed = (stressIndex / 100) * (weights.stress / 1); // e.g. 0.5 to 1.0

    // Compute active pulse scaling
    const scaleAnim = pulseScale + Math.sin(state.clock.elapsedTime * pulseSpeed * 5) * 0.02;

    if (outerGroup.current) {
        outerGroup.current.scale.lerp(new THREE.Vector3(scaleAnim, scaleAnim, scaleAnim), 0.1);
    }

    if (moonGroup.current) {
      moonGroup.current.traverse((child) => {
        if (child.isMesh && child.material) {
           const mats = Array.isArray(child.material) ? child.material : [child.material];
           mats.forEach(m => {
               m.color.lerp(targetColor, 0.05);
               if (m.userData.shader) {
                   const uPhase = m.userData.shader.uniforms.uPhase;
                   uPhase.value = THREE.MathUtils.lerp(uPhase.value, targetPhase, 0.05);
               }
           });
        }
      });
    }

    if (haloRef.current) {
        haloRef.current.material.color.lerp(targetColor, 0.05);
        haloRef.current.material.opacity = THREE.MathUtils.lerp(haloRef.current.material.opacity, targetOpacity, 0.05);
        
        // Halo breathes slightly independently
        const haloPulse = 1.05 + Math.sin(state.clock.elapsedTime * pulseSpeed * 5 + 1) * 0.03;
        haloRef.current.scale.lerp(new THREE.Vector3(haloPulse, haloPulse, haloPulse), 0.1);
    }
  });

  return (
    <group ref={outerGroup} position={[0, 0, 0]}>
      {/* Option B: Independent Glow Halo */}
      <mesh ref={haloRef}>
        <sphereGeometry args={[1.6, 64, 64]} />
        <meshBasicMaterial 
            transparent 
            opacity={0.2} 
            blending={THREE.AdditiveBlending} 
            depthWrite={false} 
            color={0xffffff} 
        />
      </mesh>

      <group ref={moonGroup} scale={[0.065, 0.065, 0.065]}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

useGLTF.preload('/models/moon.glb');
