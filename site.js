// The launcher's window grows into the game as the page moves.
const dive = document.querySelector('.dive')
const pane = dive.querySelector('.dive-window')
const words = dive.querySelector('.dive-words')
const still = matchMedia('(prefers-reduced-motion: reduce)')
const within = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from)))
const soft = t => t * t * (3 - 2 * t)
let waiting = false
function grow() {
  waiting = false
  if (still.matches) return
  const box = dive.getBoundingClientRect()
  const at = within(-box.top, 0, box.height - innerHeight)
  const open = soft(within(at, 0.04, 0.5))
  pane.style.setProperty('--s', (0.72 + 0.28 * open).toFixed(4))
  pane.style.setProperty('--r', (1 - open).toFixed(4))
  pane.style.setProperty('--q', soft(within(at, 0.48, 0.66)).toFixed(4))
  words.style.setProperty('--w', soft(within(at, 0.64, 0.78)).toFixed(4))
}
addEventListener(
  'scroll',
  () => {
    if (waiting) return
    waiting = true
    requestAnimationFrame(grow)
  },
  { passive: true },
)
addEventListener('resize', grow)
grow()

// The HUD while playing, or in its editor.
const views = document.querySelectorAll('[data-show]')
for (const button of views)
  button.addEventListener('click', () => {
    for (const other of views) {
      const on = other === button
      other.setAttribute('aria-pressed', String(on))
      document.getElementById(other.dataset.show).hidden = !on
    }
  })

// English. The page itself is written in Portuguese.
const en = {
  skip: 'Skip to content',
  nav_game: 'In the game',
  nav_faq: 'Questions',
  get: 'Download',
  hero_title: 'Minecraft,<br>your way.',
  hero_text: 'A launcher and a client in one place. Choose the version, add the mods and walk into your world.',
  hero_get: 'Download for Windows',
  hero_note: 'Free. Windows 10 and 11, 24 MB.',
  dive_title: 'You press Play.<br>The design carries on.',
  menus_title: 'The game’s menus, made again',
  menus_text: 'Everything Minecraft already did is still there. Now it reads well and looks like your world.',
  m1: 'Who is playing?',
  m1p: 'Change Microsoft account or name without closing the game.',
  m2: 'Servers',
  m2p: 'See each one’s message, who is on it and the landscape it was given.',
  m3: 'Create a world',
  m3p: 'Name, mode and options on one screen.',
  m4: 'Pause',
  m4p: 'The game stays in sight. Mods and HUD are one click away.',
  hud_title: 'The HUD stays where you put it',
  hud_text: '25 elements, six looks and four ready-made sets. Drag one, it snaps into place, and share yours with a code.',
  hud_play: 'Playing',
  hud_edit: 'Editing',
  launcher_title: 'A launcher you understand at first sight',
  l1: 'An instance for each thing',
  l1p: 'Each with its own mods, worlds and version, from 1.6.1 to 26.3. The right Java downloads by itself.',
  l2: 'Mods and modpacks without leaving',
  l2p: 'Search Modrinth and CurseForge. From Modrinth, install with one click, with everything each mod needs.',
  l3: 'Your accounts, each with its skin',
  l3p: 'Keep several Microsoft accounts, and names for playing alone or on LAN. Change skin and cape in the same place.',
  a1: 'Fabric, Quilt, NeoForge and Forge',
  a2: 'Brings instances from other launchers',
  a3: 'Back into the last world or server',
  a4: 'Shows how much you played this week',
  a5: 'Updates itself',
  a6: 'In Portuguese and English',
  speed_title: 'More than twice the frames per second',
  speed_text: 'Quix brings six performance mods that work well together. One click puts them in your instance.',
  speed_before: 'Minecraft without mods',
  speed_after: 'With the Quix set',
  speed_foot:
    'Measured on 13 December 2026 with 250 mobs on screen: Minecraft 26.2, RTX 2060, 1080p, 20 chunks, no shaders. It changes from PC to PC.',
  own_title: 'What is yours stays with you',
  own1: 'No adverts, and nothing follows what you do.',
  own2: 'You always sign in on Microsoft’s page. Quix never sees your password.',
  own3: 'If something fails, we ask before sending the error and show what goes. Never your name, folders, servers or chat.',
  own4: 'On a server, other Quix players see that you use it too. Turn that off whenever you like.',
  faq_title: 'Questions',
  q1: 'Do I need to own Minecraft?',
  q1p: 'Yes. You sign in with a Microsoft account that has Minecraft Java.',
  q2: 'Windows says it protected my PC. Is that normal?',
  q2p: 'Yes, for now. The installer does not have a paid signature yet, so Windows warns you. Press More info, then Run anyway.',
  q3: 'Which versions have Quix’s menus and HUD?',
  q3p: 'Fabric instances of Minecraft 26.3, 26.2 and 1.21.11. 1.21.1 has a simpler HUD. Other versions open with Minecraft’s usual menus.',
  q4: 'Does it work with the mods I already use?',
  q4p: 'We tested it with 60 mods at once, including Sodium, Iris, Replay Mod and Xaero’s maps. If one fails, the launcher asks whether you can send us the error.',
  q5: 'Is there a Mac or Linux version?',
  q5p: 'Not yet. For now it is Windows 10 and 11 only.',
  end_title: 'Your world<br>is waiting.',
  end_note: 'Version 0.4.0, free.',
  legal: 'QuixClient is not an official Minecraft product. It is not approved by or associated with Mojang or Microsoft.',
  credits:
    'Menu sounds made with <a href="https://elevenlabs.io">ElevenLabs</a>. Geist typeface by Vercel. The mods in the pictures belong to their authors.',
  versions: 'All versions',
}
const enAlt = {
  alt_home: 'The launcher’s home: an instance ready to play, the latest worlds and the week’s play time.',
  alt_title: 'Minecraft’s title screen with Quix: large type, the landscape and the player with their skin.',
  alt_players: 'Four players in a row with their skins, one of them chosen.',
  alt_servers: 'The server list with the chosen server’s landscape behind.',
  alt_create: 'Creating a world: name, game mode and options on one screen.',
  alt_pause: 'The pause menu over the game.',
  alt_hud: 'Playing in a cherry grove: frames per second, compass, effects, coordinates and armour in the corners.',
  alt_editor: 'The HUD editor: every element can be dragged anywhere.',
  alt_library: 'The library with four instances, each with its own landscape.',
  alt_explore: 'The Explore page with mods from Modrinth and filters.',
  alt_accounts: 'The account page with three players and their skins.',
}
const pt = {}
const ptAlt = {}
const toggle = document.getElementById('lang')
for (const el of document.querySelectorAll('[data-t]')) pt[el.dataset.t] = el.innerHTML
for (const el of document.querySelectorAll('[data-alt]')) ptAlt[el.dataset.alt] = el.alt
function speak(language) {
  const english = language === 'en'
  document.documentElement.lang = english ? 'en' : 'pt-PT'
  document.title = english ? 'QuixClient: Minecraft, your way' : 'QuixClient: o Minecraft, à tua maneira'
  for (const el of document.querySelectorAll('[data-t]')) el.innerHTML = (english ? en : pt)[el.dataset.t]
  for (const el of document.querySelectorAll('[data-alt]')) el.alt = (english ? enAlt : ptAlt)[el.dataset.alt]
  toggle.textContent = english ? 'PT' : 'EN'
  toggle.setAttribute('aria-label', english ? 'Ler esta página em português' : 'Read this page in English')
}
let chosen = null
try {
  chosen = localStorage.getItem('quix-language')
} catch {
  // The browser keeps nothing: its own language decides.
}
speak(chosen ?? (navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en'))
toggle.addEventListener('click', () => {
  const next = document.documentElement.lang === 'en' ? 'pt' : 'en'
  try {
    localStorage.setItem('quix-language', next)
  } catch {
    // It still changes for this visit.
  }
  speak(next)
})
