import { BrainIcon } from './icons'

interface LoadingScreenProps {
  label?: string
}

// A full-viewport takeover shown while the workspace's initial data is still
// in flight — reuses the same core-ring visual as the agent canvas (cheap,
// transform/opacity-only animations) so it reads as part of the same brand
// rather than a generic spinner.
export function LoadingScreen({ label = 'Loading workspace…' }: LoadingScreenProps) {
  return (
    <div className="app-loading-screen">
      <div className="builder-core-wrap app-loading-core">
        <div className="builder-core-ring ring-outer" />
        <div className="builder-core-ring ring-middle" />
        <div className="builder-core-ring ring-inner" />
        <span className="builder-core-icon">
          <BrainIcon size={34} />
        </span>
      </div>
      <p className="app-loading-label">{label}</p>
      <div className="app-loading-bar">
        <div className="app-loading-bar-fill" />
      </div>
    </div>
  )
}
