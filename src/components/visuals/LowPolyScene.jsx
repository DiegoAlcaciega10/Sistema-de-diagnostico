import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'

const NODES = [
  { position: [-3.6, 1.4, -1.5], radius: 0.62, color: '#43d4e8', detail: 0 },
  { position: [-1.9, 2.6, -2.6], radius: 0.4, color: '#2dd4bf', detail: 0 },
  { position: [-2.7, -0.4, -0.8], radius: 0.34, color: '#1f9eb3', detail: 0 },
  { position: [-0.4, 1.1, -1.2], radius: 0.5, color: '#43d4e8', detail: 1 },
  { position: [0.9, 2.4, -3.0], radius: 0.3, color: '#2dd4bf', detail: 0 },
  { position: [1.2, 0.2, -0.9], radius: 0.44, color: '#1f9eb3', detail: 0 },
  { position: [2.6, 1.6, -1.8], radius: 0.52, color: '#43d4e8', detail: 0 },
  { position: [3.4, -0.3, -1.1], radius: 0.36, color: '#2dd4bf', detail: 0 },
  { position: [0.1, -0.8, -0.4], radius: 0.28, color: '#7fe4f1', detail: 0 },
  { position: [2.0, -1.2, -1.6], radius: 0.3, color: '#1f9eb3', detail: 0 },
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
          emissiveIntensity={0.22}
          roughness={0.45}
          metalness={0.2}
          flatShading
          transparent
          opacity={0.92}
        />
      </mesh>
      <mesh scale={1.06}>
        <icosahedronGeometry args={[radius, detail]} />
        <meshBasicMaterial color="#8af0ff" wireframe transparent opacity={0.18} />
      </mesh>
    </group>
  )
}

function Graph() {
  const group = useRef(null)
  const pointer = useRef({ x: 0, y: 0 })
  const reduce = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const edgesGeometry = useMemo(() => {
    const positions = EDGES.flatMap(([start, end]) => [...NODES[start].position, ...NODES[end].position])
    return positions
  }, [])

  useEffect(() => {
    if (reduce) return undefined
    const handleMove = (event) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', handleMove, { passive: true })
    return () => window.removeEventListener('pointermove', handleMove)
  }, [reduce])

  useFrame((state, delta) => {
    if (!group.current) return
    if (!reduce) group.current.rotation.y += delta * 0.04
    const targetX = pointer.current.y * 0.14
    group.current.rotation.x += (targetX - group.current.rotation.x) * 0.04
    group.current.position.x += (pointer.current.x * 0.5 - group.current.position.x) * 0.04
    group.current.position.y += (-pointer.current.y * 0.35 - group.current.position.y) * 0.04
  })

  return (
    <group ref={group} position={[0.6, 0, 0]}>
      {NODES.map((node, index) => (
        <PolyNode key={index} {...node} />
      ))}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(edgesGeometry), 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#2bb6cc" transparent opacity={0.16} />
      </lineSegments>
    </group>
  )
}

function Terrain() {
  return (
    <group position={[0, -3.2, -2]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <planeGeometry args={[34, 34, 22, 22]} />
        <meshBasicMaterial color="#1f9eb3" wireframe transparent opacity={0.12} />
      </mesh>
      <mesh position={[0, 0, -0.05]}>
        <planeGeometry args={[34, 34, 22, 22]} />
        <meshBasicMaterial color="#061822" transparent opacity={0.55} />
      </mesh>
    </group>
  )
}

export default function LowPolyScene() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <Canvas
        dpr={[1, 1.6]}
        camera={{ position: [0, 0.4, 9], fov: 46 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 6, 5]} intensity={1.1} color="#b8f1f8" />
        <pointLight position={[-6, 2, 2]} intensity={22} color="#1f9eb3" distance={20} />
        <pointLight position={[6, -2, 1]} intensity={16} color="#43d4e8" distance={18} />
        <Graph />
        <Terrain />
      </Canvas>
      <div className="absolute inset-0 bg-[radial-gradient(115%_85%_at_50%_-10%,transparent_0%,rgb(6_24_34/0.35)_55%,rgb(6_24_34/0.85)_100%)]" />
    </div>
  )
}
