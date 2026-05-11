'use client'

import { ChangeEvent, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import {
  Camera,
  Clipboard,
  Crosshair,
  ImagePlus,
  MousePointer2,
  Plus,
  RotateCcw,
  Route,
  Sparkles,
  Trash2,
  UserRound,
  Video,
} from 'lucide-react'
import { EditorScene } from '@/components/editor-scene'
import { useStoryboardStore } from '@/store/storyboard-store'
import type { CameraRig, Character, Vec3 } from '@/lib/storyboard-types'

const shotSizes: CameraRig['shotSize'][] = ['远景', '全景', '中景', '近景', '特写']
const cameraAngles: CameraRig['angle'][] = ['平拍', '俯视', '仰视', '高角度俯拍', '低角度仰拍']
const framings: CameraRig['framing'][] = ['全身', '上半身', '下半身', '面部特写', '背影', '侧影']
const moves: CameraRig['movement'][] = ['固定机位', '缓慢推进', '后拉', '横移', '环绕', '跟拍', '升降']

function parseNumber(value: string, fallback: number) {
  const next = Number(value)
  return Number.isFinite(next) ? next : fallback
}

function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function Field({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={clsx('field', className)}>
      <span>{label}</span>
      {children}
    </label>
  )
}

function VecFields({
  label,
  value,
  onChange,
  yLocked,
}: {
  label: string
  value: Vec3
  onChange: (value: Vec3) => void
  yLocked?: boolean
}) {
  return (
    <div className="vector-field">
      <span>{label}</span>
      {(['x', 'y', 'z'] as const).map((axis, index) => (
        <input
          key={axis}
          aria-label={`${label} ${axis}`}
          type="number"
          step="0.1"
          value={value[index]}
          disabled={yLocked && axis === 'y'}
          onChange={(event) => {
            const next = [...value] as Vec3
            next[index] = parseNumber(event.target.value, value[index])
            onChange(next)
          }}
        />
      ))}
    </div>
  )
}

function ToolButton({
  active,
  title,
  children,
  onClick,
}: {
  active?: boolean
  title: string
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <button type="button" className={clsx('icon-button', active && 'active')} title={title} aria-label={title} onClick={onClick}>
      {children}
    </button>
  )
}

function CharacterInspector({ character }: { character: Character }) {
  const updateCharacter = useStoryboardStore((state) => state.updateCharacter)
  const clearCharacterPath = useStoryboardStore((state) => state.clearCharacterPath)
  const setSide = (x: number) => updateCharacter(character.id, { position: [x, character.position[1], character.position[2]] })
  const setDepth = (z: number) => updateCharacter(character.id, { position: [character.position[0], character.position[1], z] })

  return (
    <div className="inspector-section">
      <div className="section-title">
        <UserRound size={16} />
        <span>{character.name}</span>
      </div>
      <Field label="名称">
        <input value={character.name} onChange={(event) => updateCharacter(character.id, { name: event.target.value })} />
      </Field>
      <Field label="身份">
        <input value={character.role} onChange={(event) => updateCharacter(character.id, { role: event.target.value })} />
      </Field>
      <div className="quick-control">
        <span>画面站位</span>
        <div>
          <button type="button" onClick={() => setSide(-1.6)}>左侧</button>
          <button type="button" onClick={() => setSide(0)}>中央</button>
          <button type="button" onClick={() => setSide(1.6)}>右侧</button>
        </div>
        <div>
          <button type="button" onClick={() => setDepth(1.6)}>前景</button>
          <button type="button" onClick={() => setDepth(0)}>中景</button>
          <button type="button" onClick={() => setDepth(-1.6)}>背景</button>
        </div>
      </div>
      <div className="editor-only">
        <span>编辑器坐标</span>
        <VecFields label="站位" value={character.position} yLocked onChange={(position) => updateCharacter(character.id, { position })} />
      </div>
      <Field label="朝向">
        <input
          type="number"
          min="-180"
          max="180"
          value={character.facing}
          onChange={(event) => updateCharacter(character.id, { facing: parseNumber(event.target.value, character.facing) })}
        />
      </Field>
      <Field label="动作">
        <textarea value={character.action} rows={3} onChange={(event) => updateCharacter(character.id, { action: event.target.value })} />
      </Field>
      <button type="button" className="subtle-button" onClick={() => clearCharacterPath(character.id)}>
        清空人物轨迹
      </button>
    </div>
  )
}

function CameraInspector({ camera }: { camera: CameraRig }) {
  const updateCamera = useStoryboardStore((state) => state.updateCamera)
  const clearCameraPath = useStoryboardStore((state) => state.clearCameraPath)

  return (
    <div className="inspector-section">
      <div className="section-title">
        <Camera size={16} />
        <span>{camera.name}</span>
      </div>
      <Field label="名称">
        <input value={camera.name} onChange={(event) => updateCamera(camera.id, { name: event.target.value })} />
      </Field>
      <div className="two-columns">
        <Field label="景别">
          <select value={camera.shotSize} onChange={(event) => updateCamera(camera.id, { shotSize: event.target.value as CameraRig['shotSize'] })}>
            {shotSizes.map((size) => (
              <option key={size}>{size}</option>
            ))}
          </select>
        </Field>
        <Field label="视角">
          <select value={camera.angle} onChange={(event) => updateCamera(camera.id, { angle: event.target.value as CameraRig['angle'] })}>
            {cameraAngles.map((angle) => (
              <option key={angle}>{angle}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="构图">
        <select value={camera.framing} onChange={(event) => updateCamera(camera.id, { framing: event.target.value as CameraRig['framing'] })}>
          {framings.map((framing) => (
            <option key={framing}>{framing}</option>
          ))}
        </select>
      </Field>
      <Field label="运镜">
        <select value={camera.movement} onChange={(event) => updateCamera(camera.id, { movement: event.target.value as CameraRig['movement'] })}>
          {moves.map((move) => (
            <option key={move}>{move}</option>
          ))}
        </select>
      </Field>
      <div className="editor-only">
        <span>编辑器空间</span>
        <VecFields label="机位" value={camera.position} onChange={(position) => updateCamera(camera.id, { position })} />
        <VecFields label="看向" value={camera.target} onChange={(target) => updateCamera(camera.id, { target })} />
      </div>
      <button type="button" className="subtle-button" onClick={() => clearCameraPath(camera.id)}>
        清空机位轨迹
      </button>
    </div>
  )
}

function ObjectPanel() {
  const characters = useStoryboardStore((state) => state.characters)
  const cameras = useStoryboardStore((state) => state.cameras)
  const selected = useStoryboardStore((state) => state.selected)
  const setSelected = useStoryboardStore((state) => state.setSelected)

  return (
    <section className="inspector-section object-section">
      <div className="section-title">
        <Video size={16} />
        <span>对象</span>
      </div>
      <div className="object-list">
        {characters.map((character) => (
          <button
            key={character.id}
            type="button"
            className={clsx(selected?.type === 'character' && selected.id === character.id && 'active')}
            onClick={() => setSelected({ type: 'character', id: character.id })}
          >
            <span className="object-dot" style={{ background: character.color }} />
            <UserRound size={15} />
            <span>{character.name}</span>
          </button>
        ))}
        {cameras.map((camera) => (
          <button
            key={camera.id}
            type="button"
            className={clsx(selected?.type === 'camera' && selected.id === camera.id && 'active')}
            onClick={() => setSelected({ type: 'camera', id: camera.id })}
          >
            <span className="object-dot camera-dot" />
            <Camera size={15} />
            <span>{camera.name}</span>
            <small>{camera.shotSize}</small>
          </button>
        ))}
      </div>
    </section>
  )
}

function TimelinePanel() {
  const timeline = useStoryboardStore((state) => state.timeline)
  const cameras = useStoryboardStore((state) => state.cameras)
  const characters = useStoryboardStore((state) => state.characters)
  const selected = useStoryboardStore((state) => state.selected)
  const setSelected = useStoryboardStore((state) => state.setSelected)
  const addTimelineSegment = useStoryboardStore((state) => state.addTimelineSegment)
  const updateTimelineSegment = useStoryboardStore((state) => state.updateTimelineSegment)
  const removeTimelineSegment = useStoryboardStore((state) => state.removeTimelineSegment)

  return (
    <section className="timeline-bar">
      <div className="timeline-head">
        <div className="section-title">
          <Video size={16} />
          <span>时间轴</span>
        </div>
        <button type="button" className="compact-button" onClick={addTimelineSegment}>
          <Plus size={15} />
          新段落
        </button>
      </div>
      <div className="timeline-list">
        {timeline.map((segment) => (
          <div
            key={segment.id}
            className={clsx('timeline-item', selected?.type === 'timeline' && selected.id === segment.id && 'active')}
            onClick={() => setSelected({ type: 'timeline', id: segment.id })}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter') setSelected({ type: 'timeline', id: segment.id })
            }}
          >
            <input
              aria-label="开始时间"
              type="number"
              step="0.5"
              value={segment.start}
              onChange={(event) => updateTimelineSegment(segment.id, { start: parseNumber(event.target.value, segment.start) })}
            />
            <span>-</span>
            <input
              aria-label="结束时间"
              type="number"
              step="0.5"
              value={segment.end}
              onChange={(event) => updateTimelineSegment(segment.id, { end: parseNumber(event.target.value, segment.end) })}
            />
            <select
              aria-label="选择机位"
              value={segment.cameraId}
              onChange={(event) => updateTimelineSegment(segment.id, { cameraId: event.target.value })}
            >
              {cameras.map((camera) => (
                <option key={camera.id} value={camera.id}>
                  {camera.name}
                </option>
              ))}
            </select>
            <select
              aria-label="选择人物"
              value={segment.characterId}
              onChange={(event) => updateTimelineSegment(segment.id, { characterId: event.target.value })}
            >
              {characters.map((character) => (
                <option key={character.id} value={character.id}>
                  {character.name}
                </option>
              ))}
            </select>
            <input
              aria-label="段落动作"
              value={segment.action}
              onChange={(event) => updateTimelineSegment(segment.id, { action: event.target.value })}
            />
            <input
              aria-label="段落运镜"
              value={segment.cameraMove}
              onChange={(event) => updateTimelineSegment(segment.id, { cameraMove: event.target.value })}
            />
            <span
              role="button"
              tabIndex={0}
              className="delete-chip"
              onClick={(event) => {
                event.stopPropagation()
                removeTimelineSegment(segment.id)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') removeTimelineSegment(segment.id)
              }}
            >
              <Trash2 size={14} />
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

export function StoryboardEditor() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const scene = useStoryboardStore((state) => state.scene)
  const characters = useStoryboardStore((state) => state.characters)
  const cameras = useStoryboardStore((state) => state.cameras)
  const selected = useStoryboardStore((state) => state.selected)
  const mode = useStoryboardStore((state) => state.mode)
  const prompt = useStoryboardStore((state) => state.prompt)
  const setMode = useStoryboardStore((state) => state.setMode)
  const updateScene = useStoryboardStore((state) => state.updateScene)
  const setReferenceImage = useStoryboardStore((state) => state.setReferenceImage)
  const addCharacter = useStoryboardStore((state) => state.addCharacter)
  const addCamera = useStoryboardStore((state) => state.addCamera)
  const reset = useStoryboardStore((state) => state.reset)
  const [copied, setCopied] = useState(false)

  const selectedCharacter = useMemo(
    () => (selected?.type === 'character' ? characters.find((character) => character.id === selected.id) : null),
    [characters, selected],
  )
  const selectedCamera = useMemo(
    () => (selected?.type === 'camera' ? cameras.find((camera) => camera.id === selected.id) : null),
    [cameras, selected],
  )
  const modeHint =
    mode === 'select'
      ? '选择模式：点击或拖动人物/机位，右侧调整镜头语言'
      : mode === 'characterPath'
        ? '人物轨迹：先在对象列表选人物，再双击地面添加路径点'
        : '机位轨迹：先在对象列表选机位，再双击地面添加机位路径点'

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const image = await readImage(file)
    setReferenceImage(image)
    event.target.value = ''
  }

  async function copyPrompt() {
    await navigator.clipboard.writeText(prompt)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Sparkles size={19} />
          <div>
            <strong>Scene2Prompt</strong>
            <span>{scene.title}</span>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="compact-button" onClick={() => fileInputRef.current?.click()}>
            <ImagePlus size={16} />
            参考图
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden-input" onChange={handleFile} />
          <button type="button" className="compact-button" onClick={reset}>
            <RotateCcw size={16} />
            重置
          </button>
        </div>
      </header>

      <main className="workspace">
        <aside className="tool-rail" aria-label="编辑工具">
          <ToolButton title="选择" active={mode === 'select'} onClick={() => setMode('select')}>
            <MousePointer2 size={20} />
          </ToolButton>
          <ToolButton title="人物轨迹" active={mode === 'characterPath'} onClick={() => setMode('characterPath')}>
            <Route size={20} />
          </ToolButton>
          <ToolButton title="机位轨迹" active={mode === 'cameraPath'} onClick={() => setMode('cameraPath')}>
            <Crosshair size={20} />
          </ToolButton>
          <div className="rail-divider" />
          <ToolButton title="添加人物" onClick={addCharacter}>
            <UserRound size={20} />
          </ToolButton>
          <ToolButton title="添加机位" onClick={addCamera}>
            <Camera size={20} />
          </ToolButton>
        </aside>

        <section className="scene-stage" aria-label="3D 分镜编辑器">
          <EditorScene />
          <div className="scene-guide">
            <strong>{mode === 'select' ? '选择' : mode === 'characterPath' ? '人物轨迹' : '机位轨迹'}</strong>
            <span>{modeHint}</span>
          </div>
          <div className="scene-status">
            <span>{mode === 'select' ? '选择' : mode === 'characterPath' ? '人物轨迹' : '机位轨迹'}</span>
            <span>{characters.length} 人物</span>
            <span>{cameras.length} 机位</span>
            <span>{scene.referenceImage ? '参考图已启用' : '未上传参考图'}</span>
          </div>
        </section>

        <aside className="side-panel">
          <div className="panel-scroll">
            <section className="inspector-section">
              <div className="section-title">
                <Sparkles size={16} />
                <span>场景</span>
              </div>
              <Field label="标题">
                <input value={scene.title} onChange={(event) => updateScene({ title: event.target.value })} />
              </Field>
              <Field label="时长">
                <input type="number" min="1" max="60" value={scene.duration} onChange={(event) => updateScene({ duration: parseNumber(event.target.value, scene.duration) })} />
              </Field>
              <Field label="环境">
                <textarea value={scene.environment} rows={3} onChange={(event) => updateScene({ environment: event.target.value })} />
              </Field>
              <Field label="色调">
                <textarea value={scene.colorTone} rows={2} onChange={(event) => updateScene({ colorTone: event.target.value })} />
              </Field>
              <Field label="光线">
                <textarea value={scene.lighting} rows={2} onChange={(event) => updateScene({ lighting: event.target.value })} />
              </Field>
              <Field label="风格">
                <textarea value={scene.style} rows={2} onChange={(event) => updateScene({ style: event.target.value })} />
              </Field>
              {scene.referenceImage && (
                <div className="reference-card">
                  <div className="reference-thumb" style={{ backgroundImage: `url(${scene.referenceImage})` }} aria-label="上传的参考图" />
                  <div>
                    <strong>参考图已参与 Prompt</strong>
                    <span>作为构图、主体比例、色调、材质和光影氛围依据。</span>
                  </div>
                </div>
              )}
            </section>

            <ObjectPanel />
            {selectedCharacter && <CharacterInspector character={selectedCharacter} />}
            {selectedCamera && <CameraInspector camera={selectedCamera} />}

            <section className="prompt-section">
              <div className="section-title prompt-title">
                <Clipboard size={16} />
                <span>Prompt</span>
                <button type="button" className="copy-button" onClick={copyPrompt}>
                  {copied ? '已复制' : '复制'}
                </button>
              </div>
              <textarea className="prompt-output" value={prompt} readOnly rows={18} />
            </section>
          </div>
        </aside>
      </main>

      <TimelinePanel />
    </div>
  )
}
