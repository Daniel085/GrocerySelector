import { useState, useCallback, useEffect, useRef } from 'react';
import type { MLCEngine } from '@mlc-ai/web-llm';
import { detectDeviceCapabilities, hasWebGPU, formatMB, MODEL_LIB_REVISION } from '../utils/deviceDetection';
import type { ModelInfo } from '../utils/deviceDetection';

export type WebGPUStatus = 'checking' | 'available' | 'unavailable';

// The device can't change while the page is open, so detect it once.
const device = detectDeviceCapabilities();

/** Turns an engine error into what happened and what to do next. */
export function friendlyError(error: unknown, model: ModelInfo | null): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/quota|storage/i.test(message)) {
    return `Your browser doesn't have room to store the AI model (${model ? formatMB(model.downloadMB) : 'about 2 GB'}). Free up some space and try again, or plan from the cookbook.`;
  }
  if (/device.*lost|out of memory|outofmemory|buffer size|maxBufferSize/i.test(message)) {
    return 'Your device ran out of graphics memory. Close other tabs and try again, or plan from the cookbook.';
  }
  if (/fetch|network|load failed|connection/i.test(message)) {
    return 'The download was interrupted. Try again: the parts already downloaded are kept.';
  }
  return `The AI couldn't start (${message}). Try again, or plan from the cookbook.`;
}

export function useWebLLM() {
  const [engine, setEngine] = useState<MLCEngine | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progressText, setProgressText] = useState('');
  /** Download progress from 0 to 1. */
  const [progress, setProgress] = useState(0);
  const [webGPU, setWebGPU] = useState<WebGPUStatus>('checking');
  const engineRef = useRef<MLCEngine | null>(null);

  useEffect(() => {
    hasWebGPU().then(ok => setWebGPU(ok ? 'available' : 'unavailable'));
  }, []);

  const initialize = useCallback(async () => {
    const model = device.model;
    if (engineRef.current || !model) return;

    setIsLoading(true);
    setError(null);
    setProgress(0);
    setProgressText('Starting download…');

    try {
      // web-llm is large, so it is only downloaded when someone asks for AI.
      const { CreateMLCEngine, prebuiltAppConfig } = await import('@mlc-ai/web-llm');
      const record = prebuiltAppConfig.model_list.find(m => m.model_id === model.id);
      if (!record) throw new Error(`Model ${model.id} is not in this web-llm version`);

      // Pin the weights and compiled model code to exact commits, so a change upstream can't
      // ship new code to this page without a release of ours.
      const pinned = {
        ...record,
        model: `https://huggingface.co/mlc-ai/${model.id}/resolve/${model.revision}/`,
        model_lib: record.model_lib.replace('/binary-mlc-llm-libs/main/', `/binary-mlc-llm-libs/${MODEL_LIB_REVISION}/`),
      };

      const created = await CreateMLCEngine(model.id, {
        appConfig: { ...prebuiltAppConfig, model_list: [pinned] },
        initProgressCallback: report => {
          setProgress(report.progress);
          setProgressText(report.text);
        },
      });

      engineRef.current = created;
      setEngine(created);
    } catch (err) {
      console.error('[WebLLM] Model initialization failed:', err);
      setError(friendlyError(err, model));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const generate = useCallback(async (prompt: string): Promise<string> => {
    const current = engineRef.current;
    if (!current) throw new Error('The AI model is not loaded');
    try {
      const response = await current.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 2048,
      });
      return response.choices[0]?.message?.content || '';
    } catch (err) {
      // After a lost GPU device the engine can't be reused; make the user load it again.
      if (/device.*lost/i.test(String(err))) {
        engineRef.current = null;
        setEngine(null);
      }
      throw err;
    }
  }, []);

  /** Stops a generation in progress; generate() then resolves with what was written so far. */
  const interrupt = useCallback(() => {
    engineRef.current?.interruptGenerate();
  }, []);

  return {
    engine,
    isLoading,
    error,
    progress,
    progressText,
    webGPU,
    device,
    initialize,
    generate,
    interrupt,
  };
}
