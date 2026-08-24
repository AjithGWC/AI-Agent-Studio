interface QuantumWaveVisualizerProps {
  bars?: number
  size?: 'sm' | 'md' | 'lg'
  accent?: 'indigo' | 'cyan' | 'violet' | 'green'
}

export function QuantumWaveVisualizer({
  bars = 5,
  size = 'md',
  accent = 'cyan',
}: QuantumWaveVisualizerProps) {
  const heightMap = {
    sm: 14,
    md: 20,
    lg: 28,
  }

  const height = heightMap[size]

  return (
    <div
      className={`quantum-wave-visualizer size-${size} accent-${accent}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size === 'sm' ? 2.5 : 3.5,
        height,
      }}
      aria-label="AI Signal Visualizer"
    >
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className="quantum-wave-bar"
          style={{
            animationDelay: `${(i * 0.15).toFixed(2)}s`,
            animationDuration: `${(0.8 + (i % 3) * 0.25).toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  )
}
