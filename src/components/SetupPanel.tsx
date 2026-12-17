import type { WebGPUStatus } from '../hooks/useWebLLM';
import type { DeviceCapabilities } from '../utils/deviceDetection';
import { formatMB } from '../utils/deviceDetection';
import { ProgressBar } from './ProgressBar';
import { Notice, Sheet } from './ui';
import { buttonClass } from './buttonClass';

interface AISheetProps {
  open: boolean;
  onClose: () => void;
  device: DeviceCapabilities;
  webGPU: WebGPUStatus;
  isReady: boolean;
  isLoading: boolean;
  progress: number;
  progressText: string;
  error: string | null;
  onLoad: () => void;
}

/** Explains the optional AI, what it costs to download, and loads it. Loading carries on if the sheet is closed. */
export function AISheet({ open, onClose, device, webGPU, isReady, isLoading, progress, progressText, error, onLoad }: AISheetProps) {
  const model = device.model;
  const unavailableReason = !model
    ? device.note
    : webGPU === 'unavailable'
      ? "AI needs WebGPU, which this browser doesn't have. Use Chrome or Edge 113+, or Safari 18+."
      : null;
  const canLoad = model && webGPU === 'available' && !isReady;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Optional"
      title="Write new dinners with AI"
      footer={
        canLoad ? (
          <button onClick={onLoad} disabled={isLoading} className={`${buttonClass.primary} w-full`}>
            {isLoading ? 'Downloading…' : `Download AI · ${formatMB(model.downloadMB)}`}
          </button>
        ) : (
          <button onClick={onClose} className={`${buttonClass.secondary} w-full`}>
            Done
          </button>
        )
      }
    >
      <div className="space-y-4">
        <p>
          The cookbook plans Mexican and Asian weeks straight away. For other cuisines, or new dishes, an AI model can write a week of
          dinners right here on your device. Writing them sends nothing anywhere.
        </p>

        {isReady && model && (
          <Notice kind="success" title="AI is on">
            {model.label} is loaded, so you can write dinners for any cuisine.
          </Notice>
        )}

        {!isReady && webGPU === 'checking' && model && <p className="text-meta text-muted">Checking whether this browser can run the AI…</p>}

        {unavailableReason && (
          <Notice kind="warn" title="AI isn't available here">
            {unavailableReason} Cookbook plans still work.
          </Notice>
        )}

        {canLoad && (
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-paper p-3">
              <dt className="text-caption text-muted">Download, once</dt>
              <dd className="font-slab font-bold text-subhead">{formatMB(model.downloadMB)}</dd>
            </div>
            <div className="rounded-xl bg-paper p-3">
              <dt className="text-caption text-muted">Model</dt>
              <dd className="font-semibold break-words">{model.label}</dd>
            </div>
          </dl>
        )}

        {canLoad && (
          <p className="text-meta text-muted">
            It's kept in this browser afterwards and needs about {formatMB(model.gpuMB)} of graphics memory.
            {device.tier === 'mobile' && ' Use Wi-Fi.'}
          </p>
        )}

        {canLoad && device.note && <Notice kind="warn">{device.note}</Notice>}

        {isLoading && <ProgressBar label={progressText || 'Downloading the AI model…'} value={progress} />}

        {error && (
          <Notice kind="error" title="The AI didn't load">
            {error}
          </Notice>
        )}
      </div>
    </Sheet>
  );
}
