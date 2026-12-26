'use client'

/* eslint-disable sonarjs/pseudo-random -- jen dekorace, žádná bezpečnost */

import { useEffect, useRef } from 'react'

/**
 * Vánoce (lib/season.ts), poslední prvek sekce se sněhem (`Snow.tsx`): sníh se v náhodnou chvíli sesune z tlačítka jako
 * ze střechy — čepice povolí, rozlomí se na kusy, ty spadnou na závěj dole a
 * rozprsknou se; čepice pak znovu pomalu naroste. Z písmen sloganu občas
 * odpadne hrudka, z převisu nad sekcí (`SnowLedge`) hrouda nebo rampouch. Čepice hledá podle `data-snow-cap`, slogan podle `data-snow`.
 *
 * Jen `transform`/`opacity` (WAAPI), náhoda až v prohlížeči. Běží jen když je
 * section vidět a karta je aktivní; `prefers-reduced-motion` = nic nepadá.
 */

const GRAVITY = 1500 // px/s²
const FALL = 'cubic-bezier(.33,0,.67,.33)' // přesně y = t²
const between = (min: number, max: number) => min + Math.random() * (max - min)

const SnowSlide = () => {
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!layerRef.current?.parentElement) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const layer: HTMLDivElement = layerRef.current
    const section: HTMLElement = layerRef.current.parentElement

    let visible = false
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    observer.observe(section)
    const canRun = () => visible && !document.hidden

    const timers = new Set<number>()
    const after = (ms: number, run: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        run()
      }, ms)
      timers.add(id)
    }

    const blob = (size: number, x: number, y: number) => {
      const el = document.createElement('span')
      el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size * 0.8}px;background:${size > 7 ? 'radial-gradient(circle at 45% 25%,#fff 55%,#e6c3d3 100%)' : '#fff'};border-radius:58% 42% 52% 48%/55% 48% 52% 45%;will-change:transform`
      layer.append(el)
      return el
    }

    // Dopad: pár zrnek odskočí obloukem a zmizí v závěji.
    const puff = (x: number, y: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const el = blob(between(2, 5), x, y)
        const dx = between(-26, 26)
        const up = between(8, 26)
        el.animate(
          [
            { transform: 'translate(0,0)', opacity: 1, easing: 'cubic-bezier(.33,.67,.67,1)' },
            { transform: `translate(${dx * 0.6}px,${-up}px)`, opacity: 1, easing: FALL },
            { transform: `translate(${dx}px,4px)`, opacity: 0 },
          ],
          { duration: between(380, 620), fill: 'forwards' },
        ).onfinish = () => el.remove()
      }
    }

    /** Povolí (kousek sjede), pak volný pád na `floor`. `y` = horní hrana kusu. */
    const drop = (
      el: Element & { style: CSSStyleDeclaration },
      opts: { x: number; y: number; floor: number; delay: number; spin: number; grains: number },
    ) => {
      const dist = Math.max(20, opts.floor - opts.y)
      const slip = 420
      const fall = Math.sqrt((2 * dist) / GRAVITY) * 1000
      const dx = between(-9, 9)
      const total = slip + fall
      el.animate(
        [
          { transform: 'translate(0,0) rotate(0)', easing: 'ease-in' },
          {
            transform: `translate(0,5px) rotate(${opts.spin * 0.08}deg)`,
            offset: slip / total,
            easing: FALL,
          },
          { transform: `translate(${dx}px,${dist}px) rotate(${opts.spin}deg)` },
        ],
        { duration: total, delay: opts.delay, fill: 'both' },
      ).onfinish = () => {
        el.remove()
        puff(opts.x + dx, opts.floor, opts.grains)
      }
    }

    // Podlaha = závěj (`SnowGround`) na spodku sekce; v hero je místo ní `SnowLedge`.
    const ground = section.querySelector('[data-snow-ground]')
    const floorY = () => section.clientHeight - (ground?.clientHeight ?? 24) * 0.5

    function slide(cap: SVGSVGElement) {
      const base = section.getBoundingClientRect()
      const r = cap.getBoundingClientRect()
      const left = r.left - base.left
      const top = r.top - base.top
      const floor = floorY()

      // Lomy: nestejně široké zaoblené kusy, dohromady celá čepice.
      const count = Math.max(5, Math.round(r.width / 42))
      const cuts = Array.from({ length: count + 1 }, (_, i) =>
        i === 0 || i === count ? i / count : (i + between(-0.28, 0.28)) / count,
      )
      const lap = 4 / r.width // kusy se překrývají, ať zaoblení nedělá mezery
      const fromLeft = Math.random() < 0.5

      for (let i = 0; i < count; i++) {
        const piece = cap.cloneNode(true) as SVGSVGElement
        const pc = (n: number) => `${(n * 100).toFixed(2)}%`
        const mid = (cuts[i] + cuts[i + 1]) / 2
        piece.removeAttribute('class')
        piece.removeAttribute('data-snow-cap')
        piece.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${r.width}px;height:${r.height}px;transform-origin:${pc(mid)} 50%;clip-path:inset(0 ${pc(1 - cuts[i + 1] - lap)} 0 ${pc(cuts[i] - lap)} round 11px);will-change:transform`
        layer.append(piece)
        const order = fromLeft ? i : count - 1 - i
        const x = left + mid * r.width
        const delay = order * 55 + between(0, 70)
        drop(piece, { x, y: top + r.height / 2, floor, delay, spin: between(-38, 38), grains: 4 })
        const crumb = blob(between(3, 7), x + between(-14, 14), top + r.height / 2)
        drop(crumb, {
          x,
          y: top + r.height / 2,
          floor,
          delay: delay + between(60, 260),
          spin: 90,
          grains: 1,
        })
      }

      const regrow = cap.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
        delay: 2600,
        duration: 9000,
        easing: 'cubic-bezier(.2,.7,.3,1)',
        fill: 'backwards',
      })
      regrow.onfinish = () => plan(cap, between(5000, 16000))
    }

    function plan(cap: SVGSVGElement, wait: number) {
      after(wait, () => (canRun() ? slide(cap) : plan(cap, 3000)))
    }

    // Hrudka z náhodného písmene sloganu.
    const clump = () => {
      const slogan = section.querySelector<HTMLElement>('[data-snow]')
      const texts = slogan
        ? [...slogan.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue?.trim())
        : []
      if (!slogan || !texts.length) return
      const text = texts[Math.floor(Math.random() * texts.length)]
      const at = Math.floor(Math.random() * text.nodeValue!.length)
      if (text.nodeValue![at] === ' ') return
      const range = document.createRange()
      range.setStart(text, at)
      range.setEnd(text, at + 1)
      const base = section.getBoundingClientRect()
      const r = range.getBoundingClientRect()
      const em = Number.parseFloat(getComputedStyle(slogan).fontSize)
      // Montserrat: horní hrana verzálek ≈ 0,268 em pod horní hranou řádkového boxu.
      const y = r.top - base.top + em * 0.268 - em * 0.03
      const x = r.left - base.left + r.width * between(0.3, 0.7)
      const parts = Math.round(between(2, 4))
      for (let i = 0; i < parts; i++) {
        const px = x + between(-0.06, 0.06) * em
        drop(blob(em * between(0.04, 0.1), px, y), {
          x: px,
          y,
          floor: floorY(),
          delay: i * between(30, 90),
          spin: between(-140, 140),
          grains: 2,
        })
      }
    }
    const planClump = (wait: number) =>
      after(wait, () => {
        if (canRun()) clump()
        planClump(between(4000, 11000))
      })

    // Převis nad sekcí (`SnowLedge`): vždy jen jedna věc — hrouda z laloku, nebo
    // jeden rampouch, který praskne, spadne a pomalu doroste.
    const ledge = section.previousElementSibling?.matches('[data-snow-ledge]')
      ? section.previousElementSibling
      : null
    const lobes = ledge?.querySelector<HTMLElement>('[data-lobes]')
    const onScreen = (x: number) => x > 12 && x < section.clientWidth - 12
    const pick = <T,>(items: T[]): T | undefined => items[Math.floor(Math.random() * items.length)]

    const dropLump = (box: HTMLElement) => {
      const base = section.getBoundingClientRect()
      const r = box.getBoundingClientRect()
      const lobe = pick(
        (box.dataset.lobes ?? '')
          .split(' ')
          .map((pair) => pair.split(',').map(Number))
          .map(([x, y]) => ({
            x: r.left - base.left + x * r.width,
            y: r.top - base.top + y * r.height,
          }))
          .filter(({ x }) => onScreen(x)),
      )
      if (!lobe) return
      const scale = r.height / 160
      const main = between(16, 30) * scale
      // Nepravidelná hrouda = tři kusy, které se utrhnou spolu, a drobky za nimi.
      const crumb = () => between(3, 8) * scale
      const sizes = [main, main * 0.72, main * 0.58, crumb(), crumb(), crumb()]
      const shifts = [0, -0.42, 0.4, between(-0.7, 0.7), between(-0.7, 0.7), between(-0.7, 0.7)]
      sizes.forEach((size, i) => {
        const x = lobe.x + shifts[i] * main
        const y = lobe.y - size * 0.75
        drop(blob(size, x - size / 2, y), {
          x,
          y,
          floor: floorY(),
          delay: i > 2 ? between(120, 420) : i * 25,
          spin: between(-70, 70),
          grains: i > 2 ? 1 : 4,
        })
      })
    }

    const busy = new Set<Element>()
    const breakIcicle = (box: HTMLElement) => {
      const base = section.getBoundingClientRect()
      const icicle = pick(
        [...box.querySelectorAll<SVGSVGElement>('[data-icicle]')].filter(
          (el) => !busy.has(el) && onScreen(el.getBoundingClientRect().left - base.left),
        ),
      )
      if (!icicle) return
      busy.add(icicle)
      const r = icicle.getBoundingClientRect()
      const x = r.left - base.left
      const y = r.top - base.top
      const floor = floorY() - r.height * 0.6
      const dist = floor - y
      const fall = Math.sqrt((2 * dist) / GRAVITY) * 1000
      const crack = 260
      const tilt = between(-9, 9)

      const piece = icicle.cloneNode(true) as SVGSVGElement
      piece.removeAttribute('data-icicle')
      piece.setAttribute('class', '')
      piece.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${r.width}px;height:${r.height}px;transform-origin:50% 20%;clip-path:inset(${(18 * box.clientHeight) / 160}px 0 0 0);will-change:transform`
      layer.append(piece)
      // Nejdřív se zachvěje, pak se ulomí; led padá skoro svisle.
      piece.animate(
        [
          { transform: 'rotate(0)' },
          { transform: 'rotate(1.6deg)', offset: (crack * 0.35) / (crack + fall) },
          { transform: 'rotate(-1.4deg)', offset: (crack * 0.7) / (crack + fall) },
          { transform: 'translateY(2px) rotate(0)', offset: crack / (crack + fall), easing: FALL },
          { transform: `translateY(${dist}px) rotate(${tilt}deg)` },
        ],
        { duration: crack + fall, fill: 'both' },
      ).onfinish = () => {
        piece.remove()
        puff(x + r.width / 2, floorY(), 9)
      }
      icicle.animate([{ transform: 'scale(.5,0)' }, { transform: 'scale(1,1)' }], {
        delay: between(3500, 6000),
        duration: between(14000, 20000),
        easing: 'cubic-bezier(.2,.6,.4,1)',
        fill: 'backwards',
      }).onfinish = () => busy.delete(icicle)
    }

    const planLedge = (box: HTMLElement, wait: number) =>
      after(wait, () => {
        const top = section.getBoundingClientRect().top
        if (canRun() && top > -40 && top < window.innerHeight - 80) {
          if (Math.random() < 0.55) dropLump(box)
          else breakIcicle(box)
        }
        planLedge(box, between(2500, 7000))
      })
    if (lobes) planLedge(lobes, between(7500, 9500))

    // První sesuv až po narostení čepic (CSS `snow-settle`), každá v jinou chvíli.
    const caps = [...section.querySelectorAll<SVGSVGElement>('[data-snow-cap]')]
    const first = Math.floor(Math.random() * caps.length)
    caps.forEach((cap, i) => plan(cap, i === first ? between(7000, 11000) : between(14000, 24000)))
    planClump(between(4000, 8000))

    return () => {
      observer.disconnect()
      timers.forEach((id) => window.clearTimeout(id))
      for (const animation of [...caps, ...busy].flatMap((el) => el.getAnimations())) {
        if (!(animation instanceof CSSAnimation)) animation.cancel()
      }
      layer.replaceChildren()
    }
  }, [])

  return (
    <div
      ref={layerRef}
      aria-hidden
      className={'pointer-events-none absolute inset-0 z-[3] overflow-hidden'}
    />
  )
}

export default SnowSlide
