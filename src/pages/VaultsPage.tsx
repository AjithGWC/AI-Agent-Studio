import { useState, type CSSProperties } from 'react'
import type { Vault } from '../types'
import { EmptyState } from '../components/EmptyState'
import { Badge, statusTone } from '../components/Badge'
import { CreateVaultModal } from '../components/CreateVaultModal'
import { AddSecretModal } from '../components/AddSecretModal'
import { VaultsIcon } from '../components/icons'
import { formatRelativeTime } from '../utils/time'
import { useModalOpenSignal } from '../context/ModalVisibilityContext'

interface VaultsPageProps {
  vaults: Vault[]
  onCreate: (input: { name: string }) => void
  onAddSecret: (id: string, input: { name: string; value: string }) => void
}

export function VaultsPage({ vaults, onCreate, onAddSecret }: VaultsPageProps) {
  const [showCreate, setShowCreate] = useState(false)
  const [viewingVault, setViewingVault] = useState<Vault | null>(null)
  const [addingSecretTo, setAddingSecretTo] = useState<Vault | null>(null)
  useModalOpenSignal(viewingVault != null)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Credentials</h1>
          <p className="page-subtitle">Secure storage for sensitive credentials, tokens, and secrets.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          Create credential store
        </button>
      </div>

      {vaults.length === 0 ? (
        <EmptyState message="No credentials yet." actionLabel="Create credential store" onAction={() => setShowCreate(true)} />
      ) : (
        <div className="card-grid">
          {vaults.map((vault) => (
            <div key={vault.id} className="card">
              <div className="card-top">
                <div className="card-title-group">
                  <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--rose)' } as CSSProperties}>
                    <VaultsIcon />
                  </span>
                  <h3>{vault.name}</h3>
                </div>
                <Badge label={vault.status} tone={statusTone(vault.status)} />
              </div>
              <div className="card-meta">
                <span>
                  <span className="meta-label">Secrets</span> {vault.secretCount ?? '—'}
                </span>
              </div>
              <div className="card-footer">
                <span className="mini-list-time">Updated {formatRelativeTime(vault.updated_at)}</span>
                <span>
                  <button type="button" className="link-btn" onClick={() => setAddingSecretTo(vault)}>
                    Add secret
                  </button>
                  <button type="button" className="link-btn" onClick={() => setViewingVault(vault)}>
                    View
                  </button>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateVaultModal
          onClose={() => setShowCreate(false)}
          onCreate={(input) => {
            onCreate(input)
            setShowCreate(false)
          }}
        />
      )}

      {addingSecretTo && (
        <AddSecretModal
          vaultName={addingSecretTo.name}
          onClose={() => setAddingSecretTo(null)}
          onSubmit={(input) => {
            onAddSecret(addingSecretTo.id, input)
            setAddingSecretTo(null)
          }}
        />
      )}

      {viewingVault && (
        <div className="modal-overlay" onClick={() => setViewingVault(null)}>
          <div className="modal modal-small" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>{viewingVault.name}</h2>
              <button type="button" className="modal-close" onClick={() => setViewingVault(null)} aria-label="Close">
                ×
              </button>
            </div>
            <p>
              <span className="meta-label">Status</span> {viewingVault.status}
            </p>
            <p>
              <span className="meta-label">Secrets stored</span> {viewingVault.secretCount ?? '—'}
            </p>
            <p>
              <span className="meta-label">Updated</span> {formatRelativeTime(viewingVault.updated_at)}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
