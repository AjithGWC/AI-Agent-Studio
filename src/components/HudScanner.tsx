interface HudScannerProps {
  active?: boolean
  color?: 'indigo' | 'cyan' | 'violet'
}

export function HudScanner({ active = true, color = 'cyan' }: HudScannerProps) {
  if (!active) return null

  return (
    <div className={`hud-scanner-overlay color-${color}`} aria-hidden="true">
      <div className="hud-scanner-laser" />
    </div>
  )
}
