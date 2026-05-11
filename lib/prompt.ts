import type { CameraRig, Character, SceneSettings, TimelineSegment, Vec3 } from './storyboard-types'

function frameSide([x]: Vec3) {
  if (x < -1.15) return '画面左侧'
  if (x > 1.15) return '画面右侧'
  if (x < -0.35) return '偏左位置'
  if (x > 0.35) return '偏右位置'
  return '画面中央'
}

function frameDepth([, , z]: Vec3) {
  if (z > 1.35) return '前景'
  if (z < -1.35) return '远处背景'
  if (z < -0.35) return '中后景'
  if (z > 0.35) return '中前景'
  return '中景区域'
}

function describeScreenPosition(point: Vec3) {
  return `${frameDepth(point)}的${frameSide(point)}`
}

function describePath(path: Vec3[], fallback: Vec3) {
  if (path.length < 2) return `保持在${describeScreenPosition(fallback)}附近`

  const start = describeScreenPosition(path[0])
  const end = describeScreenPosition(path[path.length - 1])
  const middle = path.length > 2 ? `，经过${path.slice(1, -1).map(describeScreenPosition).join('、')}` : ''
  return `从${start}移动到${end}${middle}`
}

function describeCameraPath(camera: CameraRig) {
  if (camera.path.length < 2) return `${camera.movement}，保持${camera.angle}和${camera.shotSize}`

  const start = describeScreenPosition(camera.path[0])
  const end = describeScreenPosition(camera.path[camera.path.length - 1])
  if (camera.movement === '环绕') return `围绕主体做弧线环绕，从${start}移动到${end}`
  if (camera.movement === '升降') return `做升降运镜，可从${camera.angle}过渡到平视或轻微俯视`
  if (camera.movement === '缓慢推进') return `从${start}缓慢推近到${end}`
  if (camera.movement === '后拉') return `从主体附近后拉到${end}`
  if (camera.movement === '跟拍') return `沿人物运动方向跟拍，从${start}跟到${end}`
  if (camera.movement === '横移') return `做平滑横移，从${start}滑到${end}`
  return `保持稳定构图，机位从${start}调整到${end}`
}

function describeCamera(camera: CameraRig) {
  return `${camera.name}：${camera.shotSize}，${camera.framing}构图，${camera.angle}，${describeCameraPath(camera)}。`
}

function byId<T extends { id: string }>(items: T[], id: string) {
  return items.find((item) => item.id === id)
}

export function generatePrompt({
  scene,
  characters,
  cameras,
  timeline,
}: {
  scene: SceneSettings
  characters: Character[]
  cameras: CameraRig[]
  timeline: TimelineSegment[]
}) {
  const characterBlock = characters
    .map((character) => {
      return [
        `${character.name}(${character.role})：初始站位在${describeScreenPosition(character.position)}。`,
        `表演：${character.action || '保持自然表演'}。`,
        `运动轨迹：${describePath(character.path, character.position)}。`,
      ].join('')
    })
    .join('\n')

  const cameraBlock = cameras.map(describeCamera).join('\n')

  const orderedTimeline = [...timeline].sort((a, b) => a.start - b.start)
  const timelineBlock = orderedTimeline
    .map((segment) => {
      const camera = byId(cameras, segment.cameraId)
      const character = byId(characters, segment.characterId)
      const cameraLanguage = camera ? `${camera.name}，${camera.shotSize}，${camera.framing}，${camera.angle}` : '未指定机位'
      return `${segment.start}-${segment.end}s：${cameraLanguage}拍摄${character?.name ?? '未指定人物'}；人物动作：${segment.action}；镜头：${segment.cameraMove}。`
    })
    .join('\n')

  return [
    `生成一段 ${scene.duration} 秒的视频。`,
    `场景：${scene.environment}。`,
    `整体风格：${scene.style}。`,
    `色调：${scene.colorTone}。`,
    `光线：${scene.lighting}。`,
    scene.referenceImage ? '已上传参考图：参考图用于锁定构图方向、主体比例、环境色调、材质质感和光影氛围；不要照搬图片中的不相关元素。' : '',
    '',
    '人物：',
    characterBlock,
    '',
    '镜头设计：',
    cameraBlock,
    '',
    '时间轴：',
    timelineBlock,
    '',
    '执行要求：严格遵守镜头顺序、景别、视角和人物运动。不要输出米数坐标，不要随机改变人物数量、场景结构或机位顺序。镜头运动要平滑，切换要符合电影分镜逻辑。',
  ]
    .filter(Boolean)
    .join('\n')
}
