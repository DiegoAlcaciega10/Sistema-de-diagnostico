import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
const NODES = [
  { position: [-4.2, 1.5, -2.4], radius: 0.55, color: '#43d4e8', detail: 0 },
  { position: [-2.4, 2.7, -3.2], radius: 0.34, color: '#1f9eb3', detail: 0 },
  { position: [-2.9, 0.1, -1.6], radius: 0.3, color: '#193b3e', detail: 0 },
  { position: [-0.9, 1.4, -2.0], radius: 0.46, color: '#1f9eb3', detail: 1 },
  { position: [1.0, 2.6, -3.4], radius: 0.26, color: '#43d4e8', detail: 0 },
  { position: [1.1, 0.4, -1.5], radius: 0.4, color: '#193b3e', detail: 0 },
  { position: [2.8, 1.7, -2.6], radius: 0.48, color: '#43d4e8', detail: 0 },
  { position: [3.6, -0.4, -1.8], radius: 0.32, color: '#1f9eb3', detail: 0 },
  { position: [0.2, -0.9, -0.9], radius: 0.24, color: '#061822', detail: 0 },
  { position: [2.2, -1.3, -2.1], radius: 0.28, color: '#1f9eb3', detail: 0 },
]

const EDGES = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [3, 4],
  [3, 5],
  [3, 8],
  [5, 6],
  [5, 8],
  [6, 7],
  [5, 9],
  [7, 9],
  [2, 8],
  [4, 6],
]

function PolyNode({ position, radius, color, detail }) {
  return (
    <group position={position}>
      <mesh>
        <icosahedronGeometry args={[radius, detail]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.16}
          roughness={0.55}
          metalness={0.15}
          flatShading
          transparent
          opacity={0.95}
        />
      </mesh>
      <mesh scale={1.07}>
        <icosahedronGeometry args={[radius, detail]} />
        <meshBasicMaterial color="#43d4e8" wireframe transparent opacity={0.16} />
      </mesh>
    </group>
  )
}

function AstGraph({ speed = 0.03 }) {
  const group = useRef(null)
  const reduce = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const edgesGeometry = useMemo(() => {
    const positions = EDGES.flatMap(([start, end]) => [...NODES[start].position, ...NODES[end].position])
    return new Float32Array(positions)
  }, [])

  useFrame((state, delta) => {
    if (!group.current || reduce) return
    group.current.rotation.y += delta * speed
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.12) * 0.08
  })

  return (
    <group ref={group} position={[0.4, 0, 0]}>
      {NODES.map((node, index) => (
        <PolyNode key={index} {...node} />
      ))}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[edgesGeometry, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#1f9eb3" transparent opacity={0.2} />
      </lineSegments>
    </group>
  )
}

/**
 * Fondo ambiental Low-Poly que evoca un Árbol de Sintaxis Abstracta (AST).
 * Se integra sobre el lienzo blanco sin interceptar la interacción.
 */
export default function LowPolyAstBackdrop({ variant = 'public' }) {
  const isPanel = variant === 'panel'
  const reduce = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      style={{ opacity: isPanel ? 0.1 : 0.25 }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_0%,rgb(236_254_255/0.55)_0%,rgb(236_254_255/0)_60%)]" />
      <Canvas
        dpr={[1, 1.5]}
        frameloop={reduce ? 'demand' : 'always'}
        camera={{ position: [0, 0.5, 10], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 6, 5]} intensity={0.9} color="#b8f1f8" />
        <pointLight position={[-6, 2, 2]} intensity={14} color="#1f9eb3" distance={22} />
        <AstGraph speed={isPanel ? 0.018 : 0.03} />
      </Canvas>
    </div>
  )
}
