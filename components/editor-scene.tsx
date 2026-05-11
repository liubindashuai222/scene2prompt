'use client'

import { Canvas, type ThreeEvent } from '@react-three/fiber'
import { Html, Line, OrbitControls, useTexture } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useStoryboardStore } from '@/store/storyboard-store'
import type { CameraRig, Character, Vec3 } from '@/lib/storyboard-types'

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

function getGroundPoint(event: ThreeEvent<PointerEvent>): Vec3 {
  const point = new THREE.Vector3()
  event.ray.intersectPlane(groundPlane, point)
  return [Number(point.x.toFixed(2)), 0, Number(point.z.toFixed(2))]
}

function ReferenceBoard({ image }: { image: string }) {
  const sourceTexture = useTexture(image)
  const texture = useMemo(() => {
    const next = sourceTexture.clone()
    next.colorSpace = THREE.SRGBColorSpace
    next.needsUpdate = true
    return next
  }, [sourceTexture])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <group position={[0, 1.8, -3.75]}>
      <mesh>
        <planeGeometry args={[6.4, 3.6]} />
        <meshBasicMaterial map={texture} transparent opacity={0.64} toneMapped={false} />
      </mesh>
      <Line points={[[-3.2, -1.8, 0.01], [3.2, -1.8, 0.01]]} color="#ffffff" lineWidth={1.4} transparent opacity={0.55} />
      <Html position={[-2.78, 1.52, 0.04]} distanceFactor={8} className="scene-label-wrap">
        <div className="scene-label reference-label">参考图：构图 / 色调 / 光影基准</div>
      </Html>
    </group>
  )
}

function Ground() {
  const mode = useStoryboardStore((state) => state.mode)
  const selected = useStoryboardStore((state) => state.selected)
  const addCharacterPathPoint = useStoryboardStore((state) => state.addCharacterPathPoint)
  const addCameraPathPoint = useStoryboardStore((state) => state.addCameraPathPoint)

  function handleDoubleClick(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    const point = getGroundPoint(event)
    if (mode === 'characterPath' && selected?.type === 'character') addCharacterPathPoint(selected.id, point)
    if (mode === 'cameraPath' && selected?.type === 'camera') addCameraPathPoint(selected.id, point)
  }

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} onDoubleClick={handleDoubleClick} receiveShadow>
      <planeGeometry args={[16, 16]} />
      <meshStandardMaterial color="#20242c" roughness={0.82} metalness={0.08} />
    </mesh>
  )
}

function PathLine({ points, color, yOffset = 0.03 }: { points: Vec3[]; color: string; yOffset?: number }) {
  if (points.length < 2) return null
  return (
    <Line
      points={points.map(([x, y, z]) => [x, y + yOffset, z])}
      color={color}
      lineWidth={3}
      transparent
      opacity={0.88}
    />
  )
}

function CharacterMarker({ character }: { character: Character }) {
  const selected = useStoryboardStore((state) => state.selected)
  const setSelected = useStoryboardStore((state) => state.setSelected)
  const updateCharacter = useStoryboardStore((state) => state.updateCharacter)
  const dragging = useRef(false)
  const isSelected = selected?.type === 'character' && selected.id === character.id

  function capture(event: ThreeEvent<PointerEvent>) {
    const target = event.target as unknown as { setPointerCapture?: (id: number) => void }
    target.setPointerCapture?.(event.pointerId)
  }

  function release(event: ThreeEvent<PointerEvent>) {
    const target = event.target as unknown as { releasePointerCapture?: (id: number) => void }
    target.releasePointerCapture?.(event.pointerId)
  }

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    dragging.current = true
    setSelected({ type: 'character', id: character.id })
    capture(event)
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current) return
    event.stopPropagation()
    updateCharacter(character.id, { position: getGroundPoint(event) })
  }

  function handlePointerUp(event: ThreeEvent<PointerEvent>) {
    dragging.current = false
    release(event)
  }

  return (
    <group position={character.position} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}>
      <mesh castShadow position={[0, 0.42, 0]}>
        <capsuleGeometry args={[0.18, 0.56, 12, 26]} />
        <meshStandardMaterial color={character.color} roughness={0.42} />
      </mesh>
      <mesh castShadow position={[0, 0.88, 0]}>
        <sphereGeometry args={[0.18, 24, 24]} />
        <meshStandardMaterial color="#ffe0cc" roughness={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.34, 0.4, 42]} />
        <meshBasicMaterial color={isSelected ? '#ffffff' : character.color} transparent opacity={isSelected ? 0.95 : 0.48} />
      </mesh>
      <group rotation={[0, (character.facing / 180) * Math.PI, 0]}>
        <Line points={[[0, 0.08, 0], [0, 0.08, -0.72]]} color="#ffffff" lineWidth={2.4} />
      </group>
      <Html position={[0, 1.35, 0]} center distanceFactor={8} className="scene-label-wrap">
        <div className={isSelected ? 'scene-label active character-label' : 'scene-label character-label'}>
          <span style={{ background: character.color }} />
          {character.name}
        </div>
      </Html>
    </group>
  )
}

function CameraMarker({ camera }: { camera: CameraRig }) {
  const selected = useStoryboardStore((state) => state.selected)
  const setSelected = useStoryboardStore((state) => state.setSelected)
  const updateCamera = useStoryboardStore((state) => state.updateCamera)
  const dragging = useRef(false)
  const isSelected = selected?.type === 'camera' && selected.id === camera.id

  function capture(event: ThreeEvent<PointerEvent>) {
    const target = event.target as unknown as { setPointerCapture?: (id: number) => void }
    target.setPointerCapture?.(event.pointerId)
  }

  function release(event: ThreeEvent<PointerEvent>) {
    const target = event.target as unknown as { releasePointerCapture?: (id: number) => void }
    target.releasePointerCapture?.(event.pointerId)
  }

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    dragging.current = true
    setSelected({ type: 'camera', id: camera.id })
    capture(event)
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current) return
    event.stopPropagation()
    const [x, , z] = getGroundPoint(event)
    updateCamera(camera.id, { position: [x, camera.position[1], z] })
  }

  function handlePointerUp(event: ThreeEvent<PointerEvent>) {
    dragging.current = false
    release(event)
  }

  return (
    <group position={camera.position} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}>
      <mesh castShadow rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.42, 0.28, 0.28]} />
        <meshStandardMaterial color={isSelected ? '#f8fafc' : '#80c7ff'} roughness={0.38} metalness={0.18} />
      </mesh>
      <mesh position={[0, -0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.18, 0.44, 4]} />
        <meshStandardMaterial color="#4b5563" roughness={0.52} />
      </mesh>
      <Line points={[[0, 0, 0], [camera.target[0] - camera.position[0], camera.target[1] - camera.position[1], camera.target[2] - camera.position[2]]]} color={isSelected ? '#ffffff' : '#80c7ff'} lineWidth={1.8} transparent opacity={0.72} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -camera.position[1] + 0.035, 0]}>
        <ringGeometry args={[0.32, 0.38, 42]} />
        <meshBasicMaterial color={isSelected ? '#ffffff' : '#80c7ff'} transparent opacity={isSelected ? 0.85 : 0.45} />
      </mesh>
      <Html position={[0, 0.78, 0]} center distanceFactor={8} className="scene-label-wrap">
        <div className={isSelected ? 'scene-label active camera-label' : 'scene-label camera-label'}>
          <span />
          {camera.name}
        </div>
      </Html>
    </group>
  )
}

function SceneObjects() {
  const scene = useStoryboardStore((state) => state.scene)
  const characters = useStoryboardStore((state) => state.characters)
  const cameras = useStoryboardStore((state) => state.cameras)

  const cameraTargetLines = useMemo(
    () =>
      cameras.map((camera) => ({
        id: camera.id,
        points: [
          [camera.target[0] - 0.18, camera.target[1], camera.target[2]],
          [camera.target[0] + 0.18, camera.target[1], camera.target[2]],
        ] as [Vec3, Vec3],
      })),
    [cameras],
  )

  return (
    <>
      {scene.referenceImage && <ReferenceBoard image={scene.referenceImage} />}
      <Ground />
      <gridHelper args={[16, 32, '#455162', '#29313d']} position={[0, 0.012, 0]} />
      <axesHelper args={[1.2]} position={[-3.8, 0.04, -3.8]} />
      {characters.map((character) => (
        <group key={character.id}>
          <PathLine points={character.path} color={character.color} />
          {character.path.map((point, index) => (
            <mesh key={`${character.id}-p-${index}`} position={[point[0], 0.08, point[2]]}>
              <sphereGeometry args={[0.07, 12, 12]} />
              <meshBasicMaterial color={character.color} />
            </mesh>
          ))}
          <CharacterMarker character={character} />
        </group>
      ))}
      {cameras.map((camera) => (
        <group key={camera.id}>
          <PathLine points={camera.path} color="#80c7ff" yOffset={0.08} />
          {camera.path.map((point, index) => (
            <mesh key={`${camera.id}-p-${index}`} position={point}>
              <sphereGeometry args={[0.065, 12, 12]} />
              <meshBasicMaterial color="#80c7ff" />
            </mesh>
          ))}
          <CameraMarker camera={camera} />
        </group>
      ))}
      {cameraTargetLines.map((line) => (
        <Line key={line.id} points={line.points} color="#ffcc66" lineWidth={2.2} transparent opacity={0.75} />
      ))}
    </>
  )
}

export function EditorScene() {
  return (
    <Canvas
      className="scene-canvas"
      camera={{ position: [4.6, 3.4, 5.7], fov: 45 }}
      dpr={[1, 2]}
      shadows
      gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <color attach="background" args={['#111722']} />
      <fog attach="fog" args={['#111722', 7.5, 16]} />
      <ambientLight intensity={0.52} />
      <directionalLight castShadow position={[4.5, 6, 5]} intensity={2.6} color="#f8ead6" shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 3, -2]} intensity={1.2} color="#9ed4ff" />
      <pointLight position={[0, 1.6, 2.2]} intensity={0.9} color="#ff667e" />
      <SceneObjects />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={3.2} maxDistance={12} maxPolarAngle={Math.PI * 0.47} />
    </Canvas>
  )
}
