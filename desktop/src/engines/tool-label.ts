const LABELS: Record<string, string> = {
  Read: 'Leyó un archivo',
  Write: 'Escribió un archivo',
  Edit: 'Editó un archivo',
  Bash: 'Ejecutó un comando',
  Grep: 'Buscó en los archivos',
  Glob: 'Buscó archivos',
  WebSearch: 'Buscó en la web',
  WebFetch: 'Leyó una página web',
  TodoWrite: 'Organizó la lista de tareas',
  AskUserQuestion: 'Hizo una pregunta',
  NotebookEdit: 'Editó un cuaderno'
}

export function toolLabel(name: string): string {
  if (LABELS[name]) return LABELS[name]

  if (name.startsWith('mcp__')) {
    const rest = name.split('__').slice(1).join(' ').replace(/_/g, ' ')

    return rest ? `Usó ${rest}` : 'Usó una herramienta MCP'
  }

  return `Usó ${name.replace(/_/g, ' ')}`
}

export function toolDetail(input: Record<string, unknown> | undefined): string | undefined {
  if (!input) return

  const raw = input.command ?? input.file_path ?? input.path ?? input.query ?? input.url ?? input.pattern ?? input.prompt

  return typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, 160) : undefined
}

/** Lecturas que no cambian nada: no hace falta preguntar cada vez. */
export const AUTO_TOOLS = new Set(['Read', 'Grep', 'Glob', 'WebSearch', 'WebFetch', 'TodoWrite', 'ToolSearch'])
