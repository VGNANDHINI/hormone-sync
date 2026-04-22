import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Procedural vertex and fragment shaders for the energy aura
const vertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform float time;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    
    // Slight breathing animation
    vec3 pos = position;
    pos.x += sin(time * 2.0 + pos.y * 5.0) * 0.02;
    pos.z += cos(time * 2.5 + pos.y * 5.0) * 0.02;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform float time;
  uniform vec3 color1;
  uniform vec3 color2;

  void main() {
    // Fresnel effect
    vec3 viewDirection = normalize(cameraPosition - vPosition);
    float fresnel = dot(viewDirection, vNormal);
    fresnel = saturate(1.0 - fresnel);
    fresnel = pow(fresnel, 3.0);

    // Energy pulse
    float pulse = sin(vPosition.y * 10.0 - time * 3.0) * 0.5 + 0.5;
    
    // Mix colors based on position and time
    vec3 finalColor = mix(color1, color2, vPosition.y + 0.5);
    finalColor += fresnel * 0.8; // Add glow to edges
    finalColor *= pulse * 0.5 + 0.5; // Apply pulse

    gl_FragColor = vec4(finalColor, 0.85);
  }
`;

export default function EnergyAvatar() {
  const materialRef = useRef();

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.time.value = state.clock.elapsedTime;
    }
  });

  return (
    <group position={[0, -0.6, 0]}>
      {/* Abstract Feminine Silhouette composed of basic shapes */}
      {/* Torso/Hips */}
      <mesh position={[0, 0.4, 0]} scale={[1, 1.1, 0.8]}>
        <sphereGeometry args={[0.35, 64, 64]} />
        <shaderMaterial 
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent={true}
          side={THREE.DoubleSide}
          uniforms={{
            time: { value: 0 },
            color1: { value: new THREE.Color('#ff0066') }, // Vibrant pink
            color2: { value: new THREE.Color('#00e5ff') }  // Cyan/Blue
          }}
        />
      </mesh>
      
      {/* Waist/Upper Torso */}
      <mesh position={[0, 0.9, 0]} scale={[0.85, 1.2, 0.7]}>
        <capsuleGeometry args={[0.25, 0.3, 32, 64]} />
        <shaderMaterial 
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent={true}
          side={THREE.DoubleSide}
          uniforms={{
            time: { value: 0 },
            color1: { value: new THREE.Color('#ff0066') },
            color2: { value: new THREE.Color('#00e5ff') }
          }}
        />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.45, 0]}>
        <sphereGeometry args={[0.22, 64, 64]} />
        <shaderMaterial 
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent={true}
          side={THREE.DoubleSide}
          uniforms={{
            time: { value: 0 },
            color1: { value: new THREE.Color('#ff0066') },
            color2: { value: new THREE.Color('#00e5ff') }
          }}
        />
      </mesh>

      {/* Outer Aura */}
      <mesh position={[0, 0.9, 0]}>
        <capsuleGeometry args={[0.6, 1.2, 32, 64]} />
        <meshPhysicalMaterial 
          color="#00e5ff"
          emissive="#ff0066"
          emissiveIntensity={0.2}
          transmission={0.95}
          opacity={0.3}
          transparent={true}
          roughness={0.1}
          metalness={0.1}
        />
      </mesh>
    </group>
  );
}
