'use client'

import { create } from 'zustand'
import { generatePrompt } from '@/lib/prompt'
import type { CameraRig, Character, EditorMode, SceneSettings, Selection, TimelineSegment, Vec3 } from '@/lib/storyboard-types'

const colors = ['#ee6b6e', '#4f8df5', '#2fa66f', '#c07a2f', '#8b5cf6']

const initialCharacters: Character[] = [
  {
    id: 'char-1',
    name: '人物 A',
    role: '主角',
    position: [-1.4, 0, 0.4],
    facing: 25,
    action: '从画面左侧走向中央，停下后回头看向镜头',
    color: colors[0],
    path: [
      [-1.4, 0, 0.4],
      [-0.4, 0, 0],
      [0.7, 0, -0.6],
    ],
  },
]

const initialCameras: CameraRig[] = [
  {
    id: 'cam-1',
    name: '1 号机',
    position: [0, 1.6, 4.2],
    target: [-0.4, 1.1, 0],
    focalLength: 35,
    shotSize: '中景',
    angle: '平拍',
    framing: '上半身',
    movement: '缓慢推进',
    path: [
      [0, 1.6, 4.2],
      [0.1, 1.55, 3.2],
    ],
  },
  {
    id: 'cam-2',
    name: '2 号机',
    position: [-3.2, 1.1, 1.8],
    target: [0.2, 1, -0.2],
    focalLength: 50,
    shotSize: '近景',
    angle: '低角度仰拍',
    framing: '面部特写',
    movement: '跟拍',
    path: [
      [-3.2, 1.1, 1.8],
      [-2.2, 1.1, 0.8],
      [-1.2, 1.1, -0.1],
    ],
  },
]

const initialTimeline: TimelineSegment[] = [
  {
    id: 'seg-1',
    start: 0,
    end: 3,
    cameraId: 'cam-1',
    characterId: 'char-1',
    action: '人物从左侧进入画面，向中央移动',
    cameraMove: '缓慢推进，保持中景构图',
  },
  {
    id: 'seg-2',
    start: 3,
    end: 6,
    cameraId: 'cam-2',
    characterId: 'char-1',
    action: '人物停下并回头看向镜头',
    cameraMove: '低角度跟拍到近景',
  },
]

const initialScene: SceneSettings = {
  title: '雨夜街角分镜',
  duration: 6,
  environment: '雨夜街角，湿润地面反射霓虹灯，背景有远处车灯和轻雾',
  colorTone: '冷蓝绿色环境光，人物面部有暖色侧光',
  lighting: '柔和电影光，地面高光明显，背景略微虚化',
  style: '真实电影感，稳定构图，轻微手持质感',
  referenceImage: '',
}

type StoryboardStore = {
  scene: SceneSettings
  characters: Character[]
  cameras: CameraRig[]
  timeline: TimelineSegment[]
  selected: Selection
  mode: EditorMode
  prompt: string
  setMode: (mode: EditorMode) => void
  setSelected: (selection: Selection) => void
  updateScene: (patch: Partial<SceneSettings>) => void
  setReferenceImage: (image: string) => void
  addCharacter: () => void
  updateCharacter: (id: string, patch: Partial<Character>) => void
  addCharacterPathPoint: (id: string, point: Vec3) => void
  clearCharacterPath: (id: string) => void
  addCamera: () => void
  updateCamera: (id: string, patch: Partial<CameraRig>) => void
  addCameraPathPoint: (id: string, point: Vec3) => void
  clearCameraPath: (id: string) => void
  addTimelineSegment: () => void
  updateTimelineSegment: (id: string, patch: Partial<TimelineSegment>) => void
  removeTimelineSegment: (id: string) => void
  reset: () => void
}

function makePrompt(scene: SceneSettings, characters: Character[], cameras: CameraRig[], timeline: TimelineSegment[]) {
  return generatePrompt({ scene, characters, cameras, timeline })
}

function nextId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}`
}

export const useStoryboardStore = create<StoryboardStore>((set) => ({
  scene: initialScene,
  characters: initialCharacters,
  cameras: initialCameras,
  timeline: initialTimeline,
  selected: { type: 'character', id: 'char-1' },
  mode: 'select',
  prompt: makePrompt(initialScene, initialCharacters, initialCameras, initialTimeline),
  setMode: (mode) => set({ mode }),
  setSelected: (selected) => set({ selected }),
  updateScene: (patch) =>
    set((state) => {
      const scene = { ...state.scene, ...patch }
      return { scene, prompt: makePrompt(scene, state.characters, state.cameras, state.timeline) }
    }),
  setReferenceImage: (image) =>
    set((state) => {
      const scene = { ...state.scene, referenceImage: image }
      return { scene, prompt: makePrompt(scene, state.characters, state.cameras, state.timeline) }
    }),
  addCharacter: () =>
    set((state) => {
      const index = state.characters.length
      const character: Character = {
        id: nextId('char'),
        name: `人物 ${String.fromCharCode(65 + index)}`,
        role: '角色',
        position: [-1 + index * 0.6, 0, 0.8 - index * 0.4],
        facing: 0,
        action: '保持自然动作',
        color: colors[index % colors.length],
        path: [],
      }
      const characters = [...state.characters, character]
      return {
        characters,
        selected: { type: 'character', id: character.id },
        prompt: makePrompt(state.scene, characters, state.cameras, state.timeline),
      }
    }),
  updateCharacter: (id, patch) =>
    set((state) => {
      const characters = state.characters.map((character) => (character.id === id ? { ...character, ...patch } : character))
      return { characters, prompt: makePrompt(state.scene, characters, state.cameras, state.timeline) }
    }),
  addCharacterPathPoint: (id, point) =>
    set((state) => {
      const characters = state.characters.map((character) => (character.id === id ? { ...character, path: [...character.path, point] } : character))
      return { characters, prompt: makePrompt(state.scene, characters, state.cameras, state.timeline) }
    }),
  clearCharacterPath: (id) =>
    set((state) => {
      const characters = state.characters.map((character) => (character.id === id ? { ...character, path: [] } : character))
      return { characters, prompt: makePrompt(state.scene, characters, state.cameras, state.timeline) }
    }),
  addCamera: () =>
    set((state) => {
      const index = state.cameras.length
      const camera: CameraRig = {
        id: nextId('cam'),
        name: `${index + 1} 号机`,
        position: [2.8 - index * 0.8, 1.4, 3 - index * 0.6],
        target: [0, 1, 0],
        focalLength: 35,
        shotSize: '中景',
        angle: '平拍',
        framing: '上半身',
        movement: '固定机位',
        path: [],
      }
      const cameras = [...state.cameras, camera]
      return {
        cameras,
        selected: { type: 'camera', id: camera.id },
        prompt: makePrompt(state.scene, state.characters, cameras, state.timeline),
      }
    }),
  updateCamera: (id, patch) =>
    set((state) => {
      const cameras = state.cameras.map((camera) => (camera.id === id ? { ...camera, ...patch } : camera))
      return { cameras, prompt: makePrompt(state.scene, state.characters, cameras, state.timeline) }
    }),
  addCameraPathPoint: (id, point) =>
    set((state) => {
      const elevated: Vec3 = [point[0], byCameraHeight(state.cameras, id), point[2]]
      const cameras = state.cameras.map((camera) => (camera.id === id ? { ...camera, path: [...camera.path, elevated] } : camera))
      return { cameras, prompt: makePrompt(state.scene, state.characters, cameras, state.timeline) }
    }),
  clearCameraPath: (id) =>
    set((state) => {
      const cameras = state.cameras.map((camera) => (camera.id === id ? { ...camera, path: [] } : camera))
      return { cameras, prompt: makePrompt(state.scene, state.characters, cameras, state.timeline) }
    }),
  addTimelineSegment: () =>
    set((state) => {
      const last = state.timeline[state.timeline.length - 1]
      const start = last ? last.end : 0
      const end = Math.min(state.scene.duration, start + 2)
      const segment: TimelineSegment = {
        id: nextId('seg'),
        start,
        end: end > start ? end : start + 2,
        cameraId: state.cameras[0]?.id ?? '',
        characterId: state.characters[0]?.id ?? '',
        action: '补充人物动作',
        cameraMove: '补充相机运镜',
      }
      const timeline = [...state.timeline, segment]
      return {
        timeline,
        selected: { type: 'timeline', id: segment.id },
        prompt: makePrompt(state.scene, state.characters, state.cameras, timeline),
      }
    }),
  updateTimelineSegment: (id, patch) =>
    set((state) => {
      const timeline = state.timeline.map((segment) => (segment.id === id ? { ...segment, ...patch } : segment))
      return { timeline, prompt: makePrompt(state.scene, state.characters, state.cameras, timeline) }
    }),
  removeTimelineSegment: (id) =>
    set((state) => {
      const timeline = state.timeline.filter((segment) => segment.id !== id)
      return { timeline, prompt: makePrompt(state.scene, state.characters, state.cameras, timeline) }
    }),
  reset: () =>
    set({
      scene: initialScene,
      characters: initialCharacters,
      cameras: initialCameras,
      timeline: initialTimeline,
      selected: { type: 'character', id: 'char-1' },
      mode: 'select',
      prompt: makePrompt(initialScene, initialCharacters, initialCameras, initialTimeline),
    }),
}))

function byCameraHeight(cameras: CameraRig[], id: string) {
  return cameras.find((camera) => camera.id === id)?.position[1] ?? 1.4
}
