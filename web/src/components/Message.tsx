import { memo, useEffect, useRef, useState } from 'react'

import type { Attachment, ChatMessage, ToolCall, User } from '../../shared/protocol'
import { clock, fileSize, renderMarkdown } from '../lib/format'
import { needsAuthFetch } from '../../shared/native'
import { openServerFile, ServerImage } from '../platform/files'
import { isNativeApp } from '../platform/native'
import { nativeBase } from '../platform/session'
import { Avatar } from './Avatar'
import { IconBolt, IconCheck, IconChevron, IconCopy, IconFile, IconHistory, IconPencil } from './icons'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)

    return true
  } catch {
    return false
  }
}

function ToolPill({ tools }: { tools: ToolCall[] }) {
  const [open, setOpen] = useState(false)
  const running = tools.filter(t => t.status === 'running').length
  const label = running
    ? `Usando ${tools.length === 1 ? 'una herramienta' : `${tools.length} herramientas`}…`
    : `Usó ${tools.length === 1 ? '1 herramienta' : `${tools.length} herramientas`}`

  return (
    <div className="tool-pill-wrap">
      <button className={`tool-pill${running ? ' running' : ''}`} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <IconBolt width={13} height={13} />
        <span>{label}</span>
        <span className="tool-pill-sep">·</span>
        <span className="tool-pill-more">{open ? 'Ocultar' : 'Ver detalle'}</span>
        <IconChevron width={12} height={12} className={`chev${open ? ' open' : ''}`} />
      </button>
      {open && (
        <ul className="tool-list">
          {tools.map(t => (
            <li key={t.id} className={`tool-item ${t.status}`}>
              <span className="tool-dot" />
              <span className="tool-label">{t.label}</span>
              {t.detail && <span className="tool-detail" title={t.detail}>{t.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Attachments({ items, mine }: { items: Attachment[]; mine: boolean }) {
  return (
    <div className={`attachments${mine ? ' mine' : ''}`}>
      {items.map(a => a.kind === 'image' && (a.url || a.preview) ? (
        isNativeApp() && a.url && needsAuthFetch(a.url, nativeBase()) ? (
          <button key={a.id} type="button" className="att-image" title={a.name} onClick={() => void openServerFile(a.url!)}>
            <ServerImage url={a.preview || a.url} alt={a.name} />
          </button>
        ) : (
          <a key={a.id} className="att-image" href={a.url ?? a.preview} target="_blank" rel="noreferrer" title={a.name}><img src={a.url ?? a.preview} alt={a.name} loading="lazy" /></a>
        )
      ) : a.url ? (
        isNativeApp() && needsAuthFetch(a.url, nativeBase()) ? (
          <button key={a.id} type="button" className="att-file link" title={`Descargar ${a.name}`} onClick={() => void openServerFile(a.url!, a.name)}>
            <span className="att-icon"><IconFile width={18} height={18} /></span>
            <span className="att-text">
              <span className="att-name">{a.name}</span>
              <span className="att-size">{fileSize(a.size)} · Descargar</span>
            </span>
          </button>
        ) : (
        <a key={a.id} className="att-file link" href={a.url} target="_blank" rel="noreferrer" download={a.name} title={`Descargar ${a.name}`}>
          <span className="att-icon"><IconFile width={18} height={18} /></span>
          <span className="att-text">
            <span className="att-name">{a.name}</span>
            <span className="att-size">{fileSize(a.size)} · Descargar</span>
          </span>
        </a>
        )
      ) : (
        <div key={a.id} className="att-file">
          <span className="att-icon"><IconFile width={18} height={18} /></span>
          <span className="att-text">
            <span className="att-name">{a.name}</span>
            <span className="att-size">{fileSize(a.size)}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)

  return (
    <button
      className="msg-action"
      aria-label="Copiar mensaje"
      title={done ? 'Copiado' : 'Copiar'}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true)
          window.setTimeout(() => setDone(false), 1400)
        }
      }}
    >
      {done ? <IconCheck width={14} height={14} /> : <IconCopy width={14} height={14} />}
    </button>
  )
}

interface Props {
  msg: ChatMessage
  me: User
  users: User[]
  /** Primer mensaje de una racha del mismo remitente: muestra nombre y avatar. */
  first: boolean
  last: boolean
  /** Solo en la última respuesta del chat: pedirla otra vez. */
  onRetry?: () => void
  /** Solo en el último mensaje propio: corregirlo. */
  onEdit?: (text: string) => void
}

function EditBox({ text, onSave, onCancel }: { text: string; onSave: (text: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(text)
  const box = useRef<HTMLTextAreaElement>(null)
  const ok = !!value.trim() && value.trim() !== text.trim()

  useEffect(() => {
    const el = box.current

    if (el) {
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    }
  }, [])

  return (
    <div className="edit-box">
      <textarea
        ref={box}
        value={value}
        rows={Math.min(8, Math.max(2, value.split('\n').length))}
        aria-label="Corregir mensaje"
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') { onCancel() }

          if (e.key === 'Enter' && !e.shiftKey && ok) {
            e.preventDefault()
            onSave(value)
          }
        }}
      />
      <div className="edit-actions">
        <span className="edit-hint">El bot responderá de nuevo a la versión corregida.</span>
        <button className="btn small" onClick={onCancel}>Cancelar</button>
        <button className="btn small btn-primary" disabled={!ok} onClick={() => onSave(value)}>Guardar y enviar</button>
      </div>
    </div>
  )
}

export const Message = memo(function Message({ msg, me, users, first, last, onRetry, onEdit }: Props) {
  const [editing, setEditing] = useState(false)

  if (msg.role === 'notice') {
    return <div className={`notice${msg.error ? ' error' : ''}`}>{msg.text}</div>
  }

  if (msg.role === 'user') {
    const mine = msg.authorId === me.id
    const author = users.find(u => u.id === msg.authorId) ?? (msg.authorName ? { id: msg.authorId ?? '', name: msg.authorName, color: '#8a8a8a' } as User : undefined)

    if (editing && onEdit) {
      return (
        <div className="row row-me row-editing">
          <EditBox text={msg.text} onCancel={() => setEditing(false)} onSave={text => { setEditing(false); onEdit(text) }} />
        </div>
      )
    }

    return (
      <div className={`row ${mine ? 'row-me' : 'row-them'}${first ? ' first' : ''}${last ? ' last' : ''}${onEdit ? ' editable' : ''}`}>
        {!mine && (
          <div className="row-avatar">{last && author && <Avatar name={author.name} color={author.color} src={author.avatar} size={28} />}</div>
        )}
        <div className="row-body">
          {first && !mine && <div className="sender" style={{ color: author?.color }}>{author?.name ?? 'Socio'}</div>}
          {!!msg.attachments?.length && <Attachments items={msg.attachments} mine={mine} />}
          {msg.text && (
            <div className={`bubble ${mine ? 'bubble-me' : 'bubble-partner'}`}>
              <span className="bubble-text">{msg.text}</span>
            </div>
          )}
        </div>
        <div className="row-meta">
          <span>{clock(msg.ts)}</span>
          {onEdit && <button className="msg-action" onClick={() => setEditing(true)} aria-label="Corregir mensaje" title="Corregir"><IconPencil width={14} height={14} /></button>}
          {msg.text && <CopyButton text={msg.text} />}
        </div>
      </div>
    )
  }

  const empty = !msg.text.trim()

  return (
    <div className={`row row-bot${first ? ' first' : ''}${last ? ' last' : ''}`}>
      <div className="row-body">
        {!!msg.tools?.length && <ToolPill tools={msg.tools} />}
        {!!msg.attachments?.length && <Attachments items={msg.attachments} mine={false} />}
        {!empty && (
          <div
            className={`bubble bubble-bot${msg.error ? ' error' : ''}${msg.streaming ? ' streaming' : ''}`}
            onClick={e => {
              const btn = (e.target as HTMLElement).closest('.code-copy')

              if (btn) {
                void copyText(btn.closest('.code')?.querySelector('pre')?.textContent ?? '').then(ok => {
                  if (ok) {
                    btn.textContent = 'Copiado'
                    window.setTimeout(() => { btn.textContent = 'Copiar' }, 1400)
                  }
                })
              }
            }}
          >
            <div className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.text) }} />
          </div>
        )}
      </div>
      {!empty && !msg.streaming && (
        <div className="row-meta">
          <CopyButton text={msg.text} />
          {onRetry && <button className="msg-action" onClick={onRetry} aria-label="Pedir otra respuesta" title="Pedir otra respuesta"><IconHistory width={14} height={14} /></button>}
          <span>{clock(msg.ts)}</span>
        </div>
      )}
    </div>
  )
})
