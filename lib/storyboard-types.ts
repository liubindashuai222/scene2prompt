export type Vec3 = [number, number, number]

export type EditorMode = 'select' | 'characterPath' | 'cameraPath'

export type Selection =
  | { type: 'character'; id: string }
  | { type: 'camera'; id: string }
  | { type: 'timeline'; id: string }
  | null

export type Character = {
  id: string
  name: string
  role: string
  position: Vec3
  facing: number
  action: string
  color: string
  path: Vec3[]
}

export type CameraRig = {
  id: string
  name: string
  position: Vec3
  target: Vec3
  focalLength: number
  shotSize: '远景' | '全景' | '中景' | '近景' | '特写'
  angle: '平拍' | '俯视' | '仰视' | '高角度俯拍' | '低角度仰拍'
  framing: '全身' | '上半身' | '下半身' | '面部特写' | '背影' | '侧影'
  movement: '固定机位' | '缓慢推进' | '后拉' | '横移' | '环绕' | '跟拍' | '升降'
  path: Vec3[]
}

export type TimelineSegment = {
  id: string
  start: number
  end: number
  cameraId: string
  characterId: string
  action: string
  cameraMove: string
}

export type SceneSettings = {
  title: string
  duration: number
  environment: string
  colorTone: string
  lighting: string
  style: string
  referenceImage: string
}
