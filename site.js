// How the page moves. The scroll only says which scene is on: the scene then plays by itself, as
// films and as CSS transitions the graphics card runs alone. What does follow the scroll is moved,
// turned or faded, never drawn again, so it stays smooth on a 280 Hz screen and on a weak PC.
const $ = (selector, within = document) => within.querySelector(selector)
const $$ = (selector, within = document) => [...within.querySelectorAll(selector)]
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v))
const span = (v, from, to) => clamp((v - from) / (to - from))
const mix = (a, b, t) => a + (b - a) * t
const soft = t => t * t * t * (t * (t * 6 - 15) + 10)
const out = t => 1 - (1 - t) ** 4
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const upright = matchMedia('(max-aspect-ratio: 4/5)')
const small = matchMedia('(max-width: 860px)')
let language = 'pt'
const stopped = calm.matches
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

// A film that plays once, when its scene comes, and stays on its last picture.
const takes = {}
for (const video of $$('[data-once]')) {
  const name = video.dataset.once
  const take = {
    video,
    on: false,
    play() {
      take.on = true
      if (calm.matches || !video.readyState) return
      if (stopped) return void (video.currentTime = video.duration)
      video.currentTime = 0
      video.play().catch(() => {})
    },
    rest() {
      take.on = false
      video.pause()
    },
    /** Straight to its last picture. */
    end() {
      take.on = true
      video.pause()
      if (video.readyState) video.currentTime = video.duration
    },
  }
  takes[name] = take
  video.addEventListener('loadeddata', () => take.on && take.play())
  if (calm.matches) continue
  const watch = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      watch.disconnect()
      const shape = name !== 'flight' ? (upright.matches ? '-tall' : '') : small.matches ? '-small' : ''
      video.src = `film/${name}${shape}.mp4`
      video.load()
    },
    { rootMargin: '150% 0px' },
  )
  watch.observe(video)
}

// ---------------------------------------------------------------- scenes
const scenes = []
/** `draw` gets how far the section has gone by, from 0 to 1, whenever that changes. */
function scene(element, draw, passing = false) {
  const one = { element, draw, passing, at: -1, top: 0, length: 1, on: false }
  scenes.push(one)
  return one
}
function measure() {
  for (const one of scenes) {
    // Where it lies on the page, whatever moves inside it.
    let top = 0
    for (let e = one.element; e; e = e.offsetParent) top += e.offsetTop
    one.top = top
    one.height = one.element.offsetHeight
    one.length = Math.max(1, one.height - innerHeight)
  }
}
/** A section in steps: `change` is told when another one begins. */
function steps(element, starts, change) {
  let now = 0
  element.dataset.at = 0
  return scene(element, p => {
    const next = starts.findLastIndex(start => p >= start) + 1
    if (next === now) return
    const before = now
    now = next
    element.dataset.at = now
    change(now, before)
  })
}

// The valley, the launcher, the game.
const voyage = $('.voyage')
// Where each piece's picture and glass are in the window (percent), and where it comes from.
const BOXES = {
  side: { pic: [1.25, 5.5, 18.438, 92.5], box: [1.25, 5.5, 18.438, 92.5], from: [-420, 0] },
  words: { pic: [20.938, 6.562, 36.523, 56.0], box: [22.188, 48.387, 51.862, 13.613], from: [0, 160] },
  worlds: { pic: [20.938, 65.25, 25.078, 30.25], box: [20.938, 65.25, 25.104, 30.197], from: [0, 420] },
  bar: { pic: [2.148, 1.688, 96.367, 2.062], box: [0, 0, 100, 5.5], from: [0, -60] },
  time: { pic: [47.266, 65.25, 25.156, 30.25], box: [47.291, 65.25, 25.104, 30.197], from: [0, 420] },
  shots: { pic: [73.672, 65.25, 25.078, 30.25], box: [73.645, 65.25, 25.105, 30.197], from: [0, 420] },
  play: { pic: [76.016, 54.25, 21.484, 7.75], box: [76.237, 52.25, 21.263, 9.75], from: [260, 0] },
}
const arrival = Object.keys(BOXES)
const parts = $$('.piece', voyage).map((element, depth) => {
  const part = { element, name: element.dataset.piece, depth, ...BOXES[element.dataset.piece] }
  const [x, y, w, h] = part.box
  element.style.transformOrigin = `${x + w / 2}% ${y + h / 2}%`
  element.style.setProperty('--turn', arrival.indexOf(part.name))
  element.style.setProperty('--depth', depth)
  const [px, py, pw, ph] = part.pic
  $('img', element).style.cssText = `left:${px}%;top:${py}%;width:${pw}%;height:${ph}%`
  // The glass is a soft copy of the valley behind it, already blurred.
  const glass = $('i', element)
  if (glass)
    glass.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;background-size:${1e4 / w}% ${1e4 / h}%;background-position:${(x / (100 - w)) * 100}% ${(y / (100 - h)) * 100}%`
  return part
})
const px = v => `${v.toFixed(1)}px`
/** Where the launcher's window is, and where the game's (as large as fits, never cut). */
function fit() {
  const tall = upright.matches
  const w = tall ? innerWidth * 0.94 : Math.min(innerWidth * 0.8, innerHeight * 0.7 * 1.6)
  const h = w / 1.6
  const x = (innerWidth - w) / 2
  const y = (innerHeight - h) * (tall ? 0.5 : 0.66)
  const gw = Math.min(innerWidth, (innerHeight * 16) / 9)
  const gh = (gw * 9) / 16
  const set = (name, value) => voyage.style.setProperty(name, value)
  set('--x', px(x))
  set('--y', px(y))
  set('--w', px(w))
  set('--h', px(h))
  // From the middle of the window to the middle of the screen.
  set('--dy', px(innerHeight / 2 - (y + h / 2)))
  set('--fill', (Math.max(innerWidth / w, innerHeight / h) * 1.06).toFixed(4))
  set('--open', (gh / h).toFixed(4))
  set('--shut', (h / gh).toFixed(4))
  for (const element of [$('.game', voyage), $('.hud-film')])
    Object.assign(element.style, {
      left: px((innerWidth - gw) / 2),
      top: px((innerHeight - gh) / 2),
      width: px(gw),
      height: px(gh),
    })
  for (const part of parts) {
    part.element.style.setProperty('--fx', px((part.from[0] * w) / 1280))
    part.element.style.setProperty('--fy', px((part.from[1] * w) / 1280))
  }
}
const hand = { x: 0, y: 0, tx: 0, ty: 0 }
addEventListener(
  'pointermove',
  event => {
    if (event.pointerType !== 'mouse') return
    hand.tx = event.clientX / innerWidth - 0.5
    hand.ty = event.clientY / innerHeight - 0.5
  },
  { passive: true },
)
const journey = steps(voyage, [0.045, 0.6], (now, before) => {
  if (now === 1 && before === 0) takes.flight.play()
  else if (now) takes.flight.end()
  else takes.flight.rest()
  filmOf('title').want(now === 2, true)
})
filmOf('title').want(false)
// The first film costs the browser a moment to start: it starts once unseen, under the first
// picture, before anybody scrolls.
takes.flight.video.addEventListener(
  'loadeddata',
  () => {
    const { video } = takes.flight
    if (takes.flight.on || stopped) return
    voyage.classList.add('warming')
    video.play().catch(() => {})
    setTimeout(() => {
      voyage.classList.remove('warming')
      if (takes.flight.on) return
      video.pause()
      video.currentTime = 0
    }, 350)
  },
  { once: true },
)
takes.flight.video.addEventListener('playing', () => voyage.classList.add('flying'))
takes.flight.video.addEventListener('seeked', () => voyage.classList.add('flying'))

// The menus: each has its stretch of the section.
const menus = $('.menus')
const order = $$('[data-go]', menus).map(button => button.dataset.go)
const screen = $('.screen', menus)
const glows = $$('.glow', menus)
const threads = $$('.names li > div', menus).map(one => one.appendChild(document.createElement('i')))
let showing = -1
const menuScene = scene(menus, p => {
  const now = clamp(Math.floor(p * order.length * 0.999), 0, order.length - 1)
  show(now)
  const come = out(span(p, -0.12, 0.06))
  const stretch = clamp(p * order.length - now)
  screen.style.transform = `perspective(1600px) translate3d(0, ${((1 - come) * 90).toFixed(2)}px, 0) rotateY(${mix(-9, -2.5, soft(stretch)).toFixed(3)}deg) rotateX(${mix(7, 1.5, come).toFixed(3)}deg)`
  threads[now].style.transform = `scaleX(${stretch.toFixed(4)})`
})
function show(index) {
  if (index === showing) return
  showing = index
  $$('.names li', menus).forEach((item, i) => {
    item.classList.toggle('on', i === index)
    $('button', item).setAttribute('aria-pressed', String(i === index))
  })
  order.forEach((name, i) => {
    const film = filmOf(name)
    film.want(i === index, true)
    film.video.dataset.place = i === index ? 'on' : i < index ? 'before' : 'after'
    glows[i].classList.toggle('on', i === index)
  })
}
for (const [i, button] of $$('[data-go]', menus).entries())
  button.addEventListener('click', () => {
    if (calm.matches) show(i)
    else glide(menuScene.top + menuScene.length * ((i + 0.25) / order.length))
  })
show(0)

// The HUD film opens until it fills the window.
steps($('.hud'), [0.16], () => {})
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
  const side = i % 2 ? -1 : 1
  scene(
    pair,
    p => {
      const t = out(span(p, 0.06, 0.5))
      pane.style.transform = `perspective(1700px) translate3d(0, ${(upright.matches ? 0 : mix(120, -24, p)).toFixed(2)}px, 0) rotateX(${mix(26, 0, t).toFixed(3)}deg) rotateY(${mix(side * 13, side * 2, t).toFixed(3)}deg) scale(${mix(0.86, 1, t).toFixed(4)})`
      pane.style.opacity = clamp(p * 6).toFixed(3)
    },
    true,
  )
}
const also = $('.also')
let reach = 0
scene(also, p => (also.style.transform = `translate3d(${(mix(0.08, -reach, p) * innerWidth).toFixed(2)}px, 0, 0)`), true)

// The sun goes down while the numbers go up.
const counts = $$('[data-count]')
let counting = 0
steps($('.speed'), [-0.25], now => {
  if (!now) return takes.sunset.rest()
  takes.sunset.play()
  const began = performance.now()
  const mine = ++counting
  const count = time => {
    if (mine !== counting) return
    const passed = (time - began) / 1000
    counts.forEach((one, i) => (one.textContent = Math.round(one.dataset.count * out(span(passed, 0.25 + i * 0.7, 1.6 + i * 1.2)))))
    if (passed < 3) requestAnimationFrame(count)
  }
  requestAnimationFrame(count)
})

// Each word lights up as it is read.
const lit = $('.lit')
let litWords = []
let litUpTo = -1
function wrapWords() {
  lit.innerHTML = lit.textContent
    .split(' ')
    .map(word => `<span>${word}</span>`)
    .join(' ')
  litWords = $$('span', lit)
  litUpTo = -1
}
scene(
  lit,
  p => {
    const to = Math.round(span(p, 0.2, 0.66) * litWords.length)
    if (to === litUpTo) return
    litUpTo = to
    litWords.forEach((word, i) => word.classList.toggle('on', i < to))
  },
  true,
)

steps($('.end'), [-0.35], now => (now ? takes.night.play() : takes.night.rest()))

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

// Petals over the valley: the graphics card lets them fall.
if (!calm.matches)
  $('.petals').append(
    ...Array.from({ length: small.matches ? 14 : 30 }, () => {
      const petal = document.createElement('i')
      const size = 4 + Math.random() ** 3 * 15
      const seconds = (17 - size * 0.55) * (0.8 + Math.random() * 0.5)
      petal.style.cssText = `left:${(Math.random() * 115 - 20).toFixed(1)}%;--size:${size.toFixed(1)}px;--far:${(10 + size * 1.6).toFixed(1)}vw;--spin:${Math.round((Math.random() - 0.5) * 1400)}deg;animation-duration:${seconds.toFixed(1)}s;animation-delay:${(-Math.random() * seconds).toFixed(1)}s;background:${['#f7c4da', '#f2a7c8', '#fbe0ec'][Math.floor(Math.random() * 3)]}`
      return petal
    }),
  )

// ---------------------------------------------------------------- the scroll
// The wheel and the keys say where to go; the page glides there. Fingers and the scroll bar are
// already smooth, and stay the browser's.
let goal = null
let spot = 0
const bottom = () => root.scrollHeight - innerHeight
function glide(to) {
  if (goal === null) spot = scrollY
  goal = clamp(to, 0, bottom())
}
if (!calm.matches) {
  addEventListener(
    'wheel',
    event => {
      if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      event.preventDefault()
      glide((goal ?? scrollY) + event.deltaY * [1, 34, innerHeight][event.deltaMode])
    },
    { passive: false },
  )
  addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return
    const onButton = event.target.closest?.('a, button, summary')
    const far = {
      ArrowDown: 110,
      ArrowUp: -110,
      PageDown: innerHeight * 0.86,
      PageUp: -innerHeight * 0.86,
      ' ': onButton ? 0 : innerHeight * (event.shiftKey ? -0.86 : 0.86),
    }[event.key]
    if (!far) return
    event.preventDefault()
    glide((goal ?? scrollY) + far)
  })
  for (const link of $$('a[href^="#"]'))
    link.addEventListener('click', event => {
      const target = $(link.hash)
      if (!target || link.classList.contains('skip')) return
      event.preventDefault()
      history.replaceState(null, '', link.hash)
      glide(target.getBoundingClientRect().top + scrollY)
    })
}
function scroll(seconds) {
  if (goal === null) return
  // Somebody else moved the page: they win.
  if (Math.abs(scrollY - spot) > 3) return void (goal = null)
  spot += (goal - spot) * (1 - Math.exp(-seconds * 9))
  if (Math.abs(goal - spot) < 0.5) spot = goal
  scrollTo({ top: spot, behavior: 'instant' })
  if (spot === goal) goal = null
}

// ---------------------------------------------------------------- the loop
let before = performance.now()
function turn(now) {
  const seconds = Math.min(0.05, (now - before) / 1000)
  before = now
  scroll(seconds)
  const y = goal === null ? scrollY : spot
  for (const one of scenes) {
    const p = clamp(one.passing ? (y + innerHeight - one.top) / (innerHeight + one.height) : (y - one.top) / one.length, one.passing ? 0 : -0.5, 1)
    if (p === one.at) continue
    one.at = p
    one.draw(p)
  }
  // The launcher's pieces lean towards the pointer.
  if (voyage.dataset.at === '1') {
    const ease = 1 - Math.exp(-seconds * 7)
    const [dx, dy] = [hand.tx - hand.x, hand.ty - hand.y]
    if (Math.abs(dx) + Math.abs(dy) > 0.0005) {
      hand.x += dx * ease
      hand.y += dy * ease
      for (const { element, depth } of parts)
        element.style.translate = `${(-hand.x * (depth + 2) * 1.6).toFixed(2)}px ${(-hand.y * (depth + 2) * 1.6).toFixed(2)}px`
    }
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
  requestAnimationFrame(() => {
    lay()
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

// ---------------------------------------------------------------- begin
function lay() {
  fit()
  measure()
  reach = Math.max(0, also.scrollWidth - innerWidth * 0.75) / innerWidth
  for (const one of scenes) one.at = -1
}
speak(chosen ?? (navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en'))
lay()
hudShow('hud')
new ResizeObserver(lay).observe($('main'))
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
