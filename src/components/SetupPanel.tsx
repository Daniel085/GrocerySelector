import type { WebGPUStatus } from '../hooks/useWebLLM';
import type { DeviceCapabilities } from '../utils/deviceDetection';
import { formatMB } from '../utils/deviceDetection';
import { ProgressBar } from './ProgressBar';
import { Notice } from './ui';
import { buttonClass } from './buttonClass';

interface SetupPanelProps {
  device: DeviceCapabilities;
  webGPU: WebGPUStatus;
  isReady: boolean;
  isLoading: boolean;
  progress: number;
  progressText: string;
  error: string | null;
  onLoad: () => void;
}

/** Explains the optional AI, what it costs to download, and loads it. */
export function SetupPanel({ device, webGPU, isReady, isLoading, progress, progressText, error, onLoad }: SetupPanelProps) {
  const model = device.model;

  if (isReady && model) {
    return (
      <Notice kind="success" className="mb-8">
        <strong>AI ready.</strong> {model.label} is loaded on this device, so you can generate new meals for any cuisine.
      </Notice>
    );
  }

  const unavailableReason =
    !model
      ? device.note
      : webGPU === 'unavailable'
        ? 'AI generation needs WebGPU, which this browser doesn\'t have. Use Chrome or Edge 113+, or Safari 18+.'
        : null;

  return (
    <section aria-labelledby="setup-heading" className="retro-card retro-checkered p-4 sm:p-6 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
        <div className="flex-1 min-w-0 text-ink">
          <h2 id="setup-heading" className="font-slab font-bold text-2xl sm:text-3xl mb-2">
            Want new recipes? Turn on the AI
          </h2>
          <p className="mb-2">
            The cookbook plans Mexican and Asian weeks straight away. For other cuisines, or new dishes, an AI model can write a week of
            dinners right here in your browser.
          </p>

          {webGPU === 'checking' && model && <p className="text-muted">Checking whether this browser can run the AI…</p>}

          {unavailableReason && (
            <Notice kind="warn" title="AI isn't available here" className="mt-3">
              {unavailableReason} Cookbook plans still work.
            </Notice>
          )}

          {model && webGPU === 'available' && (
            <>
              <p className="text-muted">
                Runs <strong className="text-ink">{model.label}</strong> on your {device.tier === 'desktop' ? 'computer' : device.deviceName}. One-time download of{' '}
                {formatMB(model.downloadMB)}, kept in this browser; needs about {formatMB(model.gpuMB)} of graphics memory.
                {device.tier === 'mobile' && ' Use Wi-Fi.'}
              </p>
              {device.note && (
                <Notice kind="warn" className="mt-3">
                  {device.note}
                </Notice>
              )}
            </>
          )}
        </div>

        {model && (
          <button
            onClick={onLoad}
            disabled={isLoading || webGPU !== 'available'}
            className={`${buttonClass.primary} w-full sm:w-auto shrink-0`}
          >
            {isLoading ? 'Loading…' : `Load AI (${formatMB(model.downloadMB)})`}
          </button>
        )}
      </div>

      {isLoading && <ProgressBar className="mt-4" label={progressText || 'Downloading the AI model…'} value={progress} />}

      {error && (
        <Notice
          kind="error"
          title="The AI didn't load"
          className="mt-4"
          actions={
            <button onClick={onLoad} className={buttonClass.secondary}>
              Try again
            </button>
          }
        >
          {error}
        </Notice>
      )}
    </section>
  );
}
