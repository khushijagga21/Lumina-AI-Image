import { cn } from '../../lib/utils'

interface UploadProgressBarProps {
  progress: number
  status: 'validating' | 'uploading' | 'complete' | 'error'
  className?: string
}

export function UploadProgressBar({ progress, status, className }: UploadProgressBarProps) {
  if (status === 'complete') return null

  const label =
    status === 'validating' ? 'Validating…' : status === 'error' ? 'Failed' : `${progress}%`

  return (
    <div className={cn('absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1.5 backdrop-blur-sm', className)}>
      <div className="mb-1 flex justify-between text-[10px] text-white/80">
        <span>{status === 'validating' ? 'Checking file…' : 'Uploading'}</span>
        <span>{label}</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-white/20">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300',
            status === 'error' ? 'bg-red-500' : 'bg-gradient-to-r from-violet-500 to-purple-500',
          )}
          style={{ width: status === 'validating' ? '30%' : `${progress}%` }}
        />
      </div>
    </div>
  )
}
