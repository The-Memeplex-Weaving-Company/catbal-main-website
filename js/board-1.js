(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const phone = matchMedia('(max-width: 479px)').matches
  const all = selector => [...document.querySelectorAll(selector)]

  // Pieces: each one shows up when it is reached, never in a queue.
  const PIECES = '#post-paper, #post-coin-1, #post-coin-2, #ev2-main-img, #ev2-note, #ev2-text-1, #ev2-text-2, #ev2-question, #ev3-red-text, #ev3-img-1, #ev3-img-2, #ev3-img-3, #ev4-main-img, #ev4-note, #ev5-red-text, #ev5-main-img, #ev5-note, #ev5-text, #ev6-text, #e6-img-0, #e6-img-1, #e6-img-2, #e6-img-3, #e6-img-4, #e6-img-5, #e6-img-6, #e6-img-7, #e6-img-9, #ev7-red-text, #ev7-text, #ev7-img, #ev9-text, #ev9-img-1, #ev9-img-2, #ev9-img-3, #ev9-img-4, #stonks-img, #stonks-note, #stonks-red-text, #stonks-coin, #hyperliqiud-tv, #hyperliqiud-text-mob, #hyperliquid-logo, #hyperliquid-heading, #hyper-bttn'
  const LABELS = '#post-evidence, #ev2-evidence, #ev3-img-1-ev, #ev3-img-2-ev, #ev3-img-3-ev, #ev4-evidence, #ev7-sticker, #stonks-img-1'
  const PHONE_PIECES = '#ev8-sticker, #ev8-img-1, #ev8-img-2, #ev8-img-3, .ev8-text-1, .ev8-text-2, .ev8-text-3, .ev8-arrow-1, .ev8-arrow-2, .ev8-arrow-3'
  const STROKES = '.post-arrow, .ev2-arrow-1, .ev2-arrow-2, .ev2-arrow-3, .ev2-arrow-4, .ev2-cross, .ev4-arrow-1, .ev4-arrow-mob, .ev5-arrow, .ev7-arrow'
  // The cats climb out from behind something, so they follow that thing instead of their own place.
  const RISERS = [['#ev5-cat', '#ev5-main-img', '9rem']]

  // Pins: what they hold, and where on it (from the left, from the top, 0 to 1).
  const PINS = [['.poster', .07, .035], ['.poster', .95, .035], ['#ev2-main-img', .5, .099], ['#ev3-img-1', .5, .243], ['#ev3-img-3', .5, .254], ['#ev4-main-img', .45, .122], ['#e6-img-2', .5, .112], ['#e6-img-4', .5, .118], ['#e6-img-5', .5, .087], ['#ev9-img-2', .4, .182], ['#ev9-img-4', .52, .12], ['#stonks-img', .35, .12]]

  const strokeLength = path => Math.ceil(path.getTotalLength()) + 2
  const followers = new Map()
  // The tall top margin also catches pieces that a fast scroll has already passed.
  const reached = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      target.classList.add('on')
      followers.get(target)?.classList.add('on')
      reached.unobserve(target)
    }
  }, { rootMargin: '99999px 0px -10% 0px' })

  for (const [cat, cover, rise] of RISERS) {
    const el = document.querySelector(cat)
    el.classList.add('piece', 'rise')
    el.style.setProperty('--rise', rise)
    followers.set(document.querySelector(cover), el)
  }
  const pins = PINS.map(([held, x, y]) => {
    const el = document.querySelector(held)
    const pin = Object.assign(new Image(), { src: 'pin.svg', alt: '', className: 'pin' })
    el.after(pin)
    if (el.id) {
      pin.classList.add('piece', 'after', 'pinned')
      followers.set(el, pin)
    }
    return { el, pin, x, y }
  })
  for (const el of all(phone ? `${PIECES}, ${PHONE_PIECES}` : PIECES)) el.classList.add('piece')
  for (const el of all(LABELS)) el.classList.add('piece', 'after')
  for (const svg of all(STROKES)) {
    svg.classList.add('stroke')
    for (const path of svg.querySelectorAll('path')) path.style.setProperty('--len', strokeLength(path))
  }
  for (const el of all('.piece:not(.rise, .pinned), .stroke')) reached.observe(el)

  // Yarn: its loose end stays just ahead of the reader.
  const drawYarn = () => {
    for (const svg of all('svg[class*="yarn"]')) {
      if (!svg.getClientRects().length) continue
      const rail = !phone && svg.closest('#section-evidence8')
      const place = rail
        ? { trigger: rail, start: 'top 80%', end: 'top 10%' }
        : { trigger: svg, start: 'clamp(top 78%)', end: 'clamp(bottom 62%)' }
      for (const path of svg.querySelectorAll('path')) {
        const length = strokeLength(path)
        gsap.set(path, { strokeDasharray: length })
        gsap.fromTo(path, { strokeDashoffset: length }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { ...place, scrub: calm ? true : .4 } })
      }
    }
  }
  const sizes = gsap.matchMedia()
  sizes.add('(max-width: 479px)', drawYarn)
  sizes.add('(min-width: 480px)', drawYarn)

  // Lantern: the light is a hole in the darkness. What it falls on never moves, so nothing can tremble.
  const HIDE_AFTER = 1100
  const RETURN_AFTER = 2600
  // Whoever holds the light can point it at what they read; where it wanders by itself, or stands still, the night is milder.
  const held = !calm && matchMedia('(hover: hover)').matches
  const NIGHT = held ? .57 : .3
  const ROOM = [[0, 0], [.48, .05], [.76, .52], [.98, .97]].map(([stop, alpha]) => [stop, 1 - (1 - NIGHT) * (1 - alpha)])
  const HOLE = [[0, 1], [.36, .95], [.68, .5], [1, 0]]
  const BOARD = [[.25, 0], [.72, .72], [1, 1]] // the board sinks into black sooner than what hangs on it
  const BEAM = [[0, 1], [.25, 1], [.6, .6], [1, 0]]
  const BOARD_SHADE = held ? .83 : .74
  const POSTER_SHADE = held ? .66 : .6
  const KINDLE = 900
  const figures = all('.lurker:not(.glow), .claw').map(el => ({ els: el.matches('.lurker') ? [el, el.nextElementSibling] : [el], lit: false, gone: false, since: 0 }))
  const dark = document.querySelector('.dark')
  const paint = dark.getContext('2d')
  const board = document.querySelector('.board-shade')
  const boardPaint = board.getContext('2d')
  const poster = { el: document.querySelector('.poster'), ride: document.querySelector('.ride'), shade: document.querySelector('.poster-shade') }
  // The light's own way over the board: it begins on the title and moves on to the cat.
  const wander = seconds => ({ x: innerWidth * (.5 - .27 * Math.cos(seconds * .5 + scrollY / 420)), y: innerHeight * (.45 - (innerHeight > innerWidth ? .25 : .1) * Math.cos(seconds * .37 + scrollY / 610)) })
  const light = wander(0)
  const goal = { ...light }
  let radius = 0
  let kindled = 0 // how far the light has come up, 0 to 1
  let burning = false
  let mouse = false
  let frameId = 0
  let before = 0
  let lastScroll = -1

  // Where the middle of a tilted element stands on the page, and its angle.
  const place = el => {
    const box = el.getBoundingClientRect()
    let angle = 0
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const { rotate, transform } = getComputedStyle(node)
      const matrix = new DOMMatrix(transform)
      angle += (parseFloat(rotate) || 0) * Math.PI / 180 + Math.atan2(matrix.b, matrix.a)
    }
    return { x: box.left + scrollX + box.width / 2, y: box.top + scrollY + box.height / 2, angle }
  }

  const rail = { top: 0, bottom: 0 }

  const gradient = (context, [x, y, reach], stops, strength = 1, color = '0, 0, 0') => {
    const fill = context.createRadialGradient(x, y, 0, x, y, reach)
    for (const [stop, alpha] of stops) fill.addColorStop(stop, `rgba(${color}, ${alpha * strength})`)
    return fill
  }

  const drawBoard = () => {
    const { width, height } = board
    const unit = width / board.offsetWidth
    boardPaint.globalCompositeOperation = 'source-over'
    boardPaint.clearRect(0, 0, width, height)
    boardPaint.fillStyle = `rgba(0, 0, 0, ${BOARD_SHADE})`
    boardPaint.fillRect(0, 0, width, height)
    boardPaint.save()
    boardPaint.translate(width / 2, height * .48)
    boardPaint.scale(width * .62, height * .62)
    boardPaint.fillStyle = gradient(boardPaint, [0, 0, 1], BOARD)
    boardPaint.fillRect(-2, -2, 4, 4)
    boardPaint.restore()
    boardPaint.globalCompositeOperation = 'destination-out'
    boardPaint.fillStyle = gradient(boardPaint, [light.x * unit, light.y * unit, radius * unit], BEAM, kindled)
    boardPaint.fillRect(0, 0, width, height)
  }

  // The poster's shade is drawn once and then only moved.
  const drawPoster = () => {
    const { shade, size } = poster
    const context = shade.getContext('2d')
    context.globalCompositeOperation = 'source-over'
    context.clearRect(0, 0, shade.width, shade.width)
    context.fillStyle = `rgba(0, 0, 0, ${POSTER_SHADE})`
    context.fillRect(0, 0, shade.width, shade.width)
    context.globalCompositeOperation = 'destination-out'
    context.fillStyle = gradient(context, [shade.width / 2, shade.width / 2, radius * shade.width / size], BEAM, kindled)
    context.fillRect(0, 0, shade.width, shade.width)
    poster.el.classList.add('drawn')
  }

  // The poster scrolls, the light does not: the browser itself keeps the two apart, a script would come a frame late.
  const rideAlong = () => {
    const end = document.documentElement.scrollHeight - innerHeight
    poster.riding?.cancel()
    poster.riding = window.ScrollTimeline && poster.ride.animate(
      { transform: ['translate(0px, 0px)', `translate(${end * Math.sin(poster.angle)}px, ${end * Math.cos(poster.angle)}px)`] },
      { timeline: new ScrollTimeline({ source: document.documentElement }), fill: 'both' },
    )
  }

  const movePoster = () => {
    if (poster.y + poster.height < scrollY) return
    const cos = Math.cos(poster.angle)
    const sin = Math.sin(poster.angle)
    const dx = light.x - poster.x
    const dy = light.y - poster.y + (poster.riding ? 0 : scrollY)
    const x = dx * cos + dy * sin + (poster.width - poster.size) / 2
    const y = dy * cos - dx * sin + (poster.height - poster.size) / 2
    poster.shade.style.transform = `translate3d(${x}px, ${y}px, 0)`
  }

  // The room: night everywhere, a little less of it in the middle, and a hole where the light is.
  const drawDark = () => {
    const { width, height } = dark
    const unit = width / dark.offsetWidth
    const end = document.documentElement.scrollHeight - innerHeight
    // The lamp hangs over what matters: the title first, the captions under the enemies.
    const near = distance => Math.max(0, 1 - Math.max(0, distance) / (innerHeight * .6))
    const lampY = .46 - .08 * near(scrollY) + (phone ? 0 : .13 * near(Math.max(rail.top - scrollY, scrollY + innerHeight - rail.bottom)))
    paint.globalCompositeOperation = 'source-over'
    paint.clearRect(0, 0, width, height)
    paint.save()
    paint.globalAlpha = 1 - near(end - scrollY) // the last screen is black already, and the darkness would only cover the words
    paint.translate(width / 2, height * lampY)
    paint.scale(width * (phone ? .86 : .72), height * .68)
    paint.fillStyle = gradient(paint, [0, 0, 1], ROOM, 1, '5, 3, 3')
    paint.fillRect(-2, -2, 4, 4)
    paint.restore()
    paint.globalCompositeOperation = 'destination-out'
    paint.fillStyle = gradient(paint, [light.x * unit, light.y * unit, radius * 1.25 * unit], HOLE, kindled)
    paint.fillRect(0, 0, width, height)
  }

  const draw = () => {
    drawDark()
    drawBoard()
    movePoster()
  }

  const measure = () => {
    radius = parseFloat(getComputedStyle(document.documentElement).fontSize) * (innerWidth < 480 ? 13.5 : 22)
    for (const canvas of [dark, board]) {
      canvas.width = 200
      canvas.height = Math.round(200 * canvas.offsetHeight / canvas.offsetWidth)
    }
    board.style.background = 'none'
    const { offsetWidth: width, offsetHeight: height } = poster.el
    Object.assign(poster, place(poster.el), { width, height, size: 2 * Math.ceil(Math.hypot(innerWidth, innerHeight) + Math.hypot(width, height)) })
    poster.shade.width = poster.shade.height = 1024
    poster.shade.style.width = poster.shade.style.height = `${poster.size}px`
    drawPoster()
    rideAlong()
    for (const figure of figures) {
      const [el] = figure.els
      const home = el.offsetParent?.getBoundingClientRect()
      if (!home) continue
      figure.x = home.left + scrollX + el.offsetLeft + el.offsetWidth / 2
      figure.y = home.top + scrollY + el.offsetTop + el.offsetHeight / 2
    }
    const enemies = document.querySelector('.ev8-rail').getBoundingClientRect()
    Object.assign(rail, { top: enemies.top + scrollY, bottom: enemies.bottom + scrollY })
    for (const { el, pin, x, y } of pins) {
      const matrix = new DOMMatrix(getComputedStyle(el).transform)
      const dx = (x - .5) * el.offsetWidth
      const dy = (y - .5) * el.offsetHeight
      // the needle's tip is at 32% / 90% of the drawing
      pin.style.left = `${el.offsetLeft + el.offsetWidth / 2 + matrix.a * dx + matrix.c * dy - pin.offsetWidth * .32}px`
      pin.style.top = `${el.offsetTop + el.offsetHeight / 2 + matrix.b * dx + matrix.d * dy - pin.offsetHeight * .9}px`
    }
    draw() // a canvas that was resized is empty, and this may be the last word before the screen
    lastScroll = -1
    wake()
  }

  // Returns true while a figure is still about to hide or to come back.
  const watch = (figure, x, y, now) => {
    const lit = Math.hypot(x - figure.x, y - figure.y) < radius * (figure.lit ? .75 : .55) // two borders, so that nobody flickers on the edge
    if (lit !== figure.lit) {
      Object.assign(figure, { lit, since: now })
      figure.els[0].classList.toggle('lit', lit)
    }
    if (figure.gone === lit) return false
    if (now - figure.since < (lit ? HIDE_AFTER : RETURN_AFTER)) return true
    figure.gone = lit
    for (const el of figure.els) el.classList.toggle('gone', lit)
    return false
  }

  const frame = now => {
    const seconds = calm ? 0 : now / 1000
    const wandering = !mouse && !calm
    if (!mouse) Object.assign(goal, wander(seconds))
    const elapsed = Math.min(now - before, 67)
    const step = calm ? 1 : 1 - .86 ** (elapsed / 16.7)
    before = now
    light.x += (goal.x - light.x) * step
    light.y += (goal.y - light.y) * step
    let busy = wandering || scrollY !== lastScroll || Math.hypot(goal.x - light.x, goal.y - light.y) > .3
    lastScroll = scrollY
    if (burning && kindled < 1) {
      kindled = calm ? 1 : Math.min(1, kindled + elapsed / KINDLE)
      drawPoster()
      busy = true
    }
    draw()
    if (!calm) for (const figure of figures) busy = watch(figure, light.x + scrollX, light.y + scrollY, now) || busy
    frameId = busy ? requestAnimationFrame(frame) : 0
  }
  const wake = () => { frameId ||= requestAnimationFrame(frame) }

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return
    mouse = true
    goal.x = event.clientX
    goal.y = event.clientY
    wake()
  }, { passive: true })
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', measure)
  // Pictures load late, and their pins wait for the real size.
  const sized = new ResizeObserver(measure)
  for (const { el } of pins) sized.observe(el)
  ScrollTrigger.addEventListener('refresh', measure)
  addEventListener('load', () => {
    ScrollTrigger.refresh()
    setTimeout(() => { burning = true; wake() }, calm ? 0 : 500)
  })
  window.board = { light, goal }

  // The button tugs the yarn, and the page follows.
  const story = document.querySelector('#section-post')
  const ball = document.querySelector('#hero-ball')
  document.querySelector('#hero-bttn').addEventListener('click', event => {
    event.preventDefault()
    event.stopPropagation() // Webflow scrolls to anchors on its own from the document
    const target = story.getBoundingClientRect().top + scrollY + innerHeight * .04
    const arrive = () => {
      story.tabIndex = -1
      story.style.outline = 'none'
      story.focus({ preventScroll: true })
    }
    if (calm) {
      scrollTo({ top: target, behavior: 'instant' })
      arrive()
      return
    }
    ball.classList.remove('tug')
    void ball.offsetWidth // restarts the animation
    ball.classList.add('tug')
    const interrupts = ['wheel', 'touchstart', 'keydown']
    const stop = () => {
      pull.kill()
      for (const name of interrupts) removeEventListener(name, stop)
    }
    const page = { y: scrollY }
    const pull = gsap.to(page, {
      y: target,
      duration: 1.8,
      ease: 'power2.inOut',
      onUpdate: () => scrollTo({ top: page.y, behavior: 'instant' }),
      onComplete: () => { stop(); arrive() },
    })
    for (const name of interrupts) addEventListener(name, stop, { passive: true })
  })

  // Safari cannot afford the film grain.
  if (!/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
    grained('#grain', { animate: true, patternWidth: 500, patternHeight: 500, grainOpacity: .2, grainDensity: 3, grainWidth: 3, grainHeight: 3 })
  }
})()
