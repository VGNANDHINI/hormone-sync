import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useStore from '../../store/useStore';

function Particles() {
  const ref = useRef();
  const count = 150;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 16;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    return arr;
  }, []);

  const { state } = useStore();

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.025 * (0.3 + state.activity_score * 0.7);
    }
  });

  const color = useMemo(
    () => new THREE.Color().setHSL(0.58 - state.stress_score * 0.5, 0.8, 0.6),
    [state.stress_score]
  );

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={0.05}
        transparent
        opacity={0.35 + state.activity_score * 0.4}
        sizeAttenuation
      />
    </points>
  );
}

function Ground() {
  const { state } = useStore();
  const color = useMemo(
    () => new THREE.Color().setHSL(0.55 - state.stress_score * 0.4, 0.45, 0.07 + state.sleep_score * 0.06),
    [state.stress_score, state.sleep_score]
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.7, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <meshStandardMaterial color={color} roughness={0.85} metalness={0.08} />
    </mesh>
  );
}

export default function Environment() {
  const { state } = useStore();
  const ambRef = useRef();
  const dirRef = useRef();
  const fogColorRef = useRef(new THREE.Color(0x030308));

  useFrame(() => {
    const targetAmb = 0.12 + state.sleep_score * 0.28 - state.stress_score * 0.08;
    const targetDir = 0.45 + state.sleep_score * 0.55 - state.stress_score * 0.18;

    if (ambRef.current) ambRef.current.intensity += (Math.max(0.04, targetAmb) - ambRef.current.intensity) * 0.02;
    if (dirRef.current) dirRef.current.intensity += (Math.max(0.1, targetDir)  - dirRef.current.intensity)  * 0.02;

    const hue = 0.62 - state.stress_score * 0.5;
    fogColorRef.current.setHSL(hue, 0.4, 0.03 + state.sleep_score * 0.03);
  });

  // Dynamic sky colors via hemisphere light
  const skyColor  = useMemo(() => new THREE.Color().setHSL(0.6  - state.stress_score * 0.4, 0.6, 0.55), [state.stress_score]);
  const groundColor = useMemo(() => new THREE.Color().setHSL(0.1, 0.5, 0.15), []);

  return (
    <>
      <fog attach="fog" color={fogColorRef.current} near={9} far={24 - state.stress_score * 10} />
      <color attach="background" args={['#030308']} />

      <ambientLight ref={ambRef} intensity={0.18} color="#8080ff" />
      <hemisphereLight args={[skyColor, groundColor, 0.4]} />
      <directionalLight
        ref={dirRef}
        intensity={0.65}
        position={[3, 6, 4]}
        castShadow
        shadow-mapSize={[1024, 1024]}
        color={new THREE.Color().setHSL(0.12 - state.stress_score * 0.08, 0.5, 0.9)}
      />
      <pointLight position={[0, 2.5, 0]} intensity={0.6 + state.sleep_score * 0.5} color="#00e5ff" distance={7} decay={2} />
      <pointLight position={[-2, 0, 2]} intensity={0.2} color={`hsl(${Math.round((0.58 - state.stress_score * 0.5) * 360)}, 80%, 60%)`} distance={5} decay={2} />

      <Particles />
      <Ground />
    </>
  );
}
