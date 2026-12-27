// Evidence can be picked up from the board, held in the light and turned over. The story never needs it: scrolling tells everything.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const FLY = 520
  const EASE = 'cubic-bezier(.2, .8, .2, 1)'
  const PAGE = { turn: 0, x: .5, y: .5, w: 1, h: 1 }

  // Where the paper lies inside its picture: the angle that straightens it, its middle and its size (parts of the picture).
  const PIECES = {
    '#post-paper': { turn: 15, x: .505, y: .503, w: .524, h: .634, letter: 0 },
    '#post-coin-1': { turn: 0, x: .572, y: .432, w: .477, h: .482 },
    '#post-coin-2': { turn: 0, x: .565, y: .45, w: .722, h: .717 },
    '#ev2-main-img': { turn: .5, x: .435, y: .439, w: .797, h: .763, letter: 1 },
    '#ev3-img-1': { turn: -.5, x: .45, y: .583, w: .75, h: .766, letter: 2 },
    '#ev3-img-2': { turn: 3.5, x: .527, y: .564, w: .819, h: .706, back: 'hall' },
    '#ev3-img-3': { turn: 15, x: .496, y: .529, w: .766, h: .62 },
    '#ev4-main-img': { turn: 15, x: .485, y: .499, w: .662, h: .811, back: 'lodge' },
    '#e6-img-1': { turn: 0, x: .5, y: .507, w: .908, h: .892, row: 'memes' },
    '#e6-img-2': { turn: 0, x: .5, y: .5, w: .884, h: .886, row: 'memes', back: 'x' },
    '#e6-img-3': { turn: 0, x: .5, y: .5, w: .917, h: .893, row: 'memes' },
    '#e6-img-4': { turn: 0, x: .506, y: .509, w: .914, h: .884, row: 'memes' },
    '#e6-img-5': { turn: 0, x: .495, y: .488, w: .917, h: .895, row: 'memes' },
    '#e6-img-6': { turn: 0, x: .497, y: .496, w: .873, h: .873, row: 'memes' },
    '#e6-img-7': { turn: -9.5, x: .509, y: .529, w: .849, h: .81, row: 'memes' },
    '#e6-img-9': { turn: -9, x: .498, y: .495, w: .903, h: .818, row: 'memes', letter: 3 },
    '#ev7-img': { turn: 0, x: .496, y: .498, w: .97, h: .947, back: 'gallery', board: true },
    '#ev8-img-1': { turn: 0, x: .494, y: .528, w: .912, h: .855, row: 'enemies', letter: 4 },
    '#ev8-img-2': { turn: 0, x: .505, y: .536, w: .872, h: .834, row: 'enemies' },
    '#ev8-img-3': { turn: 0, x: .499, y: .541, w: .896, h: .842, row: 'enemies', letter: 5 },
    '#ev9-img-2': { turn: -7.5, x: .494, y: .498, w: .828, h: .706, letter: 6 },
    '#ev9-img-3': { turn: 23, x: .491, y: .495, w: .707, h: .7, letter: 7 },
    '#ev9-img-4': { turn: 7, x: .5, y: .494, w: .942, h: .776, back: 'meowvre' },
    '#stonks-img': { turn: 0, x: .494, y: .49, w: .866, h: .847, back: 'coin' },
  }

  const dialog = document.querySelector('.held')
  const part = name => dialog.querySelector(`.held-${name}`)
  const [fly, tilt, card, front, picture, paper, back, turnButton, wholeButton, before, after, close] =
    ['fly', 'tilt', 'card', 'front', 'picture', 'paper', 'back', 'turn', 'whole', 'before', 'after', 'close'].map(part)
  const shades = [...dialog.querySelectorAll('.held-shade')]
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

  const pieces = Object.entries(PIECES).map(([selector, lies]) => ({ el: document.querySelector(selector), ...lies }))
  const pages = [...document.querySelectorAll('.comics-page-inner')]
  pages.forEach((el, i) => pieces.push({ el, ...PAGE, row: 'comic', sharp: `comic-${i + 1}.webp`, sharpWidth: 1280, panels: window.comicPanels[i] }))
  // Lettered backs show only when the page brings the paper for them.
  if (part('letter')) for (const piece of pieces) if (piece.letter !== undefined) piece.back = 'letter'
  for (const { el } of pieces) {
    el.classList.add('pickable')
    el.tabIndex = 0
    el.setAttribute('role', 'button')
    el.draggable = false
  }

  // The middle of a tilted element in the window, and its angle.
  const place = el => {
    const box = el.getBoundingClientRect()
    let angle = 0
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const { rotate, transform } = getComputedStyle(node)
      const matrix = new DOMMatrix(transform)
      angle += (parseFloat(rotate) || 0) * Math.PI / 180 + Math.atan2(matrix.b, matrix.a)
    }
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, angle }
  }

  // Torn corners and the cork beside a tilted paper are not the paper: only its drawn part can be taken.
  const MASK = 64
  const masks = new WeakMap()
  const drawnAt = (piece, x, y) => {
    const { el } = piece
    if (!el.complete || !el.naturalWidth) return false
    if (!masks.has(el)) {
      const canvas = Object.assign(document.createElement('canvas'), { width: MASK, height: MASK })
      const context = canvas.getContext('2d', { willReadFrequently: true })
      context.drawImage(el, 0, 0, MASK, MASK)
      masks.set(el, context.getImageData(0, 0, MASK, MASK).data)
    }
    const at = place(el)
    const dx = x - at.x
    const dy = y - at.y
    const u = (dx * Math.cos(at.angle) + dy * Math.sin(at.angle)) / el.offsetWidth + .5
    const v = (dy * Math.cos(at.angle) - dx * Math.sin(at.angle)) / el.offsetHeight + .5
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false
    return masks.get(el)[(Math.floor(v * MASK) * MASK + Math.floor(u * MASK)) * 4 + 3] > 120
  }
  const pieceAt = (x, y) => {
    for (const node of document.elementsFromPoint(x, y)) {
      if (node.closest('a, button, .swiper-bttn, .snp-pagination')) return null
      const piece = pieces.find(({ el }) => el === node)
      if (piece && drawnAt(piece, x, y)) return piece
    }
    return null
  }

  let held = null
  let near = null
  let busy = false
  let byKey = false // was the piece picked up with the keyboard?
  let panel = null // the comic panel in the light, null for the whole page
  let read = 0 // the last one that was
  let next = null // what to do when the piece has landed, for those who are faster than it is

  // How big the picture gets in the hand: as big as the window allows, never blown up into a blur.
  const fit = piece => {
    const { naturalWidth, naturalHeight } = piece.el
    const phone = innerWidth < 480
    const sharp = piece.sharpWidth ?? Number(piece.el.srcset.match(/(\d+)w\s*$/)?.[1] ?? naturalWidth) * 1.6
    const width = Math.min(innerWidth * (phone ? .92 : .84) / piece.w, innerHeight * (phone ? .74 : .82) / piece.h * naturalWidth / naturalHeight, sharp)
    return { width, height: width * naturalHeight / naturalWidth }
  }
  const onBoard = (piece, size) => {
    const { el, x, y, turn } = piece
    const at = place(el)
    const dx = (x - .5) * el.offsetWidth
    const dy = (y - .5) * el.offsetHeight
    const left = at.x + dx * Math.cos(at.angle) - dy * Math.sin(at.angle) - innerWidth / 2
    const top = at.y + dx * Math.sin(at.angle) + dy * Math.cos(at.angle) - innerHeight / 2
    return `translate(${left}px, ${top}px) rotate(${at.angle * 180 / Math.PI - turn}deg) scale(${el.offsetWidth / size.width})`
  }
  const inHand = `translate(0px, 0px) rotate(0deg) scale(1)`

  const lay = piece => {
    const size = fit(piece)
    const source = piece.sharp ?? piece.el.src
    if (picture.getAttribute('src') !== source) picture.src = source
    front.style.backgroundImage = piece.sharp ? `url("${piece.el.currentSrc || piece.el.src}")` : ''
    for (const el of [front, paper]) {
      Object.assign(el.style, {
        width: `${size.width}px`, height: `${size.height}px`,
        left: `${-piece.x * size.width}px`, top: `${-piece.y * size.height}px`,
        transformOrigin: `${piece.x * 100}% ${piece.y * 100}%`,
      })
    }
    front.style.transform = `rotate(${piece.turn}deg)`
    front.classList.remove('reading')
    panel = null
    read = 0
    for (const shade of shades) shade.classList.remove('on')
    paper.style.transform = `rotateY(180deg) scaleX(-1) rotate(${piece.turn}deg)` // the same outline, seen from behind
    paper.style.maskImage = Array(3).fill(`url("${piece.el.src}")`).join() // three times over: the soft shadow falls away, the paper stays
    paper.classList.toggle('board', Boolean(piece.board))
    Object.assign(back.style, { width: `${size.width * piece.w * .8}px`, height: `${size.height * piece.h * .84}px` })
    for (const note of back.children) note.hidden = note.dataset.back !== piece.back
    picture.alt = piece.el.alt
    dialog.setAttribute('aria-label', piece.el.alt)
    hands()
    face(false)
    return size
  }
  const rowOf = piece => piece.row ? pieces.filter(other => other.row === piece.row) : [piece]
  const hands = () => {
    const row = rowOf(held)
    const { panels } = held
    turnButton.hidden = !held.back || panel !== null
    wholeButton.hidden = panel === null
    before.hidden = after.hidden = row.length < 2 && !panels
    before.disabled = row[0] === held && !(panels && (panel ?? read + 1) > 0)
    after.disabled = row.at(-1) === held && !(panels && (panel !== null || read < panels.length - 1))
  }

  // A comic is read panel by panel: the lamp goes from one to the next, the rest of the page waits in the dark.
  const look = index => {
    const { panels } = held
    panel = index
    if (index === null) {
      front.style.transform = ''
      for (const shade of shades) shade.classList.remove('on')
    } else {
      read = index
      const corners = panels[index]
      const xs = corners.filter((_, i) => i % 2 === 0)
      const ys = corners.filter((_, i) => i % 2)
      const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(value => value / 100)
      const { offsetWidth, offsetHeight } = front
      const scale = Math.min(innerWidth * .94 / ((right - left) * offsetWidth), (innerHeight - 170) / ((bottom - top) * offsetHeight), 3000 / offsetWidth)
      front.style.transform = `translate(${(.5 - (left + right) / 2) * offsetWidth * scale}px, ${(.5 - (top + bottom) / 2) * offsetHeight * scale - 12}px) scale(${scale})`
      const [lit, dark] = shades[0].classList.contains('on') ? shades : [shades[1], shades[0]]
      const hole = xs.map((x, i) => `${x}% ${ys[i]}%`)
      dark.style.clipPath = `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${hole.join()}, ${hole[0]}, 0% 0%)`
      dark.classList.add('on')
      lit.classList.remove('on')
      tilt.style.transform = ''
    }
    front.classList.toggle('reading', !calm)
    hands()
  }
  const panelAt = ({ panels }, u, v) => panels.findIndex(corners => {
    let inside = false
    for (let i = 0, j = corners.length - 2; i < corners.length; j = i, i += 2) {
      const [x, y, xj, yj] = [corners[i], corners[i + 1], corners[j], corners[j + 1]]
      if (y > v * 100 !== yj > v * 100 && u * 100 < (xj - x) * (v * 100 - y) / (yj - y) + x) inside = !inside
    }
    return inside
  })
  const within = (el, { clientX, clientY }) => {
    const box = el.getBoundingClientRect()
    return [(clientX - box.left) / box.width, (clientY - box.top) / box.height]
  }
  const face = turned => {
    card.classList.toggle('turned', turned)
    back.inert = !turned
    front.setAttribute('aria-hidden', turned)
    turnButton.setAttribute('aria-pressed', turned)
    dialog.dispatchEvent(new CustomEvent('turned', { detail: { piece: held, turned } }))
  }
  const move = (from, to, duration) => fly.animate([{ transform: from }, { transform: to }], { duration, easing: EASE, fill: 'both' }).finished

  // Returns true when something was waiting for the piece to land.
  const landed = () => {
    busy = false
    const waiting = next
    next = null
    waiting?.()
    return Boolean(waiting)
  }

  const loaded = async ({ el }) => {
    if (el.complete && el.naturalWidth) return
    el.loading = 'eager'
    await el.decode().catch(() => {}) // a missing picture still changes the page
  }
  const take = async (piece, then) => {
    if (busy || held) return
    busy = true
    held = piece
    touch(null)
    if (then) await loaded(piece) // it may hang far down the board, not drawn yet
    const size = lay(piece)
    const from = onBoard(piece, size)
    dialog.showModal()
    dialog.focus({ preventScroll: true })
    piece.el.classList.add('taken')
    dialog.classList.add('open')
    if (!calm) await move(from, inHand, FLY)
    if (landed()) return
    if (then) then()
    else if (piece.panels) {
      look(0)
      ahead()
    }
    else if (piece.back) nudge(180)
  }
  const putBack = async () => {
    if (!held) return
    if (busy) {
      next = putBack
      return
    }
    busy = true
    const piece = held
    const { bottom, top, left, right } = piece.el.getBoundingClientRect()
    const seen = bottom > 0 && top < innerHeight && left < innerWidth && right > 0
    if (panel !== null) look(null)
    face(false)
    tilt.style.transform = ''
    dialog.classList.remove('open')
    if (!calm) await (seen ? move(inHand, onBoard(piece, fit(piece)), FLY * .8) : fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'both' }).finished)
    piece.el.classList.remove('taken')
    dialog.close()
    for (const animation of fly.getAnimations()) animation.cancel()
    held = null
    busy = false
    next = null
    piece.el.classList.toggle('quiet', !byKey) // a frame around it only helps whoever walks the board by keyboard
    piece.el.focus({ preventScroll: true })
  }
  const step = async way => {
    if (!held?.row) return
    if (busy) {
      next = () => step(way)
      return
    }
    const { panels } = held
    const wanted = panel !== null || way > 0 ? read + way : read
    if (panels) face(false)
    if (panels?.[wanted]) return look(wanted)
    const row = rowOf(held)
    const neighbour = row[row.indexOf(held) + way]
    if (!neighbour) {
      if (panels && way > 0 && panel !== null) {
        look(null) // the last page as a whole, and something on its back
        nudge(650)
      }
      return
    }
    busy = true
    const aside = side => `translate(${side * 60}px, 0px) rotate(${side * 2}deg) scale(1)`
    if (!calm) await fly.animate([{ transform: inHand, opacity: 1 }, { transform: aside(-way), opacity: 0 }], { duration: 140, easing: 'ease-in', fill: 'both' }).finished
    held.el.classList.remove('taken')
    held = neighbour
    held.el.classList.add('taken')
    await loaded(held)
    lay(held)
    if (held.panels) {
      picture.decode().catch(() => {}).then(ahead)
      look(way > 0 ? 0 : held.panels.length - 1)
      front.classList.remove('reading') // a new page opens right on its panel
    }
    if (!calm) await fly.animate([{ transform: aside(way), opacity: 0 }, { transform: inHand, opacity: 1 }], { duration: 260, easing: EASE, fill: 'both' }).finished
    landed()
  }
  const turnOver = () => { if (held?.back && panel === null && !busy) face(!card.classList.contains('turned')) }
  // Something is on the back: the piece shows a bit of it.
  const nudge = delay => { if (!calm) card.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-24deg)', offset: .4 }, { transform: 'rotateY(0deg)' }], { duration: 900, delay, easing: 'ease-in-out' }) }
  // The next comic page is fetched while this one is read.
  const ahead = () => {
    const page = held?.panels && rowOf(held)[rowOf(held).indexOf(held) + 1]
    if (page) new Image().src = page.sharp
  }

  // The board under the mouse.
  const touch = piece => {
    if (piece === near) return
    near?.el.classList.remove('near')
    near = piece
    near?.el.classList.add('near')
    document.documentElement.classList.toggle('can-take', Boolean(near))
  }
  let waiting = 0
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return
    if (held) {
      if (!calm && panel === null) tilt.style.transform = `rotateX(${clamp((.5 - event.clientY / innerHeight) * 9, -5, 5)}deg) rotateY(${clamp((event.clientX / innerWidth - .5) * 12, -7, 7)}deg)`
      return
    }
    waiting ||= requestAnimationFrame(() => { waiting = 0; if (!held) touch(pieceAt(event.clientX, event.clientY)) })
  }, { passive: true })
  document.addEventListener('click', event => {
    if (held || event.defaultPrevented || event.button) return
    const piece = pieceAt(event.clientX, event.clientY)
    byKey = false
    if (piece?.panels) {
      const tapped = panelAt(piece, ...within(piece.el, event))
      take(piece, () => { look(Math.max(0, tapped)); ahead() })
    } else if (piece) take(piece)
  })
  for (const piece of pieces) {
    piece.el.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      byKey = true
      take(piece)
    })
    piece.el.addEventListener('blur', () => piece.el.classList.remove('quiet'))
  }

  // The evidence in the hand.
  turnButton.addEventListener('click', turnOver)
  wholeButton.addEventListener('click', () => { if (!busy) look(null) })
  before.addEventListener('click', () => step(-1))
  after.addEventListener('click', () => step(1))
  close.addEventListener('click', putBack)
  dialog.addEventListener('cancel', event => { event.preventDefault(); putBack() })
  dialog.addEventListener('click', event => {
    if (event.target.closest('a, button')) return
    const onCard = event.target.closest('.held-card')
    if (onCard && held?.panels && !card.classList.contains('turned')) {
      const tapped = panelAt(held, ...within(front, event))
      if (tapped < 0 || busy) return
      if (tapped === panel) step(1)
      else look(tapped)
    } else if (onCard && held?.back) turnOver()
    else putBack()
  })
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
    if (event.target === dialog && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      if (panel === null) turnOver()
      else step(1)
    }
  })
  // Whoever scrolls on wants the story, so the evidence goes back to its place.
  dialog.addEventListener('wheel', event => { if (!event.ctrlKey && Math.abs(event.deltaY) > 4) putBack() }, { passive: true })
  let finger = null
  dialog.addEventListener('touchstart', ({ touches }) => { finger = touches.length === 1 && visualViewport.scale < 1.05 ? touches[0] : null }, { passive: true })
  dialog.addEventListener('touchend', ({ changedTouches: [end] }) => {
    if (!finger) return
    const dx = end.clientX - finger.clientX
    const dy = end.clientY - finger.clientY
    finger = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1)
    else if (Math.abs(dy) > 70) putBack()
  }, { passive: true })
  addEventListener('resize', () => {
    if (!held) return
    const turned = card.classList.contains('turned')
    const [lit, last] = [panel, read]
    lay(held)
    if (lit !== null) look(lit)
    read = last
    hands()
    if (turned) face(true)
  })

  // The first piece comes loose for a moment when it is reached: a hint that things here can be taken.
  const hint = pieces[0].el
  const loose = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return
    loose.disconnect()
    if (!calm) hint.animate({ rotate: ['0deg', '2.2deg', '-1.3deg', '.6deg', '0deg'], transformOrigin: ['60% 15%', '60% 15%'] }, { duration: 1300, delay: 900, easing: 'ease-in-out' })
  }, { threshold: .5 })
  loose.observe(hint)

  // Takes a piece from anywhere on the board and shows its back.
  const show = async selector => {
    const piece = pieces.find(({ el }) => el.matches(selector))
    if (held === piece) return
    if (held) await putBack()
    take(piece, turnOver)
  }

  window.evidence = { pieceAt, show }
})()
