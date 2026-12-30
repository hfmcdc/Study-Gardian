import { FaceLandmarker, ObjectDetector, FilesetResolver } from '@mediapipe/tasks-vision'
const M = 'https://storage.googleapis.com/mediapipe-models/'
export async function loadVision() {
  const files = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm')
  const face = await FaceLandmarker.createFromOptions(files, { runningMode: 'VIDEO', outputFaceBlendshapes: true,
    baseOptions: { modelAssetPath: M + 'face_landmarker/face_landmarker/float16/1/face_landmarker.task' } })
  // laptop is left out so the study computer is not flagged
  const objects = await ObjectDetector.createFromOptions(files, { runningMode: 'VIDEO', scoreThreshold: 0.5,
    categoryAllowlist: ['cell phone', 'tv', 'remote'],
    baseOptions: { modelAssetPath: M + 'object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite' } })
  return (video: HTMLVideoElement, baseline: number) => {
    const t = performance.now()
    const f = face.detectForVideo(video, t)
    const p = f.faceLandmarks[0]
    const eye = (n: string) => f.faceBlendshapes?.[0]?.categories.find(c => c.categoryName === n)?.score ?? 0
    const turn = p ? (p[1].x - p[234].x) / (p[454].x - p[234].x) : baseline
    return { turn, flags: {
      device: objects.detectForVideo(video, t).detections.length > 0,
      eyes: !!p && eye('eyeBlinkLeft') > 0.5 && eye('eyeBlinkRight') > 0.5,
      missing: !p,
      head: !!p && Math.abs(turn - baseline) > 0.18 } }
  }
}
