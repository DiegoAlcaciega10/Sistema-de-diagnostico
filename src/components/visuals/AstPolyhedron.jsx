import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

function usePrefersReducedMotion() {
 const [reduce, setReduce] = useState(() => {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
 })
 useEffect(() => {
  if (typeof window === 'undefined' || !window.matchMedia) return undefined
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onChange = (event) => setReduce(event.matches)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
 }, [])
 return reduce
}

function Rig({ reduce }) {
 const group = useRef(null)
 const core = useRef(null)
 const cage = useRef(null)
 const target = useRef({ x: 0, y: 0 })
 const current = useRef({ x: 0, y: 0 })

 const cageGeometry = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.18, 0)), [])

 useFrame((_, delta) => {
  if (!group.current) return
  // suavizado del puntero
  current.current.x += (target.current.x - current.current.x) * 0.08
  current.current.y += (target.current.y - current.current.y) * 0.08
  group.current.rotation.x = current.current.y * 0.55
  group.current.rotation.y = current.current.x * 0.55

  if (reduce) return
  if (core.current) {
   core.current.rotation.y += delta * 0.22
   core.current.rotation.x += delta * 0.08
  }
  if (cage.current) {
   cage.current.rotation.y -= delta * 0.14
   cage.current.rotation.x -= delta * 0.05
  }
 })

 return (
  <group
   ref={group}
   onPointerMove={(e) => {
    // coordenadas locales [-1,1] aprox según el plano de interacción
    const x = (e.point.x / 1.6)
    const y = (-e.point.y / 1.6)
    target.current = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) }
   }}
   onPointerLeave={() => {
    target.current = { x: 0, y: 0 }
   }}
  >
   {/* plano invisible para capturar el puntero en todo el contenedor */}
   <mesh>
    <planeGeometry args={[4, 4]} />
    <meshBasicMaterial transparent opacity={0} />
   </mesh>

   <mesh ref={core}>
    <octahedronGeometry args={[0.82, 0]} />
    <meshStandardMaterial color="#122338" roughness={0.42} metalness={0.12} flatShading />
   </mesh>

   <lineSegments ref={cage} geometry={cageGeometry}>
    <lineBasicMaterial color="#3B6682" transparent opacity={0.65} />
   </lineSegments>
  </group>
 )
}

/**
 * Poliedro AST arquitectónico (decorativo). WebGL transparente.
 * size: 84 (portada) | 68 (cabecera panel).
 */
export default function AstPolyhedron({ size = 84, className = '' }) {
 const reduce = usePrefersReducedMotion()
 return (
  <div
   className={`relative shrink-0 overflow-hidden bg-[#FFFFFF] ${className}`}
   style={{ width: size, height: size }}
   aria-hidden="true"
  >
   <Canvas
    dpr={[1, 1.5]}
    frameloop={reduce ? 'demand' : 'always'}
    camera={{ position: [0, 0, 4.2], fov: 38 }}
    gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
    onCreated={({ gl }) => { gl.setClearColor(0x000000, 0) }}
   >
    <ambientLight intensity={0.85} color="#F6F4EF" />
    <directionalLight position={[3, 4, 5]} intensity={1.1} color="#FFFFFF" />
    <directionalLight position={[-4, -2, 3]} intensity={0.55} color="#D87A4A" />
    <Rig reduce={reduce} />
   </Canvas>
  </div>
 )
}
