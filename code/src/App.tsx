import { useEffect, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'

const products = [
  { id: 'or', no: '01', name: 'L’OR', ko: '버터 크루아상', price: 15000, description: '바삭한 첫 겹 뒤로 버터 향이 길게 남아요.', word: 'CLASSIQUE', color: '#DFD1BF' },
  { id: 'noir', no: '02', name: 'LE NOIR', ko: '다크 초콜릿 피스타치오 페이스트리', price: 19000, description: '쌉쌀한 초콜릿 사이로 고소한 피스타치오가 이어져요.', word: 'AUDACE', color: '#CCD1C4' },
  { id: 'rose', no: '03', name: 'LA ROSE', ko: '로즈 베리 타르트', price: 25000, description: '베리의 산뜻한 맛 뒤에 은은한 장미 향이 남아요.', word: 'POÉSIE', color: '#E5CDD0' },
] as const
type Product = typeof products[number]
type Asset = 'whole' | 'cutout' | 'cross_section'
type Stage = 'cover' | 'collection' | 'catch' | 'reveal' | 'signature'
type Overlay = 'share' | 'pickup' | 'test' | 'phone' | null
const asset = (product: Product, kind: Asset) => `/pastry/${product.id}-${kind}.webp`
const money = (n: number) => `${n.toLocaleString('ko-KR')}원`
const reward = (count: number) => count === 8 ? '한정 미니 디저트' : count === 7 ? '티 페어링' : count === 6 ? '미니 마카롱' : count >= 4 ? '프리미엄 선물 포장' : '디지털 매거진 카드'
const steps = [{ tag: 'COUVERTURE', ko: '표지' }, { tag: 'COLLECTION', ko: '빵 고르기' }, { tag: 'L’ART DU PAIN', ko: '막대 잡기' }, { tag: 'SIGNATURE', ko: '나의 표지' }]
const shell = 'mx-auto w-full max-w-[1920px] px-5 md:px-10 lg:px-[5.8333vw] [@media(min-width:900px)_and_(orientation:portrait)]:px-16'
const kicker = 'text-sm font-medium tracking-[.20em]'
const secondary = 'text-[#36584e]'
const buyTimes = ['11:00', '12:30', '14:00', '15:30', '17:00']
const stickLanes = Array.from({ length: 8 }, (_, i) => i)
const fallMs = 1000
const settleMs = 420
type GameSound = 'release' | 'catch' | 'miss'

function shuffleSticks() {
  const order = [...stickLanes]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function Mark({ className = '' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 44 54" fill="none" className={className}><path d="M22 49V17m0 16C13 32 8 26 8 20c8 1 13 5 14 13Zm0 8c9-1 14-7 14-13-8 1-13 5-14 13Zm0 6C13 46 8 40 8 34c8 1 13 5 14 13Zm0-20c9-1 14-7 14-13-8 1-13 5-14 13Zm0-7c-6-5-6-11 0-16 6 5 6 11 0 16Z" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/></svg>
}

function Icon({ name }: { name: 'arrow' | 'close' | 'sound' | 'mute' | 'qr' | 'back' }) {
  const paths = { arrow: 'M3.5 10h12.75m-4.5-4.5 4.5 4.5-4.5 4.5', close: 'm5 5 10 10m0-10L5 15', sound: 'M3 8h3l4-3v10l-4-3H3z M13 7a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10', mute: 'M3 8h3l4-3v10l-4-3H3z m4 0 3 4m0-4-3 4', qr: 'M3 3h5v5H3z M12 3h5v5h-5z M3 12h5v5H3z M12 12h2v2h3m-5 3h2m3-3v3', back: 'M16.5 10H3.75m4.5-4.5-4.5 4.5 4.5 4.5' }
  return <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}

function Button({ children, kind = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'outline' | 'quiet' }) {
  const styles = { primary: 'border-ink bg-ink text-paper hover:bg-[#205448]', outline: 'border-ink bg-transparent hover:bg-[#ece7db]', quiet: 'border-transparent hover:underline underline-offset-4' }
  return <button type="button" {...props} className={`inline-flex min-h-14 cursor-pointer items-center justify-center gap-3 border px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-[#a39b87] disabled:bg-[#e9e3d8] disabled:text-[#36584e] ${styles[kind]} ${className}`}>{children}</button>
}

function Photo({ src, alt, className = '', imageClass = '', color = '#E2D7C5', eager = false }: { src: string; alt: string; className?: string; imageClass?: string; color?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false)
  return <div className={`relative grid place-items-center overflow-hidden ${className}`} style={{ backgroundColor: color }}>
    {failed ? <span className="flex flex-col items-center gap-2 px-2 text-center text-sm"><Mark className="h-8 w-6"/>{alt}</span> : <img src={src} alt={alt} draggable={false} loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(true)} className={`absolute inset-0 size-full object-cover ${imageClass}`}/>}
  </div>
}

function CollectionItem({ product, selected, choose }: { product: Product; selected: boolean; choose: () => void }) {
  return <button type="button" onClick={choose} aria-pressed={selected} className={`group grid w-full min-w-0 cursor-pointer grid-cols-[100px_minmax(0,1fr)] border text-left transition-colors sm:grid-cols-[155px_minmax(0,1fr)] landscape:lg:grid-cols-1 landscape:lg:grid-rows-[auto_1fr] [@media(orientation:portrait)]:lg:grid-cols-[minmax(180px,34%)_minmax(0,1fr)] ${selected ? 'border-ink bg-[#eee7d8]' : 'border-gold hover:border-ink'}`}>
    <Photo src={asset(product, 'whole')} alt={product.ko} color={product.color} className="w-full min-w-0 landscape:lg:aspect-[1.35] [@media(orientation:portrait)]:lg:aspect-[1.65]" imageClass="transition-transform duration-500 group-hover:scale-[1.025]"/>
    <span className="block min-w-0 px-3 py-2.5 sm:px-5 sm:py-4 lg:px-6">
      <span className="flex flex-wrap items-baseline justify-between gap-x-2"><span className="font-display text-[27px] font-semibold leading-none md:text-[38px]" lang="fr">{product.name}</span><span className="text-sm font-semibold">{money(product.price)}</span></span>
      {selected && <span className="mt-1.5 block origin-left animate-[paper-band_220ms_ease-out_both] border-y border-gold bg-[#e8deca] px-2 py-0.5 text-xs">선택한 빵 · N° {product.no}</span>}
      <span className="mt-1.5 block text-sm font-semibold">{product.ko}</span>
      <span className={`mt-1 block text-sm leading-normal break-keep text-pretty sm:text-base ${secondary}`}>{product.description}</span>
    </span>
  </button>
}

function Stick({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`relative block w-[7px] shrink-0 rounded-full border border-[#224a3d] bg-[linear-gradient(90deg,#09271f,#376253_36%,#183e33_72%,#08271e)] shadow-[2px_3px_5px_#372c2840] sm:w-[10px] ${className}`}>
    <span className="absolute inset-x-px top-[10%] h-px bg-gold"/>
    <span className="absolute -inset-x-[2px] bottom-[9%] h-[5px] rounded-sm border border-[#94703c] bg-[linear-gradient(90deg,#96723e,#ecce8d_35%,#b58645)]"/>
  </span>
}

function CatchClip({ open }: { open: boolean }) {
  return <span aria-hidden="true" className="relative z-10 block h-6 w-[18px] shrink-0 sm:w-6">
    <span className="absolute inset-x-[2px] top-0 z-10 h-[13px] rounded-t border border-[#8d6a39] bg-[linear-gradient(100deg,#a17b43,#edcf8f_40%,#ad8147)] shadow-sm"/>
    <span className={`absolute bottom-0 left-[4px] h-[14px] w-[5px] origin-top rounded-b-sm border border-[#8d6a39] bg-[#cba66b] transition-transform duration-150 motion-reduce:transition-none ${open ? 'rotate-[24deg]' : '-rotate-6'}`}/>
    <span className={`absolute right-[4px] bottom-0 h-[14px] w-[5px] origin-top rounded-b-sm border border-[#8d6a39] bg-[#d6b47c] transition-transform duration-150 motion-reduce:transition-none ${open ? '-rotate-[24deg]' : 'rotate-6'}`}/>
  </span>
}

type Capture = { x: number; y: number; dx: number; dy: number; scale: number; height: number; id: number }

function CatchGame({ product, sound, toggleSound, playSound, finish }: { product: Product; sound: boolean; toggleSound: () => void; playSound: (effect: GameSound) => void; finish: (n: number) => void }) {
  const [order] = useState(shuffleSticks)
  const [frame, setFrame] = useState({ countdown: 3, released: 0, active: -1 })
  const [caught, setCaught] = useState(0)
  const [capture, setCapture] = useState<Capture | null>(null)
  const clock = useRef({ nextAt: 0, started: 0, released: 0, active: -1, hits: 0 })
  const board = useRef<HTMLDivElement>(null)
  const motion = useRef<HTMLDivElement>(null)
  const target = useRef<HTMLButtonElement>(null)
  const slots = useRef<(HTMLSpanElement | null)[]>([])
  const handlers = useRef({ finish, playSound })
  handlers.current = { finish, playSound }

  const resolve = (hit: boolean, now: number) => {
    const state = clock.current
    if (state.active < 0) return
    if (hit) {
      const stick = target.current?.firstElementChild?.getBoundingClientRect()
      const origin = board.current?.getBoundingClientRect()
      const slot = slots.current[state.hits]?.getBoundingClientRect()
      if (stick && slot && origin) {
        const centerX = stick.left + stick.width / 2
        const centerY = stick.top + stick.height / 2
        setCapture({ x: centerX - origin.left, y: centerY - origin.top, dx: slot.left + slot.width / 2 - centerX, dy: slot.top + slot.height / 2 - centerY, scale: 32 / stick.height, height: stick.height, id: state.released })
      }
      setCaught(++state.hits)
    }
    state.active = -1
    state.nextAt = now + (state.released === order.length ? settleMs + 90 : 500 + Math.random() * 1000)
    setFrame({ countdown: 0, released: state.released, active: -1 })
    handlers.current.playSound(hit ? 'catch' : 'miss')
  }

  const onCatch = (lane: number) => {
    const state = clock.current
    const now = performance.now()
    if (lane < 0 || lane !== state.active || now - state.started >= fallMs) return
    resolve(true, now)
  }

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const state = clock.current
    const start = performance.now()
    state.nextAt = start + 3000
    let shown = 3
    let handle: number
    const tick = (now: number) => {
      if (now < start + 3000) {
        const countdown = Math.ceil((start + 3000 - now) / 1000)
        if (countdown !== shown) {
          shown = countdown
          setFrame({ countdown, released: 0, active: -1 })
        }
      } else if (state.active >= 0) {
        const progress = Math.min(1, (now - state.started) / fallMs)
        if (motion.current) motion.current.style.transform = `translateY(${reduced.matches ? 34 : 105 * progress ** 2}%)`
        if (progress >= 1) resolve(false, now)
      } else if (now >= state.nextAt) {
        if (state.released === order.length) { handlers.current.finish(state.hits); return }
        state.active = order[state.released++]
        state.started = now
        setFrame({ countdown: 0, released: state.released, active: state.active })
        handlers.current.playSound('release')
      }
      handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [order])

  return <section className="mx-auto w-full max-w-[1050px]">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-gold pb-3">
      <div className="flex items-center gap-3">
        <Photo src={asset(product, 'whole')} alt={product.ko} eager color={product.color} className="size-12 shrink-0 border border-gold sm:size-14"/>
        <div><p className={`text-sm ${secondary}`}>도전 상품</p><p lang="fr" className="font-display text-[24px] leading-none font-semibold">{product.name}</p></div>
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-x-4 gap-y-1 sm:gap-x-7">
        <p className="flex flex-wrap items-baseline justify-end gap-x-3 text-sm" aria-live="polite"><strong className="text-lg tabular-nums">{caught * 100}점</strong><span>잡은 막대 {caught} / 8</span></p>
        <Button kind="outline" onClick={toggleSound} aria-label={sound ? '소리 끄기' : '소리 켜기'} className="min-h-12 gap-2 px-3"><Icon name={sound ? 'sound' : 'mute'}/><span className="hidden sm:inline">{sound ? '소리 켜짐' : '소리 꺼짐'}</span></Button>
      </div>
    </div>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <h1 className="font-serifkr text-lg font-semibold sm:text-[23px]">떨어지는 막대를 재빠르게 잡으세요!</h1>
      <p className={`text-sm ${secondary}`}>8회 도전 · 성공 1회당 100점</p>
    </div>
    <div ref={board} className="relative isolate overflow-hidden bg-[#ede4d5] shadow-[0_6px_22px_#50351b22] ring-1 ring-[#a98758]">
      <div className="h-8 border-b border-[#62452e] bg-[repeating-linear-gradient(1deg,#ffffff08_0px,#ffffff08_1px,transparent_1px,transparent_5px),linear-gradient(180deg,#9a7651,#775438_38%,#593d2a_100%)] shadow-[inset_0_1px_0_#deb98a,0_3px_8px_#4b342a4d] sm:h-10"/>
      <div aria-label="막대 낙하 구역" className="relative grid h-[clamp(240px,41svh,440px)] grid-cols-8 overflow-hidden bg-[radial-gradient(ellipse_at_48%_33%,#faf1e3,transparent_75%)] shadow-[inset_0_0_28px_#765b3522]">
        {stickLanes.map(lane => {
          const released = order.slice(0, frame.released).includes(lane)
          const falling = frame.active === lane
          return <div key={lane} className="relative flex min-w-0 flex-col items-center">
            <CatchClip open={released}/>
            {!released && <Stick className="pointer-events-none absolute top-5 h-[70px] sm:h-[108px]"/>}
            {falling && <div ref={motion} className="pointer-events-none absolute inset-0 motion-reduce:translate-y-[34%]" style={{ willChange: 'transform' }}>
              <button ref={target} type="button" tabIndex={-1} aria-label={`${lane + 1}번 떨어지는 막대 잡기`} onPointerDown={e => { if (e.button === 0 && e.isPrimary) { e.preventDefault(); onCatch(lane) } }} onClick={e => { if (e.detail === 0) onCatch(lane) }} className="pointer-events-auto absolute inset-x-0 top-4 grid h-[78px] cursor-pointer touch-none place-items-center sm:h-[116px]">
                <Stick className="pointer-events-none h-[70px] sm:h-[108px]"/>
              </button>
            </div>}
          </div>
        })}
        {frame.countdown > 0 && <div className="pointer-events-none absolute inset-x-0 top-[51%] grid justify-items-center" role="status"><p className="font-display text-[64px] leading-[.9] font-semibold tabular-nums sm:text-[84px]">{frame.countdown}</p><p className="mt-1 text-sm font-semibold">잠시 후 시작해요</p></div>}
      </div>
      <div className="relative border-t border-[#b39a73] bg-[#f6eddf] px-3 pt-2 pb-2.5 shadow-[inset_0_2px_4px_#755c3822] sm:px-6">
        <p className={`text-sm font-semibold ${secondary}`}>수집 트레이</p>
        <div className="mt-1.5 grid grid-cols-8 gap-1 sm:gap-2" aria-hidden="true">
          {stickLanes.map((n) => <span key={n} ref={element => { slots.current[n] = element }} className="grid h-9 place-items-center rounded-sm border border-[#cdb896] bg-[#eae0ce]">
            {n < caught && <Stick className="h-8 animate-[tray-stick_420ms_step-end_both]"/>}
          </span>)}
        </div>
      </div>
      {capture && <div key={capture.id} aria-hidden="true" className="pointer-events-none absolute z-20" style={{ left: capture.x, top: capture.y }}>
        <span className="absolute top-0 left-0 flex -translate-x-1/2 -translate-y-1/2 justify-center rounded-full bg-[#e8bf713d] px-2 shadow-[0_0_24px_#bc934f9e] animate-[stick-to-tray_420ms_ease-in-out_both] motion-reduce:hidden" style={{ '--stick-x': `${capture.dx}px`, '--stick-y': `${capture.dy}px`, '--stick-scale': capture.scale, '--stick-height': `${capture.height}px` } as CSSProperties}><Stick className="h-[var(--stick-height)]"/></span>
        <span className="absolute left-0 top-0 -translate-x-1/2 -translate-y-[145%] animate-[stick-score_420ms_ease-out_both] whitespace-nowrap rounded-sm border border-gold bg-paper px-1.5 py-0.5 text-sm font-semibold text-ink">+100점</span>
      </div>}
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className={`text-sm ${secondary}`}>움직이는 막대만 잡을 수 있어요. 키보드는 아래 버튼에서 스페이스 또는 Enter를 누르세요.</p>
      <Button kind="outline" className="min-h-12" onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) onCatch(clock.current.active) } }} onClick={e => { if (e.detail === 0) onCatch(clock.current.active) }}>키보드로 잡기</Button>
    </div>
  </section>
}

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => { dialog?.close() }
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-heading" onCancel={e => { e.preventDefault(); close() }} className="fixed inset-0 m-auto max-h-[88svh] w-[calc(100%-32px)] max-w-[600px] overflow-auto border border-gold bg-paper p-5 text-ink backdrop:bg-[#12291f99] sm:p-8"><div className="mb-5 flex items-center justify-between gap-3 border-b border-gold pb-3"><h2 id="dialog-heading" className="font-serifkr text-[24px] font-semibold">{title}</h2><button type="button" autoFocus aria-label="닫기" onClick={close} className="grid size-12 cursor-pointer place-items-center hover:bg-[#ebe4d6]"><Icon name="close"/></button></div>{children}</dialog>
}

function SignatureCover({ product, kind, story, score }: { product: Product; kind: Asset; story: boolean; score?: number }) {
  return <article className={`mx-auto flex w-full max-w-[340px] flex-col border border-gold bg-[#f6ede0] text-center ${story ? 'aspect-[9/16]' : 'aspect-[4/5]'}`} aria-label={`${product.name} 소장용 사진 카드`}>
    <div className="grid h-[12%] place-items-center px-2"><p className="font-display text-base font-semibold tracking-[.17em]">MY SIGNATURE</p></div>
    <Photo key={kind} src={asset(product, kind)} alt={`${product.ko} ${kind === 'whole' ? '완제품' : '단면'}`} color={product.color} className="h-[70%] w-full"/>
    <div className="flex h-[18%] flex-col items-center justify-center px-2"><p className="font-display text-[clamp(22px,4vw,30px)] font-semibold leading-none">{product.name} <span className="text-[.59em] tracking-[.1em]">· {product.word}</span></p><p className="mt-1 text-xs tracking-[.12em]">MAISON DU PAIN{score !== undefined && ` · ${score}점`}</p></div>
  </article>
}

async function exportCard(product: Product, kind: Asset, story: boolean, score?: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080; canvas.height = story ? 1920 : 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  const height = canvas.height, top = height * .12, imageHeight = height * .7
  const image = new Image()
  image.src = asset(product, kind)
  await Promise.all([image.decode(), document.fonts.load('600 84px "Cormorant Garamond"')])
  ctx.fillStyle = '#F6EDE0'; ctx.fillRect(0, 0, 1080, height)
  const factor = Math.max(1080 / image.width, imageHeight / image.height)
  const cropW = 1080 / factor, cropH = imageHeight / factor
  ctx.drawImage(image, (image.width - cropW) / 2, (image.height - cropH) / 2, cropW, cropH, 0, top, 1080, imageHeight)
  ctx.fillStyle = '#103C32'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = '600 49px "Cormorant Garamond", Georgia'; ctx.fillText('M Y   S I G N A T U R E', 540, top / 2)
  ctx.font = '600 84px "Cormorant Garamond", Georgia'; ctx.fillText(product.name, 540, height * .865)
  ctx.font = '600 42px "Cormorant Garamond", Georgia'; ctx.fillText(product.word, 540, height * .914)
  ctx.font = '26px Pretendard, sans-serif'; ctx.fillText(`MAISON DU PAIN${score !== undefined ? `  ·  ${score}점` : ''}`, 540, height * .961)
  return await new Promise<File>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(new File([blob], `maison-du-pain-${product.id}-${story ? 'story' : 'feed'}.png`, { type: 'image/png' })) : reject(new Error('export')), 'image/png'))
}

function ShareSheet({ product, file, close, notice, track }: { product: Product; file: () => Promise<File>; close: () => void; notice: (message: string) => void; track: (event: string) => void }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState<File | null>(null)
  const link = new URL(window.location.pathname, window.location.origin)
  link.searchParams.set('invite', product.id)
  const text = `나는 ${product.name}를 골랐어. 너는 어떤 빵을 고를래?`
  useEffect(() => {
    let current = true
    file().then(value => { if (current) setReady(value) }).catch(() => {})
    return () => { current = false }
  }, [file])
  async function share() {
    if (!navigator.share) { setStatus('이 환경에서는 이미지 저장과 초대 링크 복사를 이용해 주세요.'); return }
    const shareData = ready && navigator.canShare?.({ files: [ready] }) ? { files: [ready], text, url: link.href } : { text, url: link.href }
    try { setBusy(true); await navigator.share(shareData); close() }
    catch (err) { if (err instanceof DOMException && err.name === 'AbortError') { close(); notice('공유를 취소했어요. 카드는 그대로 있어요.') } else setStatus('공유 메뉴를 열 수 없어요. 이미지 저장 또는 링크 복사를 이용해 주세요.') }
    finally { setBusy(false) }
  }
  return <>
    <p className="border-l border-gold pl-4 text-base">{text}</p><p className={`mt-3 text-sm ${secondary}`}>친구 초대 링크에는 내 카드나 점수가 포함되지 않아요.</p>
    <div className="mt-5 grid gap-2">
      {typeof navigator.share === 'function' && <Button disabled={busy} onClick={() => void share()}>공유 메뉴 열기</Button>}
      <Button kind="outline" onClick={async () => { try { track('save_click'); download(ready ?? await file()); setStatus('이미지를 저장했어요.') } catch { setStatus('이미지를 만들지 못했어요. 다시 시도해 주세요.') } }}>이미지 저장</Button>
      <Button kind="outline" onClick={async () => { try { await navigator.clipboard.writeText(link.href); setStatus('친구 초대 링크를 복사했어요.') } catch { setStatus('아래 초대 링크를 직접 복사해 주세요.') } }}>친구 초대 링크 복사</Button>
      <input aria-label="친구 초대 링크" readOnly value={link.href} onFocus={e => e.currentTarget.select()} className="min-h-12 w-full border border-gold px-3 text-sm"/>
      <Button kind="quiet" onClick={() => { close(); notice('공유를 취소했어요. 카드는 그대로 있어요.') }}>공유 취소</Button>
    </div><p aria-live="polite" className="mt-2 text-sm">{status}</p>
  </>
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url; anchor.download = file.name
  document.body.append(anchor); anchor.click(); anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

function RewardNote({ count }: { count: number }) {
  return <div className="border-y border-gold py-3"><p className="font-semibold">{count >= 4 ? `상품 구매 시 · ${reward(count)}` : '참여 혜택 · 디지털 카드'}</p><p className={`mt-1 text-sm ${secondary}`}>{count >= 4 ? '선택 상품 구매 시 적용되는 혜택이에요. 공유 여부는 영향을 주지 않아요.' : '구매나 공유 여부와 관계없이 같은 품질의 디지털 카드를 받을 수 있어요.'}</p></div>
}

function PickupSlot({ slot, selected, choose }: { slot: string; selected: boolean; choose: () => void }) {
  return <button type="button" aria-pressed={selected} onClick={choose} className={`min-h-12 cursor-pointer border px-2 text-sm font-semibold ${selected ? 'border-ink bg-ink text-paper' : 'border-gold hover:border-ink'}`}>{slot}</button>
}

function Pickup({ product, count, soldOut, track }: { product: Product; count: number; soldOut: boolean; track: (event: string) => void }) {
  const [day, setDay] = useState(0), [slot, setSlot] = useState(''), [quantity, setQuantity] = useState(1), [drink, setDrink] = useState('none'), [done, setDone] = useState(false)
  const dates = Array.from({ length: 4 }, (_, i) => { const date = new Date(); date.setDate(date.getDate() + i); return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(date) })
  const noStock = soldOut && day === 0
  const total = product.price * quantity + (drink === 'tea' ? 5000 : drink === 'coffee' ? 4500 : 0)
  const inputClass = 'min-h-12 w-full border border-gold bg-paper px-3 text-sm'
  return <div className="space-y-4">
    <p className="flex flex-wrap items-baseline justify-between gap-2"><strong className="font-display text-3xl">{product.name}</strong><span>{money(product.price)}</span></p>
    {done ? <div role="status" className="space-y-4"><h3 className="font-serifkr text-xl font-semibold">픽업 예약 시안을 확인했어요.</h3><p>{dates[day]} · {slot} · {quantity}개</p><p>{drink === 'gift' ? '티 페어링 (혜택)' : drink === 'tea' ? '하우스 티' : drink === 'coffee' ? '아메리카노' : '선택 음료 없음'} · 합계 {money(total)}</p><RewardNote count={count}/><p>실제 예약과 결제는 발생하지 않아요.</p><Button kind="outline" onClick={() => setDone(false)}>선택 바꾸기</Button></div> : <>
      <label className="block space-y-1 text-sm font-semibold"><span>픽업 날짜</span><select className={inputClass} value={day} onChange={e => { setDay(Number(e.target.value)); setSlot('') }}>{dates.map((date, i) => <option key={date} value={i}>{date}{i === 0 ? ' · 오늘' : ''}</option>)}</select></label>
      {noStock ? <div className="space-y-3"><p role="status">오늘 준비한 수량이 끝났어요</p><Button kind="outline" onClick={() => { setDay(1); setSlot('') }}>다른 날짜 보기</Button></div> : <>
        <fieldset><legend className="mb-2 text-sm font-semibold">픽업 시간</legend><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{buyTimes.map(time => <PickupSlot key={time} slot={time} selected={slot === time} choose={() => setSlot(time)}/>)}</div></fieldset>
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <label className="space-y-1 text-sm font-semibold"><span>수량</span><select className={inputClass} value={quantity} onChange={e => setQuantity(Number(e.target.value))}>{[1, 2, 3, 4, 5].map(q => <option key={q} value={q}>{q}개</option>)}</select></label>
          <label className="space-y-1 text-sm font-semibold"><span>선택 음료</span><select className={inputClass} value={drink} onChange={e => setDrink(e.target.value)}><option value="none">선택 안 함</option>{count === 7 ? <option value="gift">티 페어링 · 무료 혜택</option> : <option value="tea">하우스 티 · 5,000원</option>}<option value="coffee">아메리카노 · 4,500원</option></select></label>
        </div>
        <RewardNote count={count}/>
        <p className="flex justify-between font-semibold"><span>합계</span><span>{money(total)}</span></p>
        <Button className="w-full" disabled={!slot} onClick={() => { track('pickup_mock_confirm'); setDone(true) }}>예약 시안 확인</Button>
        <p className={`text-sm ${secondary}`}>실제 예약과 결제는 발생하지 않아요.</p>
      </>}
    </>}
  </div>
}

function initialVariant(): 'A' | 'B' {
  try {
    const existing = sessionStorage.getItem('maison-variant')
    if (existing === 'A' || existing === 'B') return existing
    const value = Math.random() < .5 ? 'A' : 'B'
    sessionStorage.setItem('maison-variant', value); return value
  } catch { return Math.random() < .5 ? 'A' : 'B' }
}

export default function App() {
  const [stage, setStage] = useState<Stage>('cover')
  const [picked, setPicked] = useState<Product | null>(null)
  const [count, setCount] = useState(0)
  const [sound, setSound] = useState(false)
  const [story, setStory] = useState(false)
  const [includeScore, setIncludeScore] = useState(false)
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [wrapper, setWrapper] = useState(true)
  const [status, setStatus] = useState('')
  const [soldOut, setSoldOut] = useState(false)
  const [variant] = useState(initialVariant)
  const [events, setEvents] = useState<{ name: string; time: string }[]>([])
  const [previewProduct, setPreviewProduct] = useState<Product>(products[2])
  const [invited] = useState(() => products.some(p => p.id === new URLSearchParams(window.location.search).get('invite')))
  const referralRecorded = useRef(false)
  const audio = useRef<AudioContext | null>(null)
  const heading = useRef<HTMLElement>(null)
  const nextFocus = useRef(false)
  const step = stage === 'cover' ? 0 : stage === 'collection' ? 1 : stage === 'catch' ? 2 : 3
  const cardKind = variant === 'A' ? 'whole' : 'cross_section'
  const track = (name: string) => setEvents(previous => [...previous, { name, time: new Date().toISOString() }])
  const navigate = (next: Stage) => { nextFocus.current = true; setStatus(''); setStage(next) }
  const prepareSound = () => {
    try { audio.current ??= new AudioContext(); void audio.current.resume().catch(() => {}) } catch { /* audio is optional */ }
  }
  const playSound = (effect: GameSound) => {
    const ctx = audio.current
    if (!sound || !ctx || ctx.state !== 'running') return
    const pitches = effect === 'catch' ? [740, 1109] : effect === 'release' ? [960] : [205]
    pitches.forEach((pitch, index) => {
      const start = ctx.currentTime + index * .055
      const tone = ctx.createOscillator(), volume = ctx.createGain()
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(pitch, start)
      if (effect !== 'catch') tone.frequency.exponentialRampToValueAtTime(pitch * .55, start + .045)
      volume.gain.setValueAtTime(.001, start)
      volume.gain.exponentialRampToValueAtTime(effect === 'miss' ? .045 : .09, start + .008)
      volume.gain.exponentialRampToValueAtTime(.001, start + .095)
      tone.connect(volume); volume.connect(ctx.destination); tone.start(start); tone.stop(start + .1)
    })
  }
  const startGame = () => {
    if (sound) prepareSound()
    if (invited && !referralRecorded.current) { track('invited_game_start'); referralRecorded.current = true }
    track('game_start')
    setCount(0); setIncludeScore(false); setStory(false); setSoldOut(false); setWrapper(true)
    navigate('catch')
  }
  const reset = () => { setOverlay(null); setPicked(null); setCount(0); setIncludeScore(false); setStory(false); setSoldOut(false); setWrapper(true); setStatus(''); navigate('cover') }
  const finish = (n: number) => { setCount(n); setWrapper(true); navigate('reveal') }
  const signature = () => { track('card_exposure'); navigate('signature') }
  const simulate = (n: number, scenario?: 'soldOut' | 'cancel') => {
    setPicked(previewProduct); setCount(n); setIncludeScore(false); setStory(false); setOverlay(null); setSoldOut(scenario === 'soldOut'); signature()
    if (scenario === 'soldOut') setOverlay('pickup')
    if (scenario === 'cancel') setStatus('공유를 취소했어요. 카드는 그대로 있어요.')
  }
  const makeFile = () => picked ? exportCard(picked, cardKind, story, includeScore ? count * 100 : undefined) : Promise.reject(new Error('no product'))
  useEffect(() => () => { if (audio.current) { void audio.current.close().catch(() => {}); audio.current = null } }, [])
  useEffect(() => { if (nextFocus.current) { window.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); nextFocus.current = false } }, [stage])
  useEffect(() => {
    if (stage !== 'reveal') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setWrapper(false); return }
    const timeout = window.setTimeout(() => setWrapper(false), 650)
    return () => window.clearTimeout(timeout)
  }, [stage])

  return <div className="flex min-h-svh flex-col bg-paper text-ink">
    <header className={shell}>
      <div className="grid min-h-[70px] grid-cols-[1fr_auto] items-center border-b border-gold lg:min-h-[89px] lg:grid-cols-3">
        <button type="button" onClick={reset} className="flex min-h-12 w-fit cursor-pointer items-center gap-2.5 text-left sm:gap-3" aria-label="Maison du Pain 표지로 돌아가기"><Mark className="h-[36px] w-[28px] text-[#94713d]"/><span className="font-display text-[20px] font-semibold leading-none tracking-[.11em] sm:text-[24px]">MAISON DU PAIN</span></button>
        <p className={`hidden justify-self-center lg:block ${kicker}`}>COUPE N° 01</p>
        <p className="justify-self-end text-right text-xs tracking-[.09em] sm:text-sm">ÉDITION 01 <span aria-hidden="true" className="ml-2 hidden text-[#94713d] sm:inline">✧</span></p>
      </div>
    </header>

    <main ref={heading} tabIndex={-1} aria-label={steps[step].ko} className={`${shell} flex flex-1 flex-col justify-center outline-none ${stage === 'cover' ? 'py-4 sm:py-7 xl:py-8' : 'py-7 lg:py-10'}`}>
      {stage === 'cover' && <section className="grid items-stretch gap-5 landscape:lg:grid-cols-12 landscape:lg:gap-6">
        <div className="order-2 flex min-w-0 flex-col items-start justify-center pb-1 landscape:lg:order-1 landscape:lg:col-span-4 landscape:lg:py-4">
          <div className="flex items-center gap-3"><span aria-hidden="true" className="w-7 border-t border-gold sm:w-9"/><p className={`${kicker} text-[13px] sm:text-sm`}>COUPE N° 01</p></div>
          <h1 lang="fr" className="mt-2 font-display text-[clamp(44px,10.7vw,86px)] font-semibold leading-[.84] tracking-[-.045em] landscape:lg:mt-6 landscape:lg:text-[clamp(64px,7.55vw,145px)]"><span className="landscape:lg:block">L’ART</span>{' '}<span className="whitespace-nowrap landscape:lg:block">DU PAIN</span></h1>
          <div aria-hidden="true" className="mt-4 flex items-center gap-2 text-[#94713d] landscape:lg:mt-8"><span className="w-6 border-t border-gold"/>✧<span className="w-6 border-t border-gold"/></div>
          <p className="mt-2 font-serifkr text-[clamp(28px,8.205vw,32px)] font-semibold leading-[1.35] tracking-[-.065em] landscape:lg:mt-4 landscape:lg:text-[clamp(21px,2vw,38px)] landscape:lg:tracking-[-.07em]">오늘 당신의 맘을<br className="hidden landscape:lg:block"/> 사로잡을 빵은&nbsp;?</p>
          <p className={`mt-3 text-base leading-[1.65] landscape:lg:mt-5 landscape:lg:text-[clamp(16px,1.15vw,22px)] ${secondary}`}>빵을 고르고 떨어지는 막대를 잡아보세요.<br/>나만의 표지가 완성돼요.</p>
          <Button className="mt-5 w-full justify-between landscape:lg:mt-8 landscape:lg:w-[min(100%,248px)]" onClick={() => navigate('collection')}>세 가지 빵 보기<Icon name="arrow"/></Button>
        </div>
        <figure className="order-1 flex min-w-0 flex-col landscape:lg:order-2 landscape:lg:col-span-8">
          <div className="relative border border-gold p-[5px] sm:p-2">
            <Photo src="/pastry/cover.webp" alt="창가 대리석 위에 놓인 버터 크루아상, 다크 초콜릿 피스타치오 페이스트리, 로즈 베리 타르트" eager className="h-[38svh] min-h-[230px] max-h-[830px] sm:h-[51svh] landscape:lg:h-[calc(100svh-270px)] landscape:lg:min-h-[460px] landscape:lg:max-h-[890px]" imageClass="object-[center_68%]"/>
            <span aria-hidden="true" className="pointer-events-none absolute inset-[13px] border border-[#f8f4eb65] sm:inset-5"/>
          </div>
          <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs tracking-[.12em] sm:text-sm"><span className="font-medium">FIG. 01 <span className="mx-1 text-[#94713d]">—</span> NATURE MORTE</span><span className="font-display text-[15px] font-semibold tracking-[.09em] sm:text-[18px]" lang="fr">L’OR · LE NOIR · LA ROSE</span></figcaption>
        </figure>
      </section>}

      {stage === 'collection' && <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 lg:mb-7"><div><p className={kicker}>02 / COUPE N° 01</p><h1 className="mt-1 font-display text-[44px] font-semibold leading-none sm:text-6xl">La Collection</h1></div><p className={`text-base ${secondary}`}>세 가지 중 마음이 가는 빵 하나를 골라보세요.</p></div>
        <div className="grid gap-2.5 sm:gap-4 landscape:lg:grid-cols-3 landscape:lg:gap-6">{products.map(product => <CollectionItem key={product.id} product={product} selected={picked?.id === product.id} choose={() => setPicked(product)}/>)}</div>
        <div className="mt-4 flex flex-wrap gap-2.5 lg:mt-6"><Button className="flex-1 whitespace-nowrap sm:flex-none" disabled={!picked} onClick={startGame}>이 빵으로 시작 <Icon name="arrow"/></Button><Button className="whitespace-nowrap" kind="outline" disabled={!picked} onClick={() => setPicked(null)}>다시 고르기</Button></div>
      </section>}

      {stage === 'catch' && picked && <CatchGame product={picked} sound={sound} toggleSound={() => { if (!sound) prepareSound(); setSound(!sound) }} playSound={playSound} finish={finish}/>}

      {stage === 'reveal' && picked && <section className="mx-auto grid w-full max-w-[980px] items-center gap-5 sm:grid-cols-[1fr_1fr] sm:gap-12">
        <div className="relative isolate mx-auto w-full max-w-[380px] overflow-hidden">
          <SignatureCover product={picked} kind="cross_section" story={false}/>
          {wrapper && <div className="pointer-events-none absolute inset-0 grid grid-cols-2" aria-hidden="true"><span className="animate-[unwrap-left_650ms_cubic-bezier(.55,.1,.2,1)_both] border-r border-gold bg-[#e9dcc3]"/><span className="animate-[unwrap-right_650ms_cubic-bezier(.55,.1,.2,1)_both] border-l border-gold bg-[#ebdfc9]"/></div>}
        </div>
        <div><p className={kicker}>04 / LA COUPE</p><h1 className="mt-3 font-serifkr text-[32px] font-semibold leading-tight sm:text-4xl">처음 만나는<br/>빵의 단면</h1><p className="mt-4 text-base">잡은 막대 {count} / 8 · {count * 100}점</p><div className="mt-3"><RewardNote count={count}/></div><div className="mt-5 flex flex-wrap gap-2"><Button onClick={signature}>나의 표지 보기 <Icon name="arrow"/></Button>{wrapper && <Button kind="outline" onClick={() => setWrapper(false)}>건너뛰기</Button>}</div></div>
      </section>}

      {stage === 'signature' && picked && <section className="mx-auto grid w-full max-w-[1050px] items-start gap-7 md:grid-cols-[1fr_1fr] md:items-center md:gap-14">
        <SignatureCover product={picked} kind={cardKind} story={story} score={includeScore ? count * 100 : undefined}/>
        <div>
          <p className={kicker}>04 / MON ÉDITION</p><h1 className="mt-1 font-display text-5xl font-semibold leading-none sm:text-6xl">My Signature</h1>
          <p className="mt-3 text-base">잡은 막대 {count} / 8 · <strong>{count * 100}점</strong></p>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="카드 비율"><Button kind={!story ? 'primary' : 'outline'} aria-pressed={!story} className="min-h-12" onClick={() => setStory(false)}>피드 4:5</Button><Button kind={story ? 'primary' : 'outline'} aria-pressed={story} className="min-h-12" onClick={() => setStory(true)}>스토리 9:16</Button></div>
          <label className="flex min-h-12 w-fit cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-ink" checked={includeScore} onChange={e => setIncludeScore(e.target.checked)}/> 점수 넣기</label>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button onClick={async () => { track('save_click'); try { download(await makeFile()); setStatus('표지를 저장했어요.') } catch { setStatus('표지를 저장하지 못했어요. 다시 시도해 주세요.') } }}>표지 저장</Button>
            <Button kind="outline" onClick={() => { track('share_click'); setOverlay('share') }}>친구에게 보내기</Button>
          </div>
          <Button kind="quiet" className="mt-1 px-1" onClick={() => setOverlay('phone')}><Icon name="qr"/>내 휴대폰으로 가져가기</Button>
          <p aria-live="polite" className="text-sm">{status}</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gold pt-4"><p><strong className="font-display text-2xl">{picked.name}</strong> · {money(picked.price)}</p><Button kind="outline" onClick={() => { track('pickup_click'); setOverlay('pickup') }}>픽업 시간 보기 <Icon name="arrow"/></Button></div>
          <div className="mt-1 flex flex-wrap gap-x-3"><Button className="px-1" kind="quiet" onClick={reset}><Icon name="back"/>처음으로</Button><Button className="px-1" kind="quiet" onClick={startGame}>다시 도전하기 <Icon name="arrow"/></Button></div>
        </div>
      </section>}
    </main>

    <footer className={shell}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-gold py-1.5 lg:min-h-[65px]">
        <ol className="flex flex-wrap items-center gap-x-3 sm:gap-x-6">
          {steps.map((item, i) => <li key={item.tag} aria-current={step === i ? 'step' : undefined} className={`flex items-center gap-2 text-xs sm:text-sm ${step === i ? 'font-semibold' : secondary}`}><span className={step === i ? 'border-b border-gold' : ''}>0{i + 1}</span><span className="hidden tracking-[.12em] sm:inline">{item.tag}</span><span className="sm:hidden">{item.ko}</span></li>)}
        </ol>
        <button type="button" onClick={() => setOverlay('test')} className={`min-h-12 cursor-pointer text-sm hover:underline underline-offset-4 ${secondary}`}>테스트 메뉴 <span aria-hidden="true">↗</span></button>
      </div>
    </footer>

    {overlay === 'share' && picked && <Modal title="친구에게 보내기" close={() => setOverlay(null)}><ShareSheet product={picked} file={makeFile} close={() => setOverlay(null)} notice={setStatus} track={track}/></Modal>}
    {overlay === 'pickup' && picked && <Modal title="픽업 시간 보기" close={() => setOverlay(null)}><Pickup product={picked} count={count} soldOut={soldOut} track={track}/></Modal>}
    {overlay === 'phone' && picked && <Modal title="휴대폰 화면 미리보기" close={() => setOverlay(null)}><p className="mb-4 flex items-center gap-2 text-sm"><Icon name="qr"/>개인 카드 수령 시안 · 스캔용 QR과 수령 링크는 생성되지 않아요.</p><SignatureCover product={picked} kind={cardKind} story={story} score={includeScore ? count * 100 : undefined}/><Button className="mt-5 w-full" kind="outline" onClick={() => setOverlay('share')}>친구 초대 옵션 보기</Button></Modal>}
    {overlay === 'test' && <Modal title="시안 테스트 메뉴" close={() => setOverlay(null)}>
      <label className="block text-sm font-semibold">재현할 상품<select className="mt-1 block min-h-12 w-full border border-gold px-3" value={previewProduct.id} onChange={e => setPreviewProduct(products.find(p => p.id === e.target.value) ?? products[0])}>{products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <div className="my-4 grid grid-cols-2 gap-2">{[0, 7, 8].map(n => <Button key={n} kind="outline" onClick={() => simulate(n)}>{n}개 성공</Button>)}<Button kind="outline" onClick={() => { track('sold_out_preview'); simulate(7, 'soldOut') }}>당일 품절</Button><Button kind="outline" onClick={() => simulate(7, 'cancel')}>공유 취소</Button><Button kind="outline" onClick={reset}>재시작</Button></div>
      <details className="border-t border-gold pt-2 text-sm"><summary className="min-h-12 cursor-pointer py-3 font-semibold">운영팀 검증 메모</summary><p>이 브라우저 세션의 표지 조건: {variant} ({variant === 'A' ? '완제품' : '단면'}). 재도전에도 동일합니다. 진열 순서: {products.map(p => p.name).join(' → ')}.</p><p className="mt-2">카드 노출 세션당 7일 이내 신규 추천 게임 시작 수가 주 지표이며, 저장·공유 클릭은 보조 지표입니다. 클릭만으로 실제 게시를 확인할 수 없습니다.</p><p className="mt-2">예약 클릭과 POS 결제는 분리하고, 정상가 결제액과 혜택 원가를 차감한 공헌이익을 비교합니다. 실제 정상가 수용성은 구매 결과와 인터뷰로 검증합니다.</p><p className="mt-2">아래는 현재 페이지의 시안 이벤트입니다. 실제 추천 기여, 재고, POS 및 공헌이익 데이터는 수집하지 않습니다.</p><ul className="mt-2 max-h-32 space-y-1 overflow-auto">{events.length ? events.map((event, i) => <li key={i}>{new Date(event.time).toLocaleTimeString('ko-KR')} · {event.name}</li>) : <li>아직 기록된 이벤트가 없어요.</li>}</ul></details>
    </Modal>}
  </div>
}
