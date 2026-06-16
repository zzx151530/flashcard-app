import type { Mask } from '../types'

/** 图像遮挡卡：未揭示时用色块盖住区域，揭示后显示原图。 */
export default function ImageOcclusion({
  image,
  masks,
  revealed,
}: {
  image: string
  masks: Mask[]
  revealed: boolean
}) {
  return (
    <div className="relative w-full overflow-hidden rounded-[14px] border border-border bg-surface2">
      <img src={image} alt="" className="block w-full select-none" draggable={false} />
      {!revealed &&
        masks.map((m, i) => (
          <div
            key={i}
            className="absolute flex items-center justify-center rounded-[4px] bg-primary-solid text-[13px] font-bold text-white"
            style={{
              left: `${m.x}%`,
              top: `${m.y}%`,
              width: `${m.w}%`,
              height: `${m.h}%`,
            }}
          >
            ?
          </div>
        ))}
    </div>
  )
}
