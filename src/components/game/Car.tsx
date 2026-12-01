import { forwardRef } from "react";
import type { Group } from "three";

const Wheel = ({ x, z }: { x: number; z: number }) => (
  <group position={[x, 0.42, z]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.42, 0.42, 0.34, 18]} />
      <meshStandardMaterial color="#111" roughness={0.8} />
    </mesh>
    <mesh rotation={[0, 0, Math.PI / 2]} position={[x > 0 ? 0.18 : -0.18, 0, 0]}>
      <cylinderGeometry args={[0.26, 0.26, 0.02, 12]} />
      <meshStandardMaterial color="#bbb" metalness={0.9} roughness={0.25} />
    </mesh>
  </group>
);

export const Car = forwardRef<Group, { color: string }>(function Car({ color }, ref) {
  return (
    <group ref={ref}>
      <group>
        {/* lower body */}
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[1.9, 0.5, 4.3]} />
          <meshPhysicalMaterial color={color} metalness={0.6} roughness={0.25} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>
        {/* hood slope */}
        <mesh position={[0, 0.9, 1.25]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[1.8, 0.12, 1.6]} />
          <meshPhysicalMaterial color={color} metalness={0.6} roughness={0.25} clearcoat={1} />
        </mesh>
        {/* cabin */}
        <mesh position={[0, 1.12, -0.35]}>
          <boxGeometry args={[1.55, 0.5, 1.9]} />
          <meshPhysicalMaterial color="#0d1220" metalness={0.9} roughness={0.05} />
        </mesh>
        {/* spoiler */}
        <mesh position={[0, 1.25, -2.0]}>
          <boxGeometry args={[1.9, 0.08, 0.45]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <mesh position={[0.7, 1.05, -2.0]}><boxGeometry args={[0.08, 0.35, 0.2]} /><meshStandardMaterial color="#111" /></mesh>
        <mesh position={[-0.7, 1.05, -2.0]}><boxGeometry args={[0.08, 0.35, 0.2]} /><meshStandardMaterial color="#111" /></mesh>
        {/* lights */}
        <mesh position={[0.6, 0.7, 2.16]}><boxGeometry args={[0.5, 0.14, 0.04]} /><meshStandardMaterial color="#fff" emissive="#fff6d0" emissiveIntensity={3} /></mesh>
        <mesh position={[-0.6, 0.7, 2.16]}><boxGeometry args={[0.5, 0.14, 0.04]} /><meshStandardMaterial color="#fff" emissive="#fff6d0" emissiveIntensity={3} /></mesh>
        <mesh position={[0, 0.75, -2.16]}><boxGeometry args={[1.6, 0.1, 0.04]} /><meshStandardMaterial color="#f00" emissive="#ff1a1a" emissiveIntensity={3} /></mesh>
        <Wheel x={0.95} z={1.35} /><Wheel x={-0.95} z={1.35} /><Wheel x={0.95} z={-1.35} /><Wheel x={-0.95} z={-1.35} />
      </group>
    </group>
  );
});
