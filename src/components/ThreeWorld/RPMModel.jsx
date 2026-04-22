import React, { useEffect } from 'react';
import { useGLTF } from '@react-three/drei';

export default function RPMModel({ url }) {
  const { scene } = useGLTF(url);

  useEffect(() => {
    if (scene) {
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 1.5;
          }
        }
      });
    }
  }, [scene]);

  return (
    <primitive 
      object={scene} 
      position={[0, -1, 0]} 
      scale={[1.2, 1.2, 1.2]} 
    />
  );
}
