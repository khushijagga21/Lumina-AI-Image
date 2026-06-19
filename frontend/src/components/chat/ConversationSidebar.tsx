import { Plus, Trash2, MessageSquare } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Conversation } from '../../lib/api'

interface ConversationSidebarProps {
  conversations: Conversation[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  collapsed?: boolean
}

export function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  collapsed,
}: ConversationSidebarProps) {
  if (collapsed) return null

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-black/8 bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.02]">
      <div className="border-b border-black/8 p-3 dark:border-white/10">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
        >
          <Plus className="h-4 w-4" />
          New chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {conversations.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-zinc-500 dark:text-white/40">
            No conversations yet
          </p>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              className={cn(
                'group mb-1 flex items-center gap-1 rounded-xl transition',
                activeId === conv.id && 'bg-violet-500/10',
              )}
            >
              <button
                type="button"
                onClick={() => onSelect(conv.id)}
                className={cn(
                  'flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition',
                  activeId === conv.id
                    ? 'text-violet-700 dark:text-violet-300'
                    : 'text-zinc-600 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5',
                )}
              >
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span className="truncate">{conv.title}</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(conv.id)}
                className="mr-1 rounded-lg p-1.5 text-zinc-400 opacity-0 transition hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100"
                aria-label="Delete chat"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  )
}
