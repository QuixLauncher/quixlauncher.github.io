// How the page moves. Everything follows the scroll through one loop, a little behind it, so it
// glides; films play only while they are in sight.
const $ = (selector, within = document) => within.querySelector(selector)
const $$ = (selector, within = document) => [...within.querySelectorAll(selector)]
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v))
const span = (v, from, to) => clamp((v - from) / (to - from))
const mix = (a, b, t) => a + (b - a) * t
const soft = t => t * t * t * (t * (t * 6 - 15) + 10)
const out = t => 1 - (1 - t) ** 4
const back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const upright = matchMedia('(max-aspect-ratio: 4/5)')
let language = 'pt'
let stopped = calm.matches
root.classList.toggle('calm', calm.matches)

// ---------------------------------------------------------------- films
// A film that plays by itself: read when it comes near, playing only in sight.
const films = new Map()
const near = new IntersectionObserver(
  entries => {
    for (const entry of entries) {
      const film = films.get(entry.target)
      film.near = entry.isIntersecting
      if (film.near) film.read()
    }
  },
  { rootMargin: '120% 0px' },
)
const seen = new IntersectionObserver(
  entries => {
    for (const entry of entries) {
      const film = films.get(entry.target)
      film.seen = entry.isIntersecting
      film.settle()
    }
  },
  { threshold: 0.15 },
)
for (const video of $$('[data-film]')) {
  const film = {
    video,
    near: false,
    seen: false,
    wanted: true,
    read() {
      const source = `film/${video.dataset.film}-${language}.mp4`
      if (!film.near || video.getAttribute('src') === source) return
      video.poster = `img/${language}/${video.dataset.film}.webp`
      video.src = source
      video.load()
      // Standing still, a film shows its middle: many begin with their menu still coming in.
      if (stopped) video.addEventListener('loadedmetadata', () => (video.currentTime = video.duration / 2), { once: true })
      film.settle()
    },
    settle() {
      if (film.seen && film.wanted && !stopped) video.play().catch(() => {})
      else video.pause()
    },
    want(on, again) {
      if (film.wanted === on) return
      film.wanted = on
      if (on && again && video.readyState) video.currentTime = 0
      film.settle()
    },
  }
  films.set(video, film)
  near.observe(video)
  seen.observe(video)
}
const filmOf = name => films.get($(`[data-film=${name}]`))

// A film the scroll moves. It is kept whole in memory, so any moment of it is at hand.
const scrubs = {}
for (const video of $$('[data-scrub]')) {
  const scrub = { video, ready: false, asked: false, at: -1 }
  scrubs[video.dataset.scrub] = scrub
  const watch = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting) || scrub.asked || calm.matches) return
      scrub.asked = true
      watch.disconnect()
      fetch(`film/${video.dataset.scrub}${upright.matches ? '-tall' : ''}.mp4`)
        .then(answer => (answer.ok ? answer.blob() : Promise.reject(answer.status)))
        .then(whole => {
          video.src = URL.createObjectURL(whole)
          video.addEventListener('loadeddata', () => {
            scrub.ready = true
            video.classList.add('ready')
            again()
          })
          video.load()
        })
        .catch(() => {}) // The picture stays.
    },
    { rootMargin: '150% 0px' },
  )
  // It may have been moving when the scroll stopped: it still has to reach the right moment.
  video.addEventListener('seeked', again)
  watch.observe(video)
}
/** Every section is drawn once more, even if nothing scrolled. */
function again() {
  for (const one of scenes) one.drawn = undefined
}
function seek(name, t) {
  const { video, ready } = scrubs[name]
  if (!ready || video.seeking) return
  const to = t * (video.duration - 0.05)
  if (Math.abs(to - scrubs[name].at) < 0.012) return
  scrubs[name].at = to
  video.currentTime = to
}

// ---------------------------------------------------------------- scenes
const scenes = []
/** `draw` gets how far the section has gone by, from 0 to 1, whenever that changes. */
function scene(selector, draw) {
  const element = $(selector)
  const one = { element, draw, at: -1, top: 0, length: 1, to: 0, on: false }
  scenes.push(one)
  return one
}
function measure() {
  for (const one of scenes) {
    const box = one.element.getBoundingClientRect()
    one.top = box.top + scrollY
    one.length = Math.max(1, box.height - innerHeight)
    one.height = box.height
  }
}

// The valley, the launcher, the game.
const voyage = $('.voyage')
const world = $('.world', voyage)
const flight = $('.flight', voyage)
const game = $('.game', voyage)
const pieces = $('.pieces', voyage)
const frame = $('.frame', voyage)
const haze = $('.haze', voyage)
const morning = $('.morning', voyage)
const shade = $('.shade', voyage)
const arrow = $('.arrow', voyage)
const first = $('.say.first')
const second = $('.say.second')
const heroLines = () => $$('.hero-words h1 span')
// Where each piece's picture and glass are in the window (percent), where it comes from, and when.
const BOXES = {
  bar: { pic: [2.148, 1.688, 96.367, 2.062], box: [0, 0, 100, 5.5], from: [0, -60], start: 0.5 },
  side: { pic: [1.25, 5.5, 18.438, 92.5], box: [1.25, 5.5, 18.438, 92.5], from: [-420, 0], start: 0.44 },
  words: { pic: [20.938, 6.562, 36.523, 56.0], box: [22.188, 48.387, 51.862, 13.613], from: [0, 160], start: 0.47 },
  worlds: { pic: [20.938, 65.25, 25.078, 30.25], box: [20.938, 65.25, 25.104, 30.197], from: [0, 420], start: 0.485 },
  time: { pic: [47.266, 65.25, 25.156, 30.25], box: [47.291, 65.25, 25.104, 30.197], from: [0, 420], start: 0.505 },
  shots: { pic: [73.672, 65.25, 25.078, 30.25], box: [73.645, 65.25, 25.105, 30.197], from: [0, 420], start: 0.525 },
  play: { pic: [76.016, 54.25, 21.484, 7.75], box: [76.237, 52.25, 21.263, 9.75], from: [260, 0], start: 0.53 },
}
const parts = $$('.piece', voyage).map((element, depth) => {
  const part = { element, name: element.dataset.piece, depth, ...BOXES[element.dataset.piece] }
  const [x, y, w, h] = part.box
  element.style.transformOrigin = `${x + w / 2}% ${y + h / 2}%`
  const [px, py, pw, ph] = part.pic
  $('img', element).style.cssText = `left:${px}%;top:${py}%;width:${pw}%;height:${ph}%`
  const glass = $('i', element)
  if (glass) glass.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`
  return part
})
const hand = { x: 0, y: 0, tx: 0, ty: 0 }
addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return
  hand.tx = event.clientX / innerWidth - 0.5
  hand.ty = event.clientY / innerHeight - 0.5
})
/** Where the launcher's window is, and where the game's (as large as fits, never cut). */
let box = { w: 0, h: 0, x: 0, y: 0 }
let full = box
function fit() {
  const tall = upright.matches
  const w = tall ? innerWidth * 0.94 : Math.min(innerWidth * 0.8, innerHeight * 0.7 * 1.6)
  box = { w, h: w / 1.6, x: (innerWidth - w) / 2, y: (innerHeight - w / 1.6) * (tall ? 0.5 : 0.66) }
  const g = Math.min(innerWidth, (innerHeight * 16) / 9)
  full = { w: g, h: (g * 9) / 16, x: (innerWidth - g) / 2, y: (innerHeight - (g * 9) / 16) / 2 }
  for (const video of [game, ...$$('.hud-film video')])
    Object.assign(video.style, { left: `${full.x}px`, top: `${full.y}px`, width: `${full.w}px`, height: `${full.h}px` })
  Object.assign(pieces.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` })
  Object.assign(frame.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` })
}
const journey = scene('.voyage', p => {
  seek('flight', span(p, 0, 0.42))
  // The words leave upwards, one line after the other.
  heroLines().forEach((line, i) => {
    const t = soft(span(p, 0.05 + i * 0.02, 0.19 + i * 0.02))
    line.style.transform = `translate3d(0, ${-t * 34}vh, 0) scale(${1 + t * 0.12})`
    line.style.opacity = 1 - t
  })
  const act = span(p, 0.03, 0.12)
  const block = $('.hero-act')
  block.style.opacity = 1 - act
  block.style.transform = `translate3d(0, ${act * 40}px, 0)`
  block.style.visibility = act === 1 ? 'hidden' : ''
  morning.style.opacity = 1 - span(p, 0.05, 0.24)

  // The window: closes around the valley, and opens again into the game.
  const opens = soft(span(p, 0.77, 0.88))
  const closes = soft(span(p, 0.4, 0.54))
  const w = closes * (1 - opens)
  const edge = side => mix(side(box) * closes, side(full), opens)
  const inset = [
    edge(b => b.y),
    edge(b => innerWidth - b.x - b.w),
    edge(b => innerHeight - b.y - b.h),
    edge(b => b.x),
  ]
  world.style.clipPath = `inset(${inset.map(v => Math.max(0, v).toFixed(1) + 'px').join(' ')} round ${(w * 22).toFixed(1)}px)`
  const cover = b => Math.max(b.w / innerWidth, b.h / innerHeight)
  const shrink = mix(mix(1, cover(box) * 1.02, closes), cover(full), opens)
  const cx = (box.x + box.w / 2 - innerWidth / 2) * w,
    cy = (box.y + box.h / 2 - innerHeight / 2) * w
  flight.style.transform = `translate3d(${cx}px, ${cy}px, 0) scale(${shrink})`
  frame.style.opacity = w
  haze.style.transform = `scale(${1.25 - w * 0.12})`

  // The pieces of the launcher.
  const leave = span(p, 0.775, 0.87)
  const unit = box.w / 1280
  for (const part of parts) {
    const come = span(p, part.start, part.start + 0.1)
    const t = part.name === 'play' ? back(come) : out(come)
    const go = soft(clamp(leave * 1.5 - (6 - part.depth) * 0.05))
    const lean = w * (part.depth + 2) * 1.6
    const x = part.from[0] * unit * (1 - t) - hand.x * lean
    const y = part.from[1] * unit * (1 - t) - hand.y * lean
    part.element.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${(mix(0.9, 1, t) + go * (0.35 + part.depth * 0.09)).toFixed(4)})`
    part.element.style.opacity = clamp(come * 2.5) * (1 - go)
  }
  pieces.style.visibility = p > 0.42 && leave < 1 ? 'visible' : 'hidden'
  shade.style.opacity = span(p, 0.44, 0.54) * (1 - leave)

  // The pointer goes to Play and presses it.
  const walk = soft(span(p, 0.645, 0.735))
  const pressed = span(p, 0.742, 0.755) * (1 - span(p, 0.76, 0.775))
  arrow.style.opacity = span(p, 0.63, 0.66) * (1 - leave)
  arrow.style.left = `${mix(58, 88.5, walk)}%`
  arrow.style.top = `${mix(92, 58.4, walk) - Math.sin(walk * Math.PI) * 5}%`
  arrow.style.transform = `scale(${1 - pressed * 0.16})`
  const play = parts.find(part => part.name === 'play').element
  if (pressed) play.style.transform += ` scale(${1 - pressed * 0.07})`

  // The game.
  const shows = span(p, 0.83, 0.885)
  game.style.opacity = shows
  game.style.visibility = shows ? 'visible' : 'hidden'
  filmOf('title').want(shows > 0, true)
  say(first, span(p, 0.5, 0.57), span(p, 0.75, 0.8))
  say(second, span(p, 0.87, 0.93), 0)
})
/** A heading that comes up into place and leaves upwards. */
function say(element, come, leave) {
  const t = out(come)
  element.style.opacity = t * (1 - leave)
  element.style.transform = `translate3d(0, ${(1 - t) * 60 - leave * 50}px, 0)`
  element.style.visibility = come && leave < 1 ? 'visible' : 'hidden'
}

// The menus: each has its stretch of the section.
const menus = $('.menus')
const order = $$('[data-go]', menus).map(button => button.dataset.go)
const screen = $('.screen', menus)
const glow = $('.glow', menus)
const light = glow.getContext('2d', { alpha: false })
// The valley lights it until the menus' own films play.
const valley = new Image()
valley.onload = () => light.drawImage(valley, 0, 0, 32, 18)
valley.src = 'img/flight.webp'
let showing = -1
const menuScene = scene('.menus', p => {
  const now = clamp(Math.floor(p * order.length * 0.999), 0, order.length - 1)
  show(now)
  const come = out(span(p, -0.12, 0.06))
  const stretch = p * order.length - now
  screen.style.transform = `perspective(1600px) translate3d(0, ${(1 - come) * 90}px, 0) rotateY(${mix(-9, -2.5, soft(clamp(stretch)))}deg) rotateX(${mix(7, 1.5, come)}deg)`
  menus.style.setProperty('--along', clamp(stretch).toFixed(3))
})
function show(index) {
  if (index === showing) return
  const down = index > showing
  showing = index
  $$('.names li', menus).forEach((item, i) => {
    item.classList.toggle('on', i === index)
    $('button', item).setAttribute('aria-pressed', String(i === index))
  })
  order.forEach((name, i) => {
    const film = filmOf(name)
    film.want(i === index, true)
    film.video.dataset.place = i === index ? 'on' : i < index ? 'before' : 'after'
    film.video.style.setProperty('--way', down ? 1 : -1)
  })
}
for (const [i, button] of $$('[data-go]', menus).entries())
  button.addEventListener('click', () => {
    if (calm.matches) show(i)
    else scrollTo({ top: menuScene.top + menuScene.length * ((i + 0.25) / order.length), behavior: 'smooth' })
  })
show(0)
/** The screen lights the wall behind it. */
function shine() {
  const video = $(`[data-film=${order[showing]}]`)
  if (video.readyState >= 2 && !video.paused) light.drawImage(video, 0, 0, 32, 18)
}

// The HUD film opens until it fills the window.
const hudFilm = $('.hud-film')
const hudWords = $('.hud-words')
scene('.hud', p => {
  const t = soft(span(p, 0.02, 0.5))
  // Ends where the whole picture fits: what it shows is in its corners.
  const side = mix(innerWidth * (upright.matches ? 0.05 : 0.19), full.x, t),
    top = mix(innerHeight * (upright.matches ? 0.38 : 0.47), full.y, t),
    low = mix(innerHeight * (upright.matches ? 0.3 : -0.12), full.y, t)
  hudFilm.style.clipPath = `inset(${top}px ${side}px ${low}px ${side}px round ${mix(28, full.x || full.y ? 18 : 0, t)}px)`
  for (const video of $$('video', hudFilm))
    video.style.transform = `translate3d(0, ${mix(upright.matches ? 4 : 26, 0, t)}vh, 0) scale(${mix(0.72, 1, t)})`
  const lines = $$('.hud h2 span')
  lines.forEach((line, i) => {
    line.style.transform = `translate3d(${(i ? 1 : -1) * t * 26}vw, ${-t * 30}vh, 0)`
    line.style.opacity = 1 - span(p, 0.08, 0.25)
  })
  const words = out(span(p, 0.52, 0.7))
  hudWords.style.opacity = words
  hudWords.style.transform = `translate3d(0, ${(1 - words) * 70}px, 0)`
  hudWords.style.visibility = words ? 'visible' : 'hidden'
})
const hudSwitch = $('.switch')
function hudShow(name) {
  for (const button of $$('[data-hud]')) {
    const on = button.dataset.hud === name
    button.setAttribute('aria-pressed', String(on))
    const film = filmOf(button.dataset.hud)
    film.want(on, true)
    film.video.classList.toggle('on', on)
    if (on) {
      hudSwitch.style.setProperty('--x', `${button.offsetLeft}px`)
      hudSwitch.style.setProperty('--w', `${button.offsetWidth}px`)
    }
  }
}
for (const button of $$('[data-hud]')) button.addEventListener('click', () => hudShow(button.dataset.hud))

// The launcher's windows stand up as they come.
for (const [i, pair] of $$('.pair').entries()) {
  const pane = $('.window', pair)
  const one = scene('.pair', () => {})
  one.element = pair
  one.passing = true
  one.draw = p => {
    const t = out(span(p, 0.06, 0.5))
    const side = i % 2 ? -1 : 1
    pane.style.transform = `perspective(1700px) translate3d(0, ${upright.matches ? 0 : mix(120, -24, p)}px, 0) rotateX(${mix(26, 0, t)}deg) rotateY(${mix(side * 13, side * 2, t)}deg) scale(${mix(0.86, 1, t)})`
    pane.style.opacity = clamp(p * 6)
  }
}
const also = $('.also')
const strip = scene('.also', p => {
  also.style.transform = `translate3d(${mix(8, -Math.max(0, also.scrollWidth - innerWidth * 0.75) / innerWidth * 100, p)}vw, 0, 0)`
})
strip.passing = true

// The sun goes down while the numbers go up.
const counts = $$('[data-count]')
const bars = $('.bars')
scene('.speed', p => {
  seek('sunset', span(p, 0, 0.95))
  const a = out(span(p, 0.12, 0.42)),
    b = out(span(p, 0.3, 0.78))
  bars.style.setProperty('--a', a)
  bars.style.setProperty('--b', b)
  counts[0].textContent = Math.round(315 * a)
  counts[1].textContent = Math.round(731 * b)
})

// Each word lights up as it is read.
const lit = $('.lit')
let litWords = []
function wrapWords() {
  lit.innerHTML = lit.textContent
    .split(' ')
    .map(word => `<span>${word}</span>`)
    .join(' ')
  litWords = $$('span', lit)
}
const reading = scene('.lit', p => {
  const at = span(p, 0.22, 0.72) * (litWords.length + 6)
  litWords.forEach((word, i) => (word.style.opacity = mix(0.16, 1, clamp((at - i) / 6))))
})
reading.passing = true

const endWords = $('.end-words')
scene('.end', p => {
  seek('night', span(p, 0, 0.9) * 0.64) // Stops with the moon above the words.
  const t = out(span(p, 0.3, 0.75))
  endWords.style.opacity = span(p, 0.3, 0.55)
  endWords.style.transform = `translate3d(0, ${(1 - t) * 130}px, 0) scale(${mix(0.92, 1, t)})`
})

// Headings that rise into place once.
const rising = new IntersectionObserver(
  entries => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.classList.add('up')
        rising.unobserve(entry.target)
      }
  },
  { rootMargin: '0px 0px -14% 0px' },
)
for (const element of $$('[data-rise]')) rising.observe(element)

// ---------------------------------------------------------------- petals over the valley
const petals = $('.petals')
const brush = petals.getContext('2d')
let drift = []
let grain = 1
function scatter() {
  grain = Math.min(devicePixelRatio, 1.5)
  petals.width = innerWidth * grain
  petals.height = innerHeight * grain
  brush.setTransform(grain, 0, 0, grain, 0, 0)
  drift = Array.from({ length: Math.round(clamp(innerWidth / 34, 14, 46)) }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    size: 4 + Math.random() ** 3 * 15,
    turn: Math.random() * 6.28,
    spin: (Math.random() - 0.5) * 1.6,
    sway: Math.random() * 6.28,
    tint: ['#f7c4da', '#f2a7c8', '#fbe0ec'][Math.floor(Math.random() * 3)],
  }))
}
let wind = 0
function blow(seconds, strength) {
  petals.style.visibility = strength > 0.01 ? 'visible' : 'hidden'
  if (strength <= 0.01) return
  brush.clearRect(0, 0, innerWidth, innerHeight)
  brush.globalAlpha = strength
  for (const petal of drift) {
    const closeness = petal.size / 12
    petal.sway += seconds * 1.3
    petal.turn += petal.spin * seconds
    petal.x += (26 + Math.sin(petal.sway) * 22) * closeness * seconds
    petal.y += (30 * closeness - wind * closeness * 0.55) * seconds
    if (petal.x > innerWidth + 30) petal.x = -30
    if (petal.y > innerHeight + 30) petal.y = -30
    else if (petal.y < -40) petal.y = innerHeight + 30
    // Square, like everything here, and thin as it turns.
    brush.setTransform(grain, 0, 0, grain, 0, 0)
    brush.translate(petal.x, petal.y)
    brush.rotate(petal.turn)
    brush.fillStyle = petal.tint
    const thin = 0.35 + 0.65 * Math.abs(Math.cos(petal.sway * 0.9))
    brush.fillRect(-petal.size / 2, (-petal.size * thin) / 2, petal.size, petal.size * thin)
  }
  brush.setTransform(grain, 0, 0, grain, 0, 0)
}

// ---------------------------------------------------------------- the loop
let before = performance.now()
let last = scrollY
let shone = 0
function place(one) {
  one.to = one.passing
    ? (scrollY + innerHeight - one.top) / (innerHeight + one.height)
    : (scrollY - one.top) / one.length
  return one.to
}
function turn(now) {
  const seconds = Math.min(0.05, (now - before) / 1000)
  before = now
  wind += ((scrollY - last) / Math.max(seconds, 0.001) - wind) * Math.min(1, seconds * 8)
  last = scrollY
  const ease = 1 - Math.exp(-seconds * 11)
  hand.x += (hand.tx - hand.x) * ease * 0.6
  hand.y += (hand.ty - hand.y) * ease * 0.6
  for (const one of scenes) {
    const to = place(one)
    const inSight = scrollY + innerHeight > one.top - innerHeight * 0.5 && scrollY < one.top + one.height + innerHeight * 0.5
    if (!inSight) {
      // Left behind at once, whole: nothing half done when coming back.
      if (one.on) one.draw(clamp((one.at = to), one.passing ? 0 : -0.2, 1))
      one.on = false
      continue
    }
    one.at = one.on ? one.at + (to - one.at) * ease : to
    one.on = true
    const still = Math.abs(to - one.at) < 0.00004
    if (!still || one.drawn !== one.at || one === journey) one.draw(clamp(one.at, one.passing ? 0 : -0.2, 1))
    one.drawn = one.at
  }
  if (!stopped) blow(seconds, journey.on ? 1 - span(journey.at, 0.34, 0.46) : 0)
  if (menuScene.on && now - shone > 90) {
    shone = now
    shine()
  }
  requestAnimationFrame(turn)
}

// The bar steps aside going down, and comes back going up.
const bar = $('.bar')
let turned = scrollY
addEventListener(
  'scroll',
  () => {
    const y = scrollY
    if (Math.abs(y - turned) < 12) return
    bar.classList.toggle('away', y > turned && y > innerHeight * 0.6)
    turned = y
  },
  { passive: true },
)
bar.addEventListener('focusin', () => bar.classList.remove('away'))

// ---------------------------------------------------------------- languages
const pt = { title: document.title, text: {}, label: {} }
for (const element of $$('[data-t]')) pt.text[element.dataset.t] = element.innerHTML
for (const element of $$('[data-label]')) pt.label[element.dataset.label] = element.getAttribute('aria-label')
const toggle = $('#lang')
function speak(next) {
  language = next
  const words = next === 'en' ? window.ENGLISH : pt
  root.lang = next === 'en' ? 'en' : 'pt-PT'
  document.title = words.title
  for (const element of $$('[data-t]')) element.innerHTML = words.text[element.dataset.t]
  for (const element of $$('[data-label]')) element.setAttribute('aria-label', words.label[element.dataset.label])
  for (const part of parts) $('img', part.element).src = `img/${next}/home-${part.name}.webp`
  toggle.textContent = next === 'en' ? 'PT' : 'EN'
  toggle.setAttribute('aria-label', next === 'en' ? 'Ler esta página em português' : 'Read this page in English')
  wrapWords()
  for (const film of films.values()) film.read()
  for (const one of scenes) one.drawn = undefined
  requestAnimationFrame(() => {
    measure()
    hudShow($('[data-hud][aria-pressed=true]').dataset.hud)
  })
}
let chosen = null
try {
  chosen = localStorage.getItem('quix-language')
} catch {
  // The browser keeps nothing: its own language decides.
}
toggle.addEventListener('click', () => {
  const next = language === 'en' ? 'pt' : 'en'
  try {
    localStorage.setItem('quix-language', next)
  } catch {
    // It still changes for this visit.
  }
  const change = () => speak(next)
  if (document.startViewTransition && !calm.matches) document.startViewTransition(change)
  else change()
})

const still = $('#still')
still.addEventListener('click', () => {
  stopped = !stopped
  still.setAttribute('aria-pressed', String(stopped))
  for (const film of films.values()) film.settle()
})
still.setAttribute('aria-pressed', String(stopped))

// ---------------------------------------------------------------- begin
function lay() {
  fit()
  measure()
  scatter()
  for (const one of scenes) one.drawn = undefined
}
speak(chosen ?? (navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en'))
lay()
hudShow('hud')
new ResizeObserver(measure).observe(document.body)
let wide = innerWidth
addEventListener('resize', () => {
  // A phone's address bar coming and going is not a new window.
  if (innerWidth === wide && upright.matches) return
  wide = innerWidth
  lay()
})
calm.addEventListener('change', () => location.reload())
// Without motion nothing follows the scroll: style.css stands everything where it ends.
if (!calm.matches) requestAnimationFrame(turn)
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('awake')))
