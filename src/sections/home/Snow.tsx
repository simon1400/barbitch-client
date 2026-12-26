/**
 * Vánoční sníh hlavní stránky (lib/season.ts) — společné díly pro hero a „Co u
 * nás uděláme“: vločky, závěj dole, čepice tlačítka, sníh na písmenech. Sesuvy
 * sněhu řeší `SnowSlide` (klient). Všechno je dekorace (`aria-hidden`).
 */

// Vánoční sníh (lib/season.ts): bílé tečky padají k dolnímu okraji
// sekce, kde leží závěj (`SnowGround`). Hodnoty z pevného semínka (žádné
// Math.random() při renderu — server i prohlížeč musí dát totéž); různé délky
// pádu a kývání + záporné zpoždění = vypadá náhodně a sněží hned po načtení.
// Jen `transform` (kompozitor); `prefers-reduced-motion` = vločky skryté.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const SNOW_COUNT = 46
const SNOW_MOBILE = 20
const makeSnow = (rnd: () => number) =>
  Array.from({ length: SNOW_COUNT }, (_, i) => {
    // Rovnoměrně po šířce + rozptyl, ať nevznikají shluky ani prázdné pruhy.
    const step = i < SNOW_MOBILE ? 100 / SNOW_MOBILE : 100 / (SNOW_COUNT - SNOW_MOBILE)
    const slot = i < SNOW_MOBILE ? i : i - SNOW_MOBILE
    const fall = 9 + rnd() * 10
    return {
      left: +(slot * step + rnd() * step).toFixed(2),
      size: +(3 + rnd() * 4).toFixed(1),
      opacity: +(0.55 + rnd() * 0.45).toFixed(2),
      fall: +fall.toFixed(2),
      delay: +(-rnd() * fall).toFixed(2),
      sway: Math.round(6 + rnd() * 18),
      swayTime: +(2.6 + rnd() * 3.4).toFixed(2),
      mobile: i < SNOW_MOBILE,
    }
  })

// Dvě různá sněžení, ať sekce pod sebou nemají stejné vločky na stejných místech.
const SNOW = [makeSnow(seeded(2026)), makeSnow(seeded(1207))]

/** Padající vločky; rodič musí být `relative overflow-hidden` přes celou sekci. */
export const SnowFall = ({ variant = 0 }: { variant?: 0 | 1 }) => (
  <>
    {SNOW[variant].map((f, i) => (
      <span
        // eslint-disable-next-line react/no-array-index-key
        key={i}
        aria-hidden
        className={`pointer-events-none absolute top-0 h-full w-0 will-change-transform motion-safe:animate-snow-fall motion-reduce:hidden ${f.mobile ? '' : 'hidden lg:block'}`}
        style={{
          left: `${f.left}%`,
          animationDuration: `${f.fall}s`,
          animationDelay: `${f.delay}s`,
        }}
      >
        <span
          className={'block rounded-full bg-white motion-safe:animate-snow-sway'}
          style={
            {
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.swayTime}s`,
              '--sway': `${f.sway}px`,
            } as React.CSSProperties
          }
        />
      </span>
    ))}
  </>
)

/**
 * Vysoká závěj na spodní hraně růžové sekce, po načtení pomalu naroste. Pod ní
 * pokračuje bílá sekce, takže sníh do ní plynule přejde.
 */
export const SnowGround = () => (
  <svg
    aria-hidden
    data-snow-ground
    viewBox={'0 0 1440 60'}
    preserveAspectRatio={'none'}
    className={
      'pointer-events-none absolute -bottom-px left-0 h-8 w-full origin-bottom lg:h-[60px] motion-safe:animate-snow-settle'
    }
  >
    <path
      fill={'#ffd3e2'}
      d={
        'M0 60V30C90 14 190 8 310 20C430 32 520 34 640 20C760 6 880 6 1000 20C1120 33 1220 30 1310 18C1360 12 1405 12 1440 16V60Z'
      }
    />
    <path
      fill={'#ffffff'}
      d={
        'M0 60V22C70 20 150 32 260 38C380 44 480 30 600 28C730 26 820 42 950 42C1080 42 1170 24 1280 24C1350 24 1400 32 1440 36V60Z'
      }
    />
  </svg>
)

// Sněhový převis přes spoj hero a další sekce (`SnowLedge`). Jednotky = px na
// desktopu; spoj je na y = LEDGE_SEAM: nad ním zvlněná závěj, pod ním nestejné
// laloky a skupinky rampouchů. Pevné semínko, ať server i prohlížeč kreslí totéž.
const LEDGE_WIDTH = 3840
const LEDGE_HEIGHT = 160
const LEDGE_SEAM = 32
type Point = [number, number]
interface Icicle {
  x: number
  y: number
  w: number
  h: number
}
const ledgeRnd = seeded(77)
const between = (min: number, max: number) => min + ledgeRnd() * (max - min)

const ledgeTop: Point[] = [[0, 16]]
for (let x = 0; x < LEDGE_WIDTH; ) {
  x = Math.min(LEDGE_WIDTH, x + between(110, 260))
  ledgeTop.push([x, ledgeTop.length % 2 ? between(5, 11) : between(15, 22)])
}
const ledgeBottom: Point[] = [[LEDGE_WIDTH, 50]]
for (let x = LEDGE_WIDTH; x > 0; ) {
  x = Math.max(0, x - between(24, 78))
  ledgeBottom.push([x, LEDGE_SEAM + (ledgeBottom.length % 2 ? between(20, 44) : between(7, 15))])
}
const ledgeLobes = ledgeBottom.filter((_, i) => i % 2 === 1)

// Skupinka pod lalokem: hlavní rampouch a 0–3 menší vedle; kořen je schovaný ve sněhu.
const cluster = ([x, y]: Point): Icicle[] => {
  const h = between(44, 80)
  const small = [13, -14, 25].slice(0, Math.floor(ledgeRnd() * 4))
  return [
    { x, y: y - 18, w: between(6.5, 9), h },
    ...small.map((dx) => ({
      x: x + dx + between(-2, 2),
      y: y - 22,
      w: between(4.2, 5.8),
      h: h * between(0.45, 0.8),
    })),
  ]
}
const icicles = ledgeLobes.filter(() => ledgeRnd() < 0.5).flatMap(cluster)

const curve = (points: Point[]) =>
  points
    .slice(1)
    .map(([x, y], i) => {
      const mid = ((points[i][0] + x) / 2).toFixed(1)
      return `C${mid} ${points[i][1].toFixed(1)} ${mid} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join('')
const ledgePath = `M0 16${curve(ledgeTop)}L${LEDGE_WIDTH} 50${curve(ledgeBottom)}Z`
const percent = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`

// Obrys rampouchu: široký kořen, nepravidelně se zužuje, dole zaoblená kapka.
const iciclePath = ({ x, y, w, h }: Icicle) => {
  const at = (dx: number, t: number) => `${(x + dx * w).toFixed(1)} ${(y + h * t).toFixed(1)}`
  return `M${at(-1.3, 0)}C${at(-0.95, 0.2)} ${at(-0.7, 0.3)} ${at(-0.52, 0.5)}S${at(-0.26, 0.82)} ${at(-0.2, 0.93)}C${at(-0.24, 1.01)} ${at(0.24, 1.01)} ${at(0.2, 0.93)}C${at(0.26, 0.82)} ${at(0.42, 0.66)} ${at(0.52, 0.5)}S${at(0.95, 0.2)} ${at(1.3, 0)}Z`
}

/**
 * Leží přesně na spoji dvou sekcí (obal má nulovou výšku), takže závěj hero
 * nekončí rovnou čarou, ale přepadá do sekce pod ním. Obě sekce jsou na spoji
 * stejně černé. Na mobilu menší, z tvaru je vidět prostřední výřez. Každý
 * rampouch je vlastní <svg>: `SnowSlide` sekce pod převisem ho občas ulomí a
 * nechá dorůst jen přes `transform`; `data-lobes` = odkud padají hroudy.
 */
export const SnowLedge = () => (
  <div aria-hidden data-snow-ledge className={'pointer-events-none relative z-[1] h-0'}>
    <div
      className={
        'absolute inset-x-0 -top-5 h-[100px] overflow-hidden origin-[50%_20px] lg:-top-8 lg:h-[160px] lg:origin-[50%_32px] motion-safe:animate-snow-settle [animation-delay:.3s] [animation-duration:7s]'
      }
    >
      <div
        data-lobes={ledgeLobes
          .map(([x, y]) => `${(x / LEDGE_WIDTH).toFixed(4)},${(y / LEDGE_HEIGHT).toFixed(3)}`)
          .join(' ')}
        className={
          'absolute left-1/2 top-0 h-[100px] w-[2400px] -translate-x-1/2 lg:h-[160px] lg:w-[3840px]'
        }
      >
        {icicles.map((icicle) => {
          const { x, y, w, h } = icicle
          const half = w * 1.3 + 4
          return (
            <svg
              key={x}
              data-icicle
              viewBox={`${(x - half).toFixed(1)} ${y.toFixed(1)} ${(half * 2).toFixed(1)} ${(h + 4).toFixed(1)}`}
              className={'absolute origin-top'}
              style={{
                left: percent(x - half, LEDGE_WIDTH),
                top: percent(y, LEDGE_HEIGHT),
                width: percent(half * 2, LEDGE_WIDTH),
                height: percent(h + 4, LEDGE_HEIGHT),
              }}
            >
              <path fill={'url(#snow-ice)'} filter={'url(#snow-icicle)'} d={iciclePath(icicle)} />
            </svg>
          )
        })}
        <svg
          viewBox={`0 0 ${LEDGE_WIDTH} ${LEDGE_HEIGHT}`}
          className={'absolute inset-0 h-full w-full'}
        >
          <defs>
            {/* Led: průsvitné jádro, u kořene a na špičce mléčnější. */}
            <linearGradient id={'snow-ice'} x1={0} y1={0} x2={0} y2={1}>
              <stop offset={'0%'} stopColor={'#ffffff'} stopOpacity={0.95} />
              <stop offset={'38%'} stopColor={'#ffe6f0'} stopOpacity={0.5} />
              <stop offset={'75%'} stopColor={'#f3cfe0'} stopOpacity={0.3} />
              <stop offset={'100%'} stopColor={'#ffffff'} stopOpacity={0.6} />
            </linearGradient>
            {/* Šum s hustými vodorovnými pruhy = prstence ledu na bocích; světlý okraj
              (tvar minus zmenšený tvar) a lesk zleva dělají sklo. */}
            <filter
              id={'snow-icicle'}
              x={'-30%'}
              y={'-5%'}
              width={'160%'}
              height={'110%'}
              colorInterpolationFilters={'sRGB'}
            >
              <feTurbulence
                type={'fractalNoise'}
                baseFrequency={'0.02 0.09'}
                numOctaves={2}
                seed={9}
              />
              <feDisplacementMap
                in={'SourceGraphic'}
                scale={2.6}
                xChannelSelector={'R'}
                yChannelSelector={'A'}
                result={'body'}
              />
              <feComponentTransfer in={'body'} result={'shape'}>
                <feFuncA type={'linear'} slope={8} />
              </feComponentTransfer>
              <feMorphology in={'shape'} operator={'erode'} radius={0.8} />
              <feGaussianBlur stdDeviation={0.9} result={'core'} />
              <feFlood floodColor={'#ffffff'} floodOpacity={0.5} />
              <feComposite in2={'shape'} operator={'in'} />
              <feComposite in2={'core'} operator={'out'} result={'rim'} />
              <feGaussianBlur in={'shape'} stdDeviation={1.7} />
              <feSpecularLighting
                surfaceScale={4}
                specularConstant={1.2}
                specularExponent={16}
                lightingColor={'#ffffff'}
              >
                <feDistantLight azimuth={205} elevation={42} />
              </feSpecularLighting>
              <feComposite in2={'shape'} operator={'in'} result={'gloss'} />
              <feMerge>
                <feMergeNode in={'body'} />
                <feMergeNode in={'rim'} />
                <feMergeNode in={'gloss'} />
              </feMerge>
            </filter>
            <filter
              id={'snow-ledge'}
              x={'0%'}
              y={'-10%'}
              width={'100%'}
              height={'120%'}
              colorInterpolationFilters={'sRGB'}
            >
              <feTurbulence type={'fractalNoise'} baseFrequency={0.045} numOctaves={2} seed={5} />
              <feDisplacementMap
                in={'SourceGraphic'}
                scale={9}
                xChannelSelector={'R'}
                yChannelSelector={'G'}
              />
              <feGaussianBlur stdDeviation={1.6} />
              <feComponentTransfer result={'snow'}>
                <feFuncA type={'linear'} slope={3.5} intercept={-1.25} />
              </feComponentTransfer>
              <feGaussianBlur in={'snow'} stdDeviation={5} />
              <feDiffuseLighting surfaceScale={9} diffuseConstant={1.18} lightingColor={'#ffffff'}>
                <feDistantLight azimuth={262} elevation={54} />
              </feDiffuseLighting>
              <feColorMatrix values={'.3 0 0 0 .74  0 .5 0 0 .54  0 0 .4 0 .64  0 0 0 0 1'} />
              <feComposite in2={'snow'} operator={'in'} />
            </filter>
          </defs>
          <path fill={'#ffffff'} filter={'url(#snow-ledge)'} d={ledgePath} />
        </svg>
      </div>
    </div>
  </div>
)

// Napadaný sníh na tlačítku: nerovná čepice přes horní hranu, dole pár laloků.
const SNOW_CAPS = [
  'M2 13C0 8 6 6 14 7C24 2 40 3 52 6C66 2 84 1 100 5C116 2 132 4 146 6C162 1 182 2 196 6C210 3 228 3 240 7C250 6 256 9 254 13C252 18 246 17 242 15C234 14 230 20 222 19C214 18 212 14 202 14C188 14 184 17 174 16C160 14 150 14 140 15C130 16 128 22 119 21C110 20 110 15 98 14C84 13 76 16 64 15C54 14 50 18 42 18C34 18 32 14 22 15C14 16 5 19 2 13Z',
  'M2 12C1 7 8 7 16 6C30 3 44 5 58 5C72 1 92 2 106 6C120 4 134 2 150 3C168 4 178 7 190 5C206 2 226 3 238 6C248 5 256 8 254 12C253 17 246 18 240 15C228 13 220 15 208 15C198 15 196 20 187 20C178 20 176 15 164 14C148 13 138 16 126 15C114 14 104 13 92 14C82 15 80 21 71 21C62 21 60 15 48 14C38 13 32 17 24 18C14 19 4 18 2 12Z',
]
/** Rodičovské tlačítko musí být `relative`. `id` = jedinečné na stránce. */
export const ButtonSnow = ({ id, shape }: { id: string; shape: 0 | 1 }) => (
  <svg
    aria-hidden
    data-snow-cap
    viewBox={'0 0 256 24'}
    preserveAspectRatio={'none'}
    className={
      'pointer-events-none absolute -left-1.5 -top-3 h-[22px] w-[calc(100%+12px)] origin-[50%_55%] motion-safe:animate-snow-settle [animation-delay:.6s] [animation-duration:5s]'
    }
  >
    <defs>
      <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={'45%'} stopColor={'#ffffff'} />
        <stop offset={'100%'} stopColor={'#f0cfde'} />
      </linearGradient>
    </defs>
    <path fill={`url(#${id})`} d={SNOW_CAPS[shape]} />
  </svg>
)

// Napadaný sníh na písmenech sloganu: bílá kopie textu nad černým, ze které
// filtr nechá jen pás kolem horních hran — kopie posunutá nahoru minus kopie
// posunutá dolů. Sníh tak leží na hraně a kousek přes ni visí. Obě kopie vlní
// šum jen svisle (červený kanál 0,5 = bez posunu do stran), rozmazání s prahem
// je zaoblí, světlo shora dodá objem a stín do růžova. Funguje pro každý slogan.
const LetterSnowFilter = ({ id, k }: { id: string; k: number }) => (
  <filter
    id={id}
    x={'-3%'}
    y={'-15%'}
    width={'106%'}
    height={'125%'}
    colorInterpolationFilters={'sRGB'}
  >
    <feTurbulence
      type={'fractalNoise'}
      baseFrequency={`${(0.04 / k).toFixed(3)} 0.004`}
      numOctaves={2}
      seed={7}
    />
    <feColorMatrix
      values={'0 0 0 0 .5  0 1.6 0 0 -.3  0 0 1.6 0 -.3  0 0 0 0 1'}
      result={'noise'}
    />
    <feOffset in={'SourceGraphic'} dy={-7 * k} />
    <feDisplacementMap
      in2={'noise'}
      scale={14 * k}
      xChannelSelector={'R'}
      yChannelSelector={'G'}
      result={'up'}
    />
    <feOffset in={'SourceGraphic'} dy={5.5 * k} />
    <feDisplacementMap
      in2={'noise'}
      scale={16 * k}
      xChannelSelector={'R'}
      yChannelSelector={'B'}
      result={'down'}
    />
    <feComposite in={'up'} in2={'down'} operator={'out'} />
    <feGaussianBlur stdDeviation={1.7 * k} />
    <feComponentTransfer result={'snow'}>
      <feFuncA type={'linear'} slope={7} intercept={-3} />
    </feComponentTransfer>
    <feGaussianBlur in={'snow'} stdDeviation={2.2 * k} />
    <feDiffuseLighting surfaceScale={5 * k} diffuseConstant={1.15} lightingColor={'#ffffff'}>
      <feDistantLight azimuth={262} elevation={52} />
    </feDiffuseLighting>
    <feColorMatrix values={'.4 0 0 0 .64  0 .6 0 0 .44  0 0 .5 0 .54  0 0 0 0 1'} />
    <feComposite in2={'snow'} operator={'in'} />
  </filter>
)

/** Filtry `id` (desktop) a `id-m` (mobil); `k` = velikost sněhu, 1 pro písmo ~126 px. */
export const LetterSnowDefs = ({ id, k, mobileK }: { id: string; k: number; mobileK: number }) => (
  <svg aria-hidden width={0} height={0} className={'absolute'}>
    <LetterSnowFilter id={id} k={k} />
    <LetterSnowFilter id={`${id}-m`} k={mobileK} />
  </svg>
)

/**
 * Třídy pro text se sněhem: prvek má `data-snow` se stejným textem a je `relative
 * isolate`; filtr se přidá zvlášť (Tailwind potřebuje celé jméno v kódu).
 */
export const LETTER_SNOW =
  'before:pointer-events-none before:absolute before:inset-0 before:z-[1] before:whitespace-pre-line before:text-white before:content-[attr(data-snow)]'
