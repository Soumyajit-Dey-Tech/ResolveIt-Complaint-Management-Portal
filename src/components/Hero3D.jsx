import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { MeshDistortMaterial, Stars, OrbitControls } from '@react-three/drei';

function FloatingShape({ position, color, scale = 1 }) {
  return (
    <mesh position={position} scale={scale}>
      <icosahedronGeometry args={[1, 1]} />
      <MeshDistortMaterial color={color} distort={0.4} speed={0} roughness={0.2} metalness={0.8} />
    </mesh>
  );
}

function RotatingTorus() {
  return (
    <mesh position={[2.5, 0, -1]} scale={0.8}>
      <torusGeometry args={[1, 0.35, 16, 48]} />
      <meshStandardMaterial color="#24483F" metalness={0.9} roughness={0.1} emissive="#1a3630" emissiveIntensity={0.3} />
    </mesh>
  );
}

export default function Hero3D() {
  return (
    <div style={{ width: '100%', height: 420, borderRadius: 16, overflow: 'hidden', background: 'radial-gradient(circle at 30% 30%, #e8f0ed, #F7F8F5)' }}>
      <Canvas camera={{ position: [0, 0, 6], fov: 50 }} dpr={[1, 2]}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={1.2} />
        <pointLight position={[-5, -5, -5]} intensity={0.5} color="#24483F" />
        <Stars radius={50} depth={50} count={800} factor={3} saturation={0} fade speed={0} />
        <FloatingShape position={[-2, 1, 0]} color="#24483F" scale={0.9} />
        <FloatingShape position={[0, -1.2, 1]} color="#4a7c6f" scale={1.1} />
        <FloatingShape position={[1.5, 1.5, -0.5]} color="#6E7972" scale={0.7} />
        <RotatingTorus />
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>
    </div>
  );
}