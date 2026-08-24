import { useEffect, useRef } from 'react'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  baseRadius: number
  alpha: number
  pulseSpeed: number
  color: string
}

const TARGET_FRAME_MS = 1000 / 30 // ambient background — 30fps reads identically to 60fps but halves the cost

export function NeuralSynapseBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const mouseRef = useRef<{ x: number | null; y: number | null; radius: number }>({
    x: null,
    y: null,
    radius: 170,
  })

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    let running = true
    let lastFrameTime = 0
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const colors = [
      'rgba(99, 102, 241, ', // Indigo
      'rgba(6, 182, 212, ',  // Cyan
      'rgba(139, 92, 246, ', // Violet
      'rgba(56, 189, 248, ', // Sky Blue
    ]

    const count = Math.min(45, Math.floor((width * height) / 24000))
    const particles: Particle[] = []

    for (let i = 0; i < count; i++) {
      const baseRadius = Math.random() * 2 + 1.2
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.75,
        vy: (Math.random() - 0.5) * 0.75,
        radius: baseRadius,
        baseRadius,
        alpha: Math.random() * 0.6 + 0.3,
        pulseSpeed: Math.random() * 0.03 + 0.015,
        color: colors[Math.floor(Math.random() * colors.length)],
      })
    }

    function handleResize() {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }

    function handleMouseMove(e: MouseEvent) {
      mouseRef.current.x = e.clientX
      mouseRef.current.y = e.clientY
    }

    function handleMouseLeave() {
      mouseRef.current.x = null
      mouseRef.current.y = null
    }

    function handleVisibilityChange() {
      running = !document.hidden
      if (running) animationFrameId = requestAnimationFrame(animate)
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    let tick = 0

    function animate(now: number) {
      // Ambient background — capping to ~30fps and skipping entirely while
      // the tab is hidden avoids burning CPU on something nobody is looking at.
      if (!running) return
      animationFrameId = requestAnimationFrame(animate)
      if (now - lastFrameTime < TARGET_FRAME_MS) return
      lastFrameTime = now

      ctx!.clearRect(0, 0, width, height)
      tick++

      // Draw and update moving neural nodes
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy

        // Bounce off screen boundaries
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1

        // Pulsate radius
        const currentRadius = p.baseRadius + Math.sin(tick * p.pulseSpeed) * 0.8

        // Mouse attraction/repulsion interaction
        if (mouseRef.current.x !== null && mouseRef.current.y !== null) {
          const dx = mouseRef.current.x - p.x
          const dy = mouseRef.current.y - p.y
          const dist = Math.hypot(dx, dy)
          if (dist < mouseRef.current.radius) {
            const force = (1 - dist / mouseRef.current.radius) * 0.02
            p.x += dx * force
            p.y += dy * force

            // Draw interactive laser beam to cursor
            ctx!.beginPath()
            ctx!.moveTo(p.x, p.y)
            ctx!.lineTo(mouseRef.current.x, mouseRef.current.y)
            ctx!.strokeStyle = `${p.color}${(1 - dist / mouseRef.current.radius) * 0.55})`
            ctx!.lineWidth = 1.2
            ctx!.stroke()
          }
        }

        // Draw particle node with a cheap layered-fill glow — shadowBlur
        // forces a real blur convolution on every shape and costs far more
        // than a second, larger, low-alpha circle underneath for the same
        // soft-glow look.
        const radius = Math.max(0.5, currentRadius)
        ctx!.beginPath()
        ctx!.arc(p.x, p.y, radius * 2.2, 0, Math.PI * 2)
        ctx!.fillStyle = `${p.color}${p.alpha * 0.18})`
        ctx!.fill()
        ctx!.beginPath()
        ctx!.arc(p.x, p.y, radius, 0, Math.PI * 2)
        ctx!.fillStyle = `${p.color}${p.alpha})`
        ctx!.fill()

        // Connect nearby nodes with dynamic laser lines
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j]
          const dx = p.x - p2.x
          const dy = p.y - p2.y
          const dist = Math.hypot(dx, dy)

          if (dist < 135) {
            const lineAlpha = (1 - dist / 135) * 0.28
            ctx!.beginPath()
            ctx!.moveTo(p.x, p.y)
            ctx!.lineTo(p2.x, p2.y)
            ctx!.strokeStyle = `${p.color}${lineAlpha})`
            ctx!.lineWidth = 0.85
            ctx!.stroke()
          }
        }
      }
    }

    animationFrameId = requestAnimationFrame(animate)

    return () => {
      running = false
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="neural-synapse-canvas"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.85,
      }}
    />
  )
}
