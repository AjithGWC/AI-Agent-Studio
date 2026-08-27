import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Agent, AgentConnector, AttachedSkill, Session, Skill, SkillVersion } from '../types'
import { api } from '../api/client'
import { formatRelativeTime } from '../utils/time'
import { useModalOpenSignal } from '../store/modalVisibilitySlice'
import { Badge, statusTone } from '../components/Badge'
import { EmptyState } from '../components/EmptyState'
import { CopilotChatPanel, renderChatLine } from '../components/CopilotChatPanel'
import type { CopilotSessionApi } from '../components/CopilotChatPanel'
import { SkillEditorOverlay } from '../components/SkillEditorOverlay'
import { SkillDraftCard } from '../components/SkillDraftCard'
import {
  BrainIcon,
  ChevronLeftIcon,
  CollapseIcon,
  ExpandIcon,
  PlayIcon,
  PlugIcon,
  SkillsIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '../components/icons'

const MODEL_OPTIONS = ['claude-opus-5', 'claude-sonnet-5', 'claude-haiku-4-5', 'claude-fable-5']

const DEFAULT_AVAILABLE_CONNECTORS: AgentConnector[] = [
  { name: 'Slack', url: 'https://mcp.slack.com' },
  { name: 'GitHub', url: 'https://mcp.github.com' },
  { name: 'Gmail', url: 'https://mcp.gmail.com' },
  { name: 'Zendesk', url: 'https://mcp.zendesk.com' },
  { name: 'Linear', url: 'https://mcp.linear.app' },
  { name: 'Notion', url: 'https://mcp.notion.so' },
  { name: 'Jira', url: 'https://mcp.atlassian.com/jira' },
  { name: 'PostgreSQL', url: 'postgres://mcp.internal:5432' },
  { name: 'Stripe', url: 'https://mcp.stripe.com' },
  { name: 'Discord', url: 'https://mcp.discord.com' },
  { name: 'Supabase', url: 'https://mcp.supabase.co' },
  { name: 'Webhook', url: 'https://api.webhook.site/v1' },
]

const DRAG_MIME = 'application/x-agent-builder'

// A capability placed on the canvas, augmented with which version (if any)
// is pinned for this agent — null means "always track latest".
type CanvasSkill = Skill & { pinnedVersion: string | null }

interface SkillDraftInput {
  display_title: string
  files?: { path: string; content: string }[]
}

// Splits the copilot's proposed skills into ones already in the library
// (attach by id) vs. genuinely new ones (need review + creation) — shared by
// the auto-attach side effect and the draft-card rendering so both agree on
// what counts as "already exists".
function partitionSkillDrafts(
  draftSkills: SkillDraftInput[],
  library: Skill[],
): { matchedIds: string[]; unmatched: SkillDraftInput[] } {
  const matchedIds: string[] = []
  const unmatched: SkillDraftInput[] = []
  draftSkills.forEach((sk) => {
    const found = library.find((s) => s.display_title.toLowerCase() === sk.display_title.toLowerCase())
    if (found) {
      if (!matchedIds.includes(found.id)) matchedIds.push(found.id)
    } else {
      unmatched.push(sk)
    }
  })
  return { matchedIds, unmatched }
}

interface AgentBuilderPageProps {
  mode: 'create' | 'edit'
  agent: Agent | null
  skills: Skill[]
  toolOptions: string[]
  sessions: Session[]
  embedded?: boolean
  onBack?: () => void
  onCreate: (input: {
    name: string
    description: string
    model: string
    skills: AttachedSkill[]
    connectors: AgentConnector[]
    instructions: string
    enabledTools: string[]
  }) => Promise<void>
  onSave?: (agent: Agent) => Promise<void>
  onDelete?: (id: string) => Promise<void>
  onRun?: (id: string) => Promise<void>
  onCreateSkillBundle?: (input: { display_title: string | null; files: { path: string; content: string }[] }) => Promise<Skill | void>
  onSkillVersionSaved?: (skillId: string, version: string) => void
  // Called right after the test-run creates a real session, so the parent's
  // session list (and "Recent sessions" here) picks it up immediately.
  onSessionCreated?: (session: Session) => void
}

export function AgentBuilderPage({
  mode,
  agent,
  skills,
  toolOptions,
  sessions,
  embedded = false,
  onBack,
  onCreate,
  onSave,
  onDelete,
  // onRun,
  onCreateSkillBundle,
  onSkillVersionSaved,
  onSessionCreated,
}: AgentBuilderPageProps) {
  const [name, setName] = useState(agent?.name ?? '')
  const [description, setDescription] = useState(agent?.description ?? '')
  const [model, setModel] = useState(agent?.model ?? MODEL_OPTIONS[0])
  const [instructions, setInstructions] = useState(agent?.instructions ?? '')
  const [attachedSkillRefs, setAttachedSkillRefs] = useState<AttachedSkill[]>(agent?.skills ?? [])
  const attachedSkillIds = useMemo(() => attachedSkillRefs.map((s) => s.id), [attachedSkillRefs])
  const [connectors, setConnectors] = useState<AgentConnector[]>(agent?.connectors ?? [])
  const [availableConnectors, setAvailableConnectors] = useState<AgentConnector[]>(() => {
    const list = [...DEFAULT_AVAILABLE_CONNECTORS]
    if (agent?.connectors) {
      agent.connectors.forEach((c) => {
        if (!list.some((item) => item.name === c.name)) list.unshift(c)
      })
    }
    return list
  })
  const [showCustomConnectorForm, setShowCustomConnectorForm] = useState(false)
  const [connectorSearch, setConnectorSearch] = useState('')
  const [enabledTools, setEnabledTools] = useState<string[]>(agent?.enabledTools ?? [])
  const [nameError, setNameError] = useState<string | null>(null)

  const [libraryTab, setLibraryTab] = useState<'capabilities' | 'connectors'>('capabilities')
  const [connectorName, setConnectorName] = useState('')
  const [connectorUrl, setConnectorUrl] = useState('')

  const [showLogs, setShowLogs] = useState(false)
  const [showSimulator, setShowSimulator] = useState(false)
  const [showInstructionsModal, setShowInstructionsModal] = useState(false)
  const [editingInstructions, setEditingInstructions] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [primaryActionPending, setPrimaryActionPending] = useState(false)
  // const [running, setRunning] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [canvasExpanded, setCanvasExpanded] = useState(false)
  const toggleCanvasExpanded = useCallback(() => setCanvasExpanded((prev) => !prev), [])
  const [copilotSessionId, setCopilotSessionId] = useState<string | null>(null)
  const [reviewingSkillDraft, setReviewingSkillDraft] = useState<{
    display_title: string
    files: { path: string; content: string }[]
  } | null>(null)
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null)
  // reviewingSkillDraft/editingSkillId aren't included here — SkillEditorOverlay registers itself.
  useModalOpenSignal(showLogs || showSimulator || confirmDelete || showInstructionsModal)

  useEffect(() => {
    if (!canvasExpanded) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setCanvasExpanded(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [canvasExpanded])

  const sortedSkillKey = (list: AttachedSkill[]) =>
    JSON.stringify([...list].sort((a, b) => a.id.localeCompare(b.id)))

  useEffect(() => {
    if (agent?.connectors) {
      setAvailableConnectors((prev) => {
        const map = new Map(prev.map((c) => [c.name, c]))
        agent.connectors.forEach((c) => map.set(c.name, c))
        return Array.from(map.values())
      })
    }
  }, [agent])

  // `agent` starts out as the shallow list-summary object (no instructions,
  // skills, connectors, or tools — the list endpoint doesn't return those)
  // and is swapped for the full detail a moment later once openAgent()'s
  // fetch resolves. Without this, the form's local state — already
  // initialized from the shallow object at mount — never picks up the real
  // data, and every field but name/description/model looks empty until the
  // page is closed and reopened. Each field only re-syncs while it still
  // matches what was last synced, so it won't clobber an in-progress edit.
  const lastSyncedAgentRef = useRef<Agent | null>(null)
  useEffect(() => {
    if (!agent) {
      lastSyncedAgentRef.current = null
      return
    }
    const prev = lastSyncedAgentRef.current
    const isNewAgent = prev?.id !== agent.id

    if (isNewAgent || name === (prev?.name ?? '')) setName(agent.name)
    if (isNewAgent || description === (prev?.description ?? '')) setDescription(agent.description ?? '')
    if (isNewAgent || model === (prev?.model ?? MODEL_OPTIONS[0])) setModel(agent.model)
    if (isNewAgent || instructions === (prev?.instructions ?? '')) setInstructions(agent.instructions ?? '')
    if (isNewAgent || sortedSkillKey(attachedSkillRefs) === sortedSkillKey(prev?.skills ?? []))
      setAttachedSkillRefs(agent.skills ?? [])
    if (isNewAgent || JSON.stringify(connectors) === JSON.stringify(prev?.connectors ?? []))
      setConnectors(agent.connectors ?? [])
    if (isNewAgent || JSON.stringify([...enabledTools].sort()) === JSON.stringify([...(prev?.enabledTools ?? [])].sort()))
      setEnabledTools(agent.enabledTools ?? [])

    lastSyncedAgentRef.current = agent
    // Deliberately omits the local field values from deps — they're read
    // only to decide whether the user has diverged from the last sync, not
    // to react to their own changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent])

  const isDirty =
    mode === 'create' ||
    instructions !== (agent?.instructions ?? '') ||
    sortedSkillKey(attachedSkillRefs) !== sortedSkillKey(agent?.skills ?? []) ||
    JSON.stringify(connectors) !== JSON.stringify(agent?.connectors ?? []) ||
    JSON.stringify([...enabledTools].sort()) !== JSON.stringify([...(agent?.enabledTools ?? [])].sort())

  // Creates a drafted capability for real once the user confirms it in the
  // review popup, and attaches it to the canvas — the "auto drag-and-drop"
  // step — the same way a manual Attach does.
  async function createFromDraftAndAttach(input: { display_title: string | null; files: { path: string; content: string }[] }) {
    if (!onCreateSkillBundle) return
    const created = await onCreateSkillBundle(input)
    if (created) {
      setAttachedSkillRefs((prev) => (prev.some((s) => s.id === created.id) ? prev : [...prev, { id: created.id, version: null }]))
    }
    return created
  }

  function normalizeStandaloneSkillDraft(draft: {
    display_title?: string
    skill_md_content?: string
    files?: { path: string; content: string }[]
  }): { display_title: string; files: { path: string; content: string }[] } | null {
    const displayTitle = draft.display_title || 'New capability'
    if (Array.isArray(draft.files) && draft.files.length > 0) {
      return { display_title: displayTitle, files: draft.files }
    }
    if (draft.skill_md_content != null) {
      // Give it a real top-level directory (matching the API's own template
      // convention) rather than a bare "SKILL.md" — useSkillDraft derives the
      // "Add file" path prefix from the first file's directory, and a flat
      // path makes that prefix nonsensical.
      const slug = displayTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'new-capability'
      return { display_title: displayTitle, files: [{ path: `${slug}/SKILL.md`, content: draft.skill_md_content }] }
    }
    return null
  }

  function handlePackageDraft(
    draft: {
      name?: string
      description?: string
      model?: string
      system_prompt?: string
      enabled_tools?: string[]
      mcp_servers?: AgentConnector[]
      skills?: SkillDraftInput[]
      display_title?: string
      skill_md_content?: string
      files?: { path: string; content: string }[]
    },
    action?: string,
  ) {
    // The canvas can receive more than one kind of draft: a full agent
    // package (propose_agent_package), or — when the user's message is just
    // "create a capability for X" rather than a whole agent — a standalone
    // capability draft (propose_skill). Either way, a genuinely new
    // capability is never auto-created — it surfaces as a review card in the
    // chat (see CopilotChatPanel's renderDraft below) so the user reviews it
    // before it's actually created and attached.
    const isStandaloneSkillDraft =
      action === 'propose_skill' ||
      (action == null && draft.name == null && draft.system_prompt == null && (draft.skill_md_content != null || Array.isArray(draft.files)))
    if (isStandaloneSkillDraft) return

    if (draft.name) setName(draft.name)
    if (draft.description != null) setDescription(draft.description)
    if (draft.model) setModel(draft.model)
    if (draft.system_prompt != null) setInstructions(draft.system_prompt)
    if (Array.isArray(draft.enabled_tools) && toolOptions.length > 0) {
      setEnabledTools(draft.enabled_tools)
    }
    if (Array.isArray(draft.mcp_servers)) {
      setConnectors(draft.mcp_servers.map((s) => ({ name: s.name || '', url: s.url || '' })))
      draft.mcp_servers.forEach((s) => {
        if (!availableConnectors.some((c) => c.name === s.name)) {
          setAvailableConnectors((prev) => [{ name: s.name, url: s.url }, ...prev])
        }
      })
    }
    if (Array.isArray(draft.skills)) {
      const { matchedIds } = partitionSkillDrafts(draft.skills, skills)
      if (matchedIds.length > 0) {
        setAttachedSkillRefs((prev) => {
          const existing = new Set(prev.map((s) => s.id))
          const additions = matchedIds.filter((id) => !existing.has(id)).map((id) => ({ id, version: null }))
          return [...prev, ...additions]
        })
      }
      // Skills the copilot proposed that aren't in the library yet surface as
      // review cards (via CopilotChatPanel's renderDraft below) rather than
      // being auto-created here.
    }
  }

  function getBuildContext(): string | null {
    if (!name && !instructions && attachedSkillIds.length === 0 && connectors.length === 0) {
      return null
    }
    const attachedSkillTitles = skills
      .filter((s) => attachedSkillIds.includes(s.id))
      .map((s) => s.display_title || s.id)

    return (
      "The agent configuration is currently displayed on the canvas and editor. If the user asks for any additions, refinements, or changes, call propose_agent_package with the COMPLETE updated package — every field — using the current values below for anything they didn't ask to change." +
      `\n\nCurrent name: ${name || '(untitled)'}` +
      `\nCurrent model: ${model}` +
      `\nCurrent description: ${description || '(empty)'}` +
      `\nCurrent system prompt:\n"""\n${instructions || '(empty)'}\n"""` +
      `\nCurrent enabled_tools: ${JSON.stringify(enabledTools)}` +
      `\nCurrent mcp_servers: ${JSON.stringify(connectors)}` +
      `\nCurrent skills: ${JSON.stringify(attachedSkillTitles.map((t) => ({ display_title: t })))}`
    )
  }

  function toggleTool(toolName: string) {
    setEnabledTools((prev) => (prev.includes(toolName) ? prev.filter((t) => t !== toolName) : [...prev, toolName]))
  }

  const attachSkill = useCallback((skillId: string) => {
    setAttachedSkillRefs((prev) => (prev.some((s) => s.id === skillId) ? prev : [...prev, { id: skillId, version: null }]))
  }, [])

  const toggleSkill = useCallback((skillId: string) => {
    setAttachedSkillRefs((prev) =>
      prev.some((s) => s.id === skillId) ? prev.filter((s) => s.id !== skillId) : [...prev, { id: skillId, version: null }],
    )
  }, [])

  const setSkillVersion = useCallback((skillId: string, version: string | null) => {
    setAttachedSkillRefs((prev) => prev.map((s) => (s.id === skillId ? { ...s, version } : s)))
  }, [])

  // Kept deps-free (relies on the setters' updater form rather than reading
  // `connectors`/`availableConnectors` directly) so these stay referentially
  // stable across renders — that's what lets the memoized BuilderCanvas below
  // skip re-rendering while the user is just typing in an unrelated field.
  const addConnector = useCallback((connector: AgentConnector) => {
    setConnectors((prev) => (prev.some((c) => c.name === connector.name) ? prev : [...prev, connector]))
    setAvailableConnectors((prev) => (prev.some((c) => c.name === connector.name) ? prev : [connector, ...prev]))
  }, [])

  const removeConnector = useCallback((name: string) => {
    setConnectors((prev) => prev.filter((c) => c.name !== name))
  }, [])

  function handleAddCustomConnector() {
    if (!connectorName.trim() || !connectorUrl.trim()) return
    const newConn = { name: connectorName.trim(), url: connectorUrl.trim() }
    addConnector(newConn)
    setConnectorName('')
    setConnectorUrl('')
    setShowCustomConnectorForm(false)
  }

  async function handlePrimaryAction() {
    if (mode === 'create') {
      if (!name.trim()) {
        setNameError('Agent name is required')
        return
      }
      setPrimaryActionPending(true)
      try {
        await onCreate({
          name: name.trim(),
          description: description.trim(),
          model: model.trim(),
          skills: attachedSkillRefs,
          connectors,
          instructions,
          enabledTools,
        })
      } finally {
        setPrimaryActionPending(false)
      }
      return
    }
    if (!agent) return
    setPrimaryActionPending(true)
    try {
      await onSave?.({ ...agent, instructions, skills: attachedSkillRefs, connectors, enabledTools })
    } finally {
      setPrimaryActionPending(false)
    }
  }

  // async function handleRunClick() {
  //   if (!agent) return
  //   setRunning(true)
  //   try {
  //     await onRun?.(agent.id)
  //   } finally {
  //     setRunning(false)
  //   }
  // }

  async function handleConfirmedDelete() {
    if (!agent) return
    setDeleting(true)
    try {
      await onDelete?.(agent.id)
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  function handleStartSimulation() {
    setShowSimulator(true)
  }

  // Points the shared copilot chat UI at a real session against this saved
  // agent instead of the drafting copilot — lets the user have a genuine
  // multi-turn conversation to test it, rather than a single canned prompt.
  const testRunSessionApi = useMemo<CopilotSessionApi | null>(() => {
    if (!agent) return null
    const agentId = agent.id
    return {
      createSession: async () => {
        const session = await api.sessions.create({ agent_id: agentId })
        onSessionCreated?.({ id: session.id, status: session.status, started_at: session.created_at })
        return { id: session.id, status: session.status }
      },
      streamSession: api.sessions.streamSession,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent?.id, onSessionCreated])

  const attachedSkills = useMemo(
    () =>
      attachedSkillRefs
        .map((ref) => {
          const skill = skills.find((s) => s.id === ref.id)
          return skill ? { ...skill, pinnedVersion: ref.version } : null
        })
        .filter((s): s is CanvasSkill => s !== null),
    [skills, attachedSkillRefs],
  )

  const body = (
    <>
      <div className={`builder-grid${canvasExpanded ? ' builder-grid-canvas-expanded' : ''}`}>
        {/* LEFT: library + actions */}
        <aside className="builder-left-col">
          <div className="panel builder-library">
            <div className="panel-header">
              <h2>Library</h2>
            </div>
            <div className="builder-lib-tabs">
              <button
                type="button"
                className={`builder-lib-tab${libraryTab === 'capabilities' ? ' active' : ''}`}
                onClick={() => setLibraryTab('capabilities')}
              >
                Capabilities
              </button>
              <button
                type="button"
                className={`builder-lib-tab${libraryTab === 'connectors' ? ' active' : ''}`}
                onClick={() => setLibraryTab('connectors')}
              >
                Connectors
              </button>
            </div>

            {libraryTab === 'capabilities' ? (
              skills.length === 0 ? (
                <EmptyState message="No capabilities yet — create one first." />
              ) : (
                <ul className="builder-lib-list">
                  {skills.map((skill) => {
                    const attached = attachedSkillIds.includes(skill.id)
                    return (
                      <li
                        key={skill.id}
                        className="builder-lib-item"
                        draggable
                        data-tooltip={`${skill.display_title} — ${skill.source}`}
                        onDragStart={(event) => {
                          event.dataTransfer.setData(DRAG_MIME, JSON.stringify({ kind: 'skill', id: skill.id }))
                          event.dataTransfer.effectAllowed = 'copy'
                        }}
                      >
                        <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--violet)' } as CSSProperties}>
                          <SkillsIcon />
                        </span>
                        <div className="builder-lib-item-body">
                          <div className="builder-lib-item-title">{skill.display_title}</div>
                          <div className="builder-lib-item-desc">{skill.source}</div>
                        </div>
                        <button
                          type="button"
                          className={`btn ${attached ? 'btn-secondary' : 'btn-primary'} builder-attach-btn`}
                          onClick={() => toggleSkill(skill.id)}
                        >
                          {attached ? 'Attached' : 'Attach'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : (
              <div className="builder-connectors-tab">
                <div className="builder-lib-search-wrap">
                  <input
                    type="text"
                    className="text-input builder-lib-search"
                    placeholder="Search connectors…"
                    value={connectorSearch}
                    onChange={(e) => setConnectorSearch(e.target.value)}
                  />
                </div>

                <ul className="builder-lib-list">
                  {availableConnectors
                    .filter((c) =>
                      c.name.toLowerCase().includes(connectorSearch.toLowerCase()) ||
                      c.url.toLowerCase().includes(connectorSearch.toLowerCase())
                    )
                    .map((connector) => {
                      const attached = connectors.some((c) => c.name === connector.name)
                      return (
                        <li
                          key={connector.name}
                          className="builder-lib-item"
                          draggable
                          data-tooltip={`${connector.name} — ${connector.url}`}
                          onDragStart={(event) => {
                            event.dataTransfer.setData(
                              DRAG_MIME,
                              JSON.stringify({ kind: 'connector', name: connector.name, url: connector.url }),
                            )
                            event.dataTransfer.effectAllowed = 'copy'
                          }}
                        >
                          <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--teal)' } as CSSProperties}>
                            <PlugIcon />
                          </span>
                          <div className="builder-lib-item-body">
                            <div className="builder-lib-item-title">{connector.name}</div>
                            <div className="builder-lib-item-desc mono">{connector.url}</div>
                          </div>
                          <button
                            type="button"
                            className={`btn ${attached ? 'btn-secondary' : 'btn-primary'} builder-attach-btn`}
                            onClick={() => (attached ? removeConnector(connector.name) : addConnector(connector))}
                          >
                            {attached ? 'Added' : 'Add'}
                          </button>
                        </li>
                      )
                    })}
                </ul>

                {!showCustomConnectorForm ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-block builder-custom-toggle-btn"
                    onClick={() => setShowCustomConnectorForm(true)}
                  >
                    ＋ Custom connector
                  </button>
                ) : (
                  <div className="builder-custom-connector">
                    <div className="custom-conn-head">
                      <label className="field-label">Add Custom Connector</label>
                      <button
                        type="button"
                        className="btn-icon-close"
                        onClick={() => setShowCustomConnectorForm(false)}
                      >
                        ×
                      </button>
                    </div>
                    <input
                      className="text-input"
                      placeholder="Name, e.g. Internal DB"
                      value={connectorName}
                      onChange={(event) => setConnectorName(event.target.value)}
                    />
                    <input
                      className="text-input mono"
                      placeholder="MCP server URL"
                      value={connectorUrl}
                      onChange={(event) => setConnectorUrl(event.target.value)}
                    />
                    <button type="button" className="btn btn-primary btn-block" onClick={handleAddCustomConnector}>
                      Save & Attach
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="panel builder-actions-panel">
            <div className="panel-header">
              <h2>Actions</h2>
            </div>
            <p className="page-subtitle builder-actions-sub">Tools this agent can use.</p>
            {toolOptions.length === 0 ? (
              <EmptyState message="No actions available." />
            ) : (
              <div className="builder-actions-grid">
                {toolOptions.map((tool) => (
                  <label key={tool} className="builder-action-toggle">
                    <input type="checkbox" checked={enabledTools.includes(tool)} onChange={() => toggleTool(tool)} />
                    <span className="mono">{tool}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER: canvas */}
        <section className="builder-canvas-col">
          <div className="panel builder-toolbar">
            <div className="builder-toolbar-header-row">
              <div className="builder-toolbar-main">
                {mode === 'create' ? (
                  <div className="builder-name-input-wrap">
                    <input
                      className="builder-name-input"
                      placeholder="Name this agent"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value)
                        if (nameError) setNameError(null)
                      }}
                      autoFocus
                    />
                    <input
                      className="text-input mono builder-model-input"
                      list="builder-model-options"
                      placeholder="Model"
                      value={model}
                      onChange={(event) => setModel(event.target.value)}
                    />
                    <datalist id="builder-model-options">
                      {MODEL_OPTIONS.map((option) => (
                        <option key={option} value={option} />
                      ))}
                    </datalist>
                  </div>
                ) : (
                  <div className="builder-header-info">
                    <h1 className="builder-name-static">{agent?.name}</h1>
                    <span className="builder-model-static mono">{agent?.model}</span>
                    {agent && <span className="builder-model-static mono">v{agent.version}</span>}
                    {agent && <Badge label={agent.status} tone={statusTone(agent.status)} />}
                  </div>
                )}
              </div>
            </div>

            <div className="builder-toolbar-actions-row">
              <div className="button-row">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleStartSimulation}
                  disabled={mode === 'create'}
                  title={mode === 'create' ? 'Save the agent first to test it' : 'Test agent run'}
                >
                  <PlayIcon size="xs" />
                  <span>Test run</span>
                </button>

                {mode === 'edit' && agent && (
                  <>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowLogs(true)}>
                      View logs
                    </button>
                    {/* <button type="button" className="btn btn-secondary" disabled={running} onClick={handleRunClick}>
                      {running ? 'Running…' : 'Run'}
                    </button> */}
                    <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
                      Delete
                    </button>
                  </>
                )}
                <button type="button" className="btn btn-primary" disabled={!isDirty || primaryActionPending} onClick={handlePrimaryAction}>
                  {primaryActionPending ? (mode === 'create' ? 'Creating…' : 'Saving…') : mode === 'create' ? 'Create agent' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>
          {nameError && <p className="field-error">{nameError}</p>}

          {mode === 'create' ? (
            <textarea
              className="text-input builder-description-input"
              placeholder="What does this agent do?"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          ) : (
            <div className="panel builder-description-panel">
              <p className="page-subtitle builder-description-static">{agent?.description || 'No description yet.'}</p>
            </div>
          )}

          <BuilderCanvas
            agentLabel={mode === 'create' ? name || 'New agent' : agent?.name ?? ''}
            agentModel={model}
            isActive={mode === 'edit' && agent?.status === 'Active'}
            attachedSkills={attachedSkills}
            connectors={connectors}
            expanded={canvasExpanded}
            onToggleExpanded={toggleCanvasExpanded}
            onRemoveSkill={toggleSkill}
            onRemoveConnector={removeConnector}
            onDropSkill={attachSkill}
            onDropConnector={addConnector}
            onSetSkillVersion={setSkillVersion}
            onOpenSkill={setEditingSkillId}
            onOpenInstructions={() => {
              setEditingInstructions(false)
              setShowInstructionsModal(true)
            }}
          />
        </section>

        {/* RIGHT: copilot with mascot */}
        <CopilotChatPanel
          title="Agent copilot"
          hint="Describe what you want this agent to do — I'll draft its instructions, capabilities, and connectors into the canvas."
          placeholder="Describe the agent or attach files…"
          emptyHint='Try: "Create a customer support triage agent that posts in Slack."'
          draftBubbleText="configured name, instructions, capabilities, and actions into the builder. Review or customize whenever you like!"
          getContext={getBuildContext}
          onDraft={handlePackageDraft}
          onSessionReady={setCopilotSessionId}
          renderExtraToolUse={(event, index) => {
            if (event.kind === 'tool_use' && event.name === 'attach_skill') {
              const skillId = (event.input?.skill_id as string) ?? ''
              const title = (event.input?.display_title as string) ?? skillId
              const known = skills.some((s) => s.id === skillId)
              const attached = attachedSkillIds.includes(skillId)
              return (
                <div key={index} className="builder-suggestion-chip">
                  <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--violet)' } as CSSProperties}>
                    <SkillsIcon />
                  </span>
                  <span className="builder-suggestion-label">Suggested capability: {title}</span>
                  <button
                    type="button"
                    className="btn btn-secondary builder-attach-btn"
                    disabled={!known || attached}
                    onClick={() => attachSkill(skillId)}
                  >
                    {attached ? 'Attached' : 'Attach'}
                  </button>
                </div>
              )
            }
            if (event.kind === 'tool_use' && event.name === 'attach_connector') {
              const connectorName = (event.input?.name as string) ?? 'Connector'
              const url = (event.input?.url as string) ?? ''
              const attached = connectors.some((c) => c.name === connectorName)
              return (
                <div key={index} className="builder-suggestion-chip">
                  <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--teal)' } as CSSProperties}>
                    <PlugIcon />
                  </span>
                  <span className="builder-suggestion-label">Suggested connector: {connectorName}</span>
                  <button
                    type="button"
                    className="btn btn-secondary builder-attach-btn"
                    disabled={attached}
                    onClick={() => addConnector({ name: connectorName, url })}
                  >
                    {attached ? 'Added' : 'Add'}
                  </button>
                </div>
              )
            }
            return null
          }}
          renderDraft={(input, action, index) => {
            if (action === 'propose_skill') {
              const normalized = normalizeStandaloneSkillDraft(input)
              if (!normalized) return null
              return (
                <SkillDraftCard
                  key={index}
                  title={normalized.display_title}
                  fileCount={normalized.files.length}
                  onClick={() => setReviewingSkillDraft(normalized)}
                />
              )
            }
            if (action === 'propose_agent_package' && Array.isArray(input.skills)) {
              const { unmatched } = partitionSkillDrafts(input.skills, skills)
              if (unmatched.length === 0) return null
              return (
                <>
                  <div
                    key={`${index}-bubble`}
                    className="builder-chat-bubble assistant"
                    style={{
                      background: 'rgba(56, 189, 248, 0.1)',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      fontSize: 12.5,
                      lineHeight: 1.4,
                    }}
                  >
                    ✨ <strong>Drafted & Auto-filled</strong> — configured name, instructions, capabilities, and actions
                    into the builder. Review or customize whenever you like!
                  </div>
                  {unmatched.map((sk, skIndex) => (
                    <SkillDraftCard
                      key={`${index}-skill-${skIndex}`}
                      title={sk.display_title}
                      fileCount={sk.files?.length ?? 0}
                      onClick={() => setReviewingSkillDraft({ display_title: sk.display_title, files: sk.files ?? [] })}
                    />
                  ))}
                </>
              )
            }
            return null
          }}
        />
      </div>

      {reviewingSkillDraft && (
        <SkillEditorOverlay
          mode="create"
          skill={null}
          initialDraft={reviewingSkillDraft}
          onClose={() => setReviewingSkillDraft(null)}
          onCreate={createFromDraftAndAttach}
          onVersionSaved={() => {}}
        />
      )}

      {editingSkillId && (
        <SkillEditorOverlay
          mode="edit"
          skill={skills.find((s) => s.id === editingSkillId) ?? null}
          onClose={() => setEditingSkillId(null)}
          onVersionSaved={(skillId, version) => onSkillVersionSaved?.(skillId, version)}
        />
      )}

      {/* FULL PAGE BOTTOM ROW: 2 equal-sized columns across full page width */}
      <div className="builder-bottom-grid">
        <section className="panel builder-instructions-panel">
          <div className="panel-header">
            <h2>Instructions / system prompt</h2>
          </div>
          <textarea
            className="text-input mono"
            rows={5}
            placeholder="No instructions added yet."
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
          />
        </section>

        <section className="panel builder-recent-sessions-panel">
          <div className="panel-header">
            <h2>Recent sessions</h2>
          </div>
          {sessions.length === 0 && !copilotSessionId ? (
            <EmptyState message="No sessions yet." />
          ) : (
            <ul className="mini-list">
              {copilotSessionId && (
                <li className="mini-list-item">
                  <div>
                    <div className="mini-list-title mono">{copilotSessionId}</div>
                    <span className="mini-list-sub">Copilot drafting session</span>
                  </div>
                  <Badge label="Active" tone="warning" />
                </li>
              )}
              {sessions.map((session) => (
                <li key={session.id} className="mini-list-item">
                  <div>
                    <div className="mini-list-title mono">{session.id}</div>
                    <span className="mini-list-sub">Run · {formatRelativeTime(session.started_at)}</span>
                  </div>
                  <Badge
                    label={session.status}
                    tone={
                      session.status.toLowerCase() === 'failed'
                        ? 'danger'
                        : session.status.toLowerCase() === 'running'
                          ? 'warning'
                          : 'positive'
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Test run — a real, multi-turn chat against this saved agent, using
          the same chat UI as the drafting copilot. */}
      {showSimulator && (
        <div className="modal-overlay" onClick={() => setShowSimulator(false)}>
          <div className="modal modal-large sim-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="card-title-group">
                <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--accent)' } as CSSProperties}>
                  <PlayIcon size="sm" />
                </span>
                <div>
                  <h2>Test run</h2>
                  <p className="page-subtitle">Chat with {agent?.name || 'this agent'} using its real instructions and capabilities</p>
                </div>
              </div>
              <button type="button" className="modal-close" onClick={() => setShowSimulator(false)} aria-label="Close">
                ×
              </button>
            </div>

            <div className="sim-modal-body">
              {testRunSessionApi ? (
                <CopilotChatPanel
                  key={agent?.id}
                  title={agent?.name || 'Test run'}
                  hint="This is a real session against the saved agent — its instructions, capabilities, and connectors all apply."
                  placeholder="Send a message to test the agent…"
                  emptyHint="Send a message to start testing this agent."
                  draftBubbleText=""
                  sessionApi={testRunSessionApi}
                  attachScope="session"
                />
              ) : (
                <EmptyState message="Save the agent first — a test run needs a real, saved agent to create a session against." />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Instructions — opened from the badge in the bottom-right corner of the
          canvas, so the system prompt can be refined without scrolling down
          to the panel below the canvas. */}
      {showInstructionsModal && (
        <div className="modal-overlay" onClick={() => setShowInstructionsModal(false)}>
          <div className="skill-editor-overlay" onClick={(event) => event.stopPropagation()}>
            <div className="skill-editor-overlay-header">
              <div className="skill-editor-overlay-title-group">
                <h2>Agent instructions</h2>
                <p className="page-subtitle" style={{ marginTop: 6 }}>
                  Edit the system prompt directly, or ask the copilot to rewrite it for you.
                </p>
              </div>
              <button type="button" className="modal-close" onClick={() => setShowInstructionsModal(false)} aria-label="Close">
                ×
              </button>
            </div>

            <div className="skill-editor-overlay-body">
              <div className="instructions-editor-pane">
                {editingInstructions ? (
                  <textarea
                    className="text-input instructions-editor-textarea"
                    placeholder="No instructions added yet."
                    value={instructions}
                    onChange={(event) => setInstructions(event.target.value)}
                    onBlur={() => setEditingInstructions(false)}
                    autoFocus
                  />
                ) : (
                  <div
                    className="instructions-preview"
                    role="button"
                    tabIndex={0}
                    aria-label="Edit instructions"
                    onClick={() => setEditingInstructions(true)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') setEditingInstructions(true)
                    }}
                  >
                    {instructions ? (
                      instructions.split('\n').map((line, i) => renderChatLine(line, i))
                    ) : (
                      <span className="instructions-preview-placeholder">No instructions added yet. Click to add.</span>
                    )}
                  </div>
                )}
              </div>
              <CopilotChatPanel
                title="Instructions copilot"
                hint="Ask me to rewrite, tighten, or extend this agent's instructions."
                placeholder="Tell me what to change…"
                emptyHint='Try: "Make it stricter about only answering billing questions."'
                draftBubbleText="updated the instructions. Review or customize whenever you like!"
                getContext={getBuildContext}
                onDraft={handlePackageDraft}
              />
            </div>

            <div className="skill-editor-overlay-actions">
              <button type="button" className="btn btn-primary" onClick={() => setShowInstructionsModal(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && agent && (
        <div className="modal-overlay" onClick={() => !deleting && setConfirmDelete(false)}>
          <div className="modal modal-small" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>Delete this agent?</h2>
            </div>
            <p>This action can't be undone.</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" disabled={deleting} onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" disabled={deleting} onClick={handleConfirmedDelete}>
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showLogs && agent && (
        <div className="modal-overlay" onClick={() => setShowLogs(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>Logs — {agent.name}</h2>
              <button type="button" className="modal-close" onClick={() => setShowLogs(false)} aria-label="Close">
                ×
              </button>
            </div>
            {sessions.length === 0 ? (
              <EmptyState message="No sessions yet." />
            ) : (
              <pre className="log-view">
                {sessions.map((session) => `[${session.started_at}] session ${session.id} — ${session.status}`).join('\n')}
              </pre>
            )}
          </div>
        </div>
      )}
    </>
  )

  if (embedded) return body

  return (
    <div className="page builder-page">
      <button type="button" className="back-link" onClick={onBack}>
        <ChevronLeftIcon /> Back to agents
      </button>
      {body}
    </div>
  )
}

interface BuilderCanvasProps {
  agentLabel: string
  agentModel: string
  isActive: boolean
  attachedSkills: CanvasSkill[]
  connectors: AgentConnector[]
  expanded: boolean
  onToggleExpanded: () => void
  onRemoveSkill: (skillId: string) => void
  onRemoveConnector: (name: string) => void
  onDropSkill: (skillId: string) => void
  onDropConnector: (connector: AgentConnector) => void
  onSetSkillVersion: (skillId: string, version: string | null) => void
  onOpenSkill: (skillId: string) => void
  onOpenInstructions: () => void
}

// Lanes span 16%-84% (not 10%-90%) — with node cards anchored at their
// center and running up to ~180px tall, the old 10% margin left the
// outermost lanes' cards overflowing past the canvas's clipped edges.
function laneY(index: number, count: number): number {
  if (count <= 1) return 50
  return 16 + index * (68 / (count - 1))
}

// Memoized because its parent re-renders on every keystroke in unrelated
// fields (name, description, instructions) — with stable callback props
// (see the useCallback-wrapped handlers above) this skips re-rendering the
// SVG/canvas node tree unless the canvas's own props actually changed.
const BuilderCanvas = memo(function BuilderCanvas({
  agentLabel,
  agentModel,
  isActive,
  attachedSkills,
  connectors,
  expanded,
  onToggleExpanded,
  onRemoveSkill,
  onRemoveConnector,
  onDropSkill,
  onDropConnector,
  onSetSkillVersion,
  onOpenSkill,
  onOpenInstructions,
}: BuilderCanvasProps) {
  const [dragOver, setDragOver] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [draggingKey, setDraggingKey] = useState<string | null>(null)
  const [versionOptions, setVersionOptions] = useState<Record<string, SkillVersion[]>>({})
  const viewportRef = useRef<HTMLDivElement>(null)
  // Distinguishes "dragged to reposition" from "clicked to open" — a native
  // click still fires on mouseup after a drag, so without this a rearrange
  // would also pop the edit overlay open.
  const suppressNextClickRef = useRef(false)

  // Lazily fetch each attached capability's version history the first time it
  // lands on the canvas, so the version picker has real options to offer.
  useEffect(() => {
    attachedSkills.forEach((skill) => {
      if (skill.id in versionOptions) return
      api.skills
        .versions(skill.id)
        .then((res) => {
          setVersionOptions((prev) => ({
            ...prev,
            [skill.id]: res.versions.map((v) => ({
              version: v.version,
              name: v.name,
              description: v.description ?? null,
              directory: v.directory,
              created_at: v.created_at,
            })),
          }))
        })
        .catch(() => {
          // Leave the picker showing "Latest only" if the version list can't be fetched.
        })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachedSkills.map((s) => s.id).join(',')])

  // Clamped to 12%-88% / 16%-84% (not 4%-96% / 6%-94%) so a node dragged to
  // the edge still has room for its own half-width/half-height inside the
  // canvas's clipped bounds — see laneY above for the matching lane range.
  function avoidBrainCore(x: number, y: number, fallbackSide: 'left' | 'right' = 'left'): { x: number; y: number } {
    const clampedX = Math.min(88, Math.max(12, x))
    const clampedY = Math.min(84, Math.max(16, y))
    const dx = Math.abs(clampedX - 50)
    const dy = Math.abs(clampedY - 50)
    const safeXRadius = 16
    const safeYRadius = 18

    if (dx < safeXRadius && dy < safeYRadius) {
      const signX = clampedX < 50 ? -1 : clampedX > 50 ? 1 : fallbackSide === 'left' ? -1 : 1
      return {
        x: 50 + signX * (safeXRadius + 2),
        y: clampedY,
      }
    }
    return { x: clampedX, y: clampedY }
  }

  function resolvePosition(key: string, defaultX: number, defaultY: number) {
    const pos = positions[key] ?? { x: defaultX, y: defaultY }
    return avoidBrainCore(pos.x, pos.y, defaultX <= 50 ? 'left' : 'right')
  }

  const skillPoints = attachedSkills.map((skill, i) => {
    const pos = resolvePosition(skill.id, 16, laneY(i, attachedSkills.length))
    return { skill, x: pos.x, y: pos.y }
  })
  const connectorPoints = connectors.map((connector, i) => {
    const pos = resolvePosition(connector.name, 84, laneY(i, connectors.length))
    return { connector, x: pos.x, y: pos.y }
  })

  function zoomBy(delta: number) {
    setZoom((prev) => Math.min(1.6, Math.max(0.6, Math.round((prev + delta) * 10) / 10)))
  }

  function startNodeDrag(key: string, defaultX: number, defaultY: number) {
    return (event: React.MouseEvent) => {
      if ((event.target as HTMLElement).closest('.builder-node-remove')) return
      event.preventDefault()
      suppressNextClickRef.current = false
      const origin = resolvePosition(key, defaultX, defaultY)
      const startX = event.clientX
      const startY = event.clientY
      setDraggingKey(key)

      // Raw mousemove can fire far more often than the screen repaints, and
      // each one previously triggered a full React re-render (recomputing
      // every SVG path, not just the dragged node) — capping the actual
      // state commit to once per animation frame keeps dragging smooth
      // regardless of how fast the mouse reports movement.
      let rafId: number | null = null
      let pendingPos: { x: number; y: number } | null = null

      function commitPending() {
        rafId = null
        if (pendingPos) {
          const pos = pendingPos
          setPositions((prev) => ({ ...prev, [key]: pos }))
        }
      }

      function handleMove(moveEvent: MouseEvent) {
        if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 4) {
          suppressNextClickRef.current = true
        }
        const rect = viewportRef.current?.getBoundingClientRect()
        if (!rect) return
        const dx = ((moveEvent.clientX - startX) / rect.width) * 100
        const dy = ((moveEvent.clientY - startY) / rect.height) * 100
        pendingPos = avoidBrainCore(origin.x + dx, origin.y + dy, defaultX <= 50 ? 'left' : 'right')
        if (rafId == null) {
          rafId = requestAnimationFrame(commitPending)
        }
      }

      function handleUp() {
        if (rafId != null) {
          cancelAnimationFrame(rafId)
          commitPending()
        }
        setDraggingKey(null)
        window.removeEventListener('mousemove', handleMove)
        window.removeEventListener('mouseup', handleUp)
      }

      window.addEventListener('mousemove', handleMove)
      window.addEventListener('mouseup', handleUp)
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragOver(false)
    const raw = event.dataTransfer.getData(DRAG_MIME)
    if (!raw) return
    try {
      const payload = JSON.parse(raw) as { kind: string; id?: string; name?: string; url?: string }
      const rect = viewportRef.current?.getBoundingClientRect()
      const dropPos = rect
        ? {
            x: Math.min(88, Math.max(12, ((event.clientX - rect.left) / rect.width) * 100)),
            y: Math.min(84, Math.max(16, ((event.clientY - rect.top) / rect.height) * 100)),
          }
        : null

      if (payload.kind === 'skill' && payload.id) {
        onDropSkill(payload.id)
        if (dropPos) {
          const safePos = avoidBrainCore(dropPos.x, dropPos.y, 'left')
          setPositions((prev) => ({ ...prev, [payload.id!]: safePos }))
        }
      }
      if (payload.kind === 'connector' && payload.name) {
        onDropConnector({ name: payload.name, url: payload.url ?? '' })
        if (dropPos) {
          const safePos = avoidBrainCore(dropPos.x, dropPos.y, 'right')
          setPositions((prev) => ({ ...prev, [payload.name!]: safePos }))
        }
      }
    } catch {
      // ignore malformed drag payloads
    }
  }

  return (
    <>
      {expanded && <div className="builder-canvas-backdrop" onClick={onToggleExpanded} />}
      <div
        className={`panel builder-canvas${expanded ? ' builder-canvas-fullscreen' : ''}${dragOver ? ' drag-over' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <div className="canvas-grid-pattern" />

        <div className="builder-canvas-toolbar-controls">
          <div className="builder-canvas-zoom">
            <button type="button" onClick={() => zoomBy(-0.1)} disabled={zoom <= 0.6} aria-label="Zoom out">
              <ZoomOutIcon />
            </button>
            <span className="builder-canvas-zoom-level">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => zoomBy(0.1)} disabled={zoom >= 1.6} aria-label="Zoom in">
              <ZoomInIcon />
            </button>
          </div>
          <button
            type="button"
            className="builder-canvas-expand-btn"
            onClick={onToggleExpanded}
            aria-label={expanded ? 'Exit full screen' : 'Full screen'}
            title={expanded ? 'Exit full screen' : 'Full screen'}
          >
            {expanded ? <CollapseIcon /> : <ExpandIcon />}
          </button>
        </div>

        <div
          className={`builder-canvas-viewport${draggingKey ? ' dragging' : ''}`}
          style={{ transform: `scale(${zoom})` }}
          ref={viewportRef}
        >
          <svg className="builder-canvas-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="brain-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--accent)' }} />
                <stop offset="35%" style={{ stopColor: 'var(--violet)' }} />
                <stop offset="65%" style={{ stopColor: 'var(--blue)' }} />
                <stop offset="100%" style={{ stopColor: 'var(--teal)' }} />
              </linearGradient>
            </defs>

            {skillPoints.map(({ x, y }) => (
              <g key={`skill-line-${x}-${y}`}>
                <path
                  className="builder-flow-line builder-flow-line-skill"
                  d={`M 50 50 C ${50 + (x - 50) * 0.5} 50, ${x} ${y}, ${x} ${y}`}
                  fill="none"
                  stroke="var(--violet)"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className="builder-flow-beam builder-flow-beam-skill"
                  d={`M 50 50 C ${50 + (x - 50) * 0.5} 50, ${x} ${y}, ${x} ${y}`}
                  fill="none"
                  stroke="#c084fc"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}
            {connectorPoints.map(({ x, y }) => (
              <g key={`conn-line-${x}-${y}`}>
                <path
                  className="builder-flow-line builder-flow-line-connector"
                  d={`M 50 50 C ${50 + (x - 50) * 0.5} 50, ${x} ${y}, ${x} ${y}`}
                  fill="none"
                  stroke="var(--teal)"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className="builder-flow-beam builder-flow-beam-connector"
                  d={`M 50 50 C ${50 + (x - 50) * 0.5} 50, ${x} ${y}, ${x} ${y}`}
                  fill="none"
                  stroke="#38bdf8"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}
          </svg>

          <div
            className={`builder-node builder-node-core${isActive ? ' running' : ''}`}
            style={{ left: '50%', top: '50%' }}
            title={`${agentLabel || 'Unnamed agent'} — ${agentModel}`}
          >
            <div className="builder-core-wrap">
              <div className="builder-core-ring ring-outer" />
              <div className="builder-core-ring ring-middle" />
              <div className="builder-core-ring ring-inner" />
              <span className="builder-core-icon">
                <span className="builder-core-wave wave-1" />
                <span className="builder-core-wave wave-2" />
                <BrainIcon stroke="url(#brain-gradient)" size={38} />
              </span>
              <span className="builder-core-live" title="Live Agent Core">
                <span className="builder-core-live-ping" />
              </span>
            </div>
          </div>

          {skillPoints.length === 0 ? (
            <div className="builder-empty-slot" style={{ left: '16%', top: '50%' }}>
              <span className="plus">＋</span>
              Drag a capability here, or attach from the library
            </div>
          ) : (
            skillPoints.map(({ skill, x, y }) => (
              <div
                key={skill.id}
                className={`builder-node builder-node-skill${draggingKey === skill.id ? ' dragging' : ''}`}
                style={{ left: `${x}%`, top: `${y}%`, zIndex: draggingKey === skill.id ? 5 : undefined }}
                onMouseDown={startNodeDrag(skill.id, x, y)}
                onClick={() => {
                  if (suppressNextClickRef.current) {
                    suppressNextClickRef.current = false
                    return
                  }
                  onOpenSkill(skill.id)
                }}
                role="button"
                tabIndex={0}
                title={`Open ${skill.display_title}`}
              >
                <button
                  type="button"
                  className="builder-node-remove"
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemoveSkill(skill.id)
                  }}
                  aria-label={`Detach ${skill.display_title}`}
                >
                  ×
                </button>
                <div className="builder-node-title">{skill.display_title}</div>
                <div className="builder-node-sub">{skill.source}</div>
                <div className="builder-node-footer">
                  <span className="node-tag skill">capability</span>
                  <select
                    className="builder-node-version-select"
                    value={skill.pinnedVersion ?? ''}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onSetSkillVersion(skill.id, e.target.value || null)}
                    title="Pin a specific version, or track latest"
                  >
                    <option value="">Latest{skill.latestVersion ? ` (v${skill.latestVersion})` : ''}</option>
                    {(versionOptions[skill.id] ?? [])
                      .filter((v) => v.version !== skill.latestVersion)
                      .map((v) => (
                        <option key={v.version} value={v.version}>
                          v{v.version}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ))
          )}

          {connectorPoints.length === 0 ? (
            <div className="builder-empty-slot" style={{ left: '84%', top: '50%' }}>
              <span className="plus">＋</span>
              Drag a connector here, or add from the library
            </div>
          ) : (
            connectorPoints.map(({ connector, x, y }) => (
              <div
                key={connector.name}
                className={`builder-node builder-node-connector${draggingKey === connector.name ? ' dragging' : ''}`}
                style={{ left: `${x}%`, top: `${y}%`, zIndex: draggingKey === connector.name ? 5 : undefined }}
                onMouseDown={startNodeDrag(connector.name, x, y)}
              >
                <button
                  type="button"
                  className="builder-node-remove"
                  onClick={() => onRemoveConnector(connector.name)}
                  aria-label={`Remove ${connector.name}`}
                >
                  ×
                </button>
                <div className="builder-node-title">{connector.name}</div>
                <div className="builder-node-sub mono">{connector.url}</div>
                <span className="node-tag connector">connector</span>
              </div>
            ))
          )}
        </div>

        <div className="builder-canvas-legend">
          <span>
            <span className="legend-dot legend-dot-skill" /> Capability
          </span>
          <span>
            <span className="legend-dot legend-dot-connector" /> Connector
          </span>
        </div>

        <button type="button" className="builder-canvas-instructions-badge" onClick={onOpenInstructions}>
          <BrainIcon size="xs" />
          Instructions
        </button>
      </div>
    </>
  )
})

