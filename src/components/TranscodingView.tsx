import { Check, Copy, Cpu } from 'lucide-react';
import { useState } from 'react';
import { HwAccelBackend, TranscodeConfig, VideoCodecTarget } from '../types/vesper';
import { buildFfmpegCommand } from '../utils/generators';

interface TranscodingViewProps {
  config: TranscodeConfig;
  onChange: (next: TranscodeConfig) => void;
}

export function TranscodingView({ config, onChange }: TranscodingViewProps) {
  const [copied, setCopied] = useState(false);

  const command = buildFfmpegCommand(config);

  function update<K extends keyof TranscodeConfig>(key: K, value: TranscodeConfig[K]) {
    onChange({ ...config, [key]: value });
  }

  function handleBackend(backend: HwAccelBackend) {
    onChange({
      ...config,
      backend,
      toneMapping:
        backend === 'nvenc'
          ? 'cuda'
          : backend === 'vaapi'
          ? 'opencl'
          : 'none',
    });
  }

  function copyCommand() {
    navigator.clipboard?.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Backend selector */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {(
          [
            {
              id: 'vaapi' as const,
              title: 'VAAPI',
              subtitle: 'Intel Quick Sync & AMD Mesa',
              detail: 'Zero-copy Linux DRM render node pipeline via /dev/dri/renderD128.',
            },
            {
              id: 'nvenc' as const,
              title: 'NVENC',
              subtitle: 'NVIDIA CUDA & Turing/Ada/L4',
              detail: 'High-throughput GPU encode with optional CUDA HDR10 tone mapping.',
            },
            {
              id: 'software' as const,
              title: 'Software',
              subtitle: 'CPU fallback (x264 / x265 / SVT-AV1)',
              detail: 'Portable encoding for small local VMs without GPU passthrough.',
            },
          ] as const
        ).map((item) => {
          const active = config.backend === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleBackend(item.id)}
              className={`rounded-xl border p-5 text-left transition-colors ${
                active
                  ? 'border-[#E5A93B] bg-[#161920]'
                  : 'border-[#20252F] bg-[#111419] hover:border-[#2D3442]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-lg font-semibold text-[#F1F5F9]">
                  {item.title}
                </span>
                <span
                  className={`font-mono text-xs ${
                    active ? 'text-[#E5A93B]' : 'text-[#64748B]'
                  }`}
                >
                  {active ? 'Selected' : 'Select'}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#CBD5E1]">{item.subtitle}</p>
              <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{item.detail}</p>
            </button>
          );
        })}
      </section>

      {/* Parameter matrix */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-[#20252F] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              Encoder settings
            </h2>
            <Cpu className="h-4 w-4 text-[#64748B]" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {config.backend === 'nvenc' ? (
              <div>
                <label className="mb-1.5 block text-xs text-[#94A3B8]">CUDA GPU index</label>
                <input
                  type="number"
                  min={0}
                  max={7}
                  value={config.gpuIndex}
                  onChange={(e) => update('gpuIndex', Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs text-[#94A3B8]">DRI render device</label>
                <input
                  value={config.devicePath}
                  onChange={(e) => update('devicePath', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-[#F1F5F9]"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Output codec</label>
              <select
                value={config.targetCodec}
                onChange={(e) => update('targetCodec', e.target.value as VideoCodecTarget)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-[#F1F5F9]"
              >
                <option value="h264">H.264 (Maximum compatibility)</option>
                <option value="hevc">HEVC / H.265 (10-bit)</option>
                <option value="av1">AV1 (Modern GPUs)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">
                Max bitrate cap ({config.maxBitrateMbps} Mbps)
              </label>
              <input
                type="range"
                min={2}
                max={40}
                value={config.maxBitrateMbps}
                onChange={(e) => update('maxBitrateMbps', Number(e.target.value))}
                className="mt-2 w-full accent-[#E5A93B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Rate preset</label>
              <select
                value={config.preset}
                onChange={(e) =>
                  update('preset', e.target.value as TranscodeConfig['preset'])
                }
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9]"
              >
                <option value="performance">Performance (lowest latency)</option>
                <option value="balanced">Balanced</option>
                <option value="quality">Quality (higher VMAF)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">HDR tone mapping</label>
              <select
                value={config.toneMapping}
                onChange={(e) =>
                  update('toneMapping', e.target.value as TranscodeConfig['toneMapping'])
                }
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9]"
              >
                <option value="none">Disabled</option>
                <option value="opencl">OpenCL (VAAPI recommended)</option>
                <option value="vulkan">Vulkan</option>
                <option value="cuda">CUDA (NVENC recommended)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Subtitle policy</label>
              <select
                value={config.subtitlePolicy}
                onChange={(e) =>
                  update('subtitlePolicy', e.target.value as TranscodeConfig['subtitlePolicy'])
                }
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9]"
              >
                <option value="extract_webvtt">Extract embedded to WebVTT</option>
                <option value="prefer_external">Prefer external SRT sidecar</option>
                <option value="burn_pgs">Burn-in bitmap PGS fallback</option>
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-5">
          <div className="border-b border-[#20252F] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              Session limits & cache
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">
                Max concurrent transcodes
              </label>
              <input
                type="number"
                min={1}
                max={32}
                value={config.maxConcurrentSessions}
                onChange={(e) =>
                  update('maxConcurrentSessions', Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">
                HLS segment duration (sec)
              </label>
              <input
                type="number"
                min={2}
                max={10}
                value={config.segmentDurationSec}
                onChange={(e) =>
                  update('segmentDurationSec', Math.max(2, Number(e.target.value) || 4))
                }
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-[#94A3B8]">
                Transcode temp directory (tmpfs or fast NVMe)
              </label>
              <input
                value={config.tempDir}
                onChange={(e) => update('tempDir', e.target.value)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-[#F1F5F9]"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-[#20252F] pt-4">
            <label className="flex items-center justify-between gap-4 text-sm text-[#CBD5E1] cursor-pointer">
              <span>Allow direct-play HEVC on remote clients</span>
              <input
                type="checkbox"
                checked={config.allowHevcDirectPlay}
                onChange={(e) => update('allowHevcDirectPlay', e.target.checked)}
                className="h-4 w-4 accent-[#E5A93B]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 text-sm text-[#CBD5E1] cursor-pointer">
              <span>Throttle transcode when client buffer is full</span>
              <input
                type="checkbox"
                checked={config.throttleIdle}
                onChange={(e) => update('throttleIdle', e.target.checked)}
                className="h-4 w-4 accent-[#E5A93B]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Live generated FFmpeg pipeline */}
      <section className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              Generated FFmpeg pipeline
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Exact command executed by the Vesper Rust worker for HLS adaptive streaming.
            </p>
          </div>
          <button
            onClick={copyCommand}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3442] bg-[#171B22] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631] whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy command'}
          </button>
        </div>

        <pre className="overflow-x-auto rounded-lg border border-[#20252F] bg-[#0B0D10] p-4 font-mono text-xs leading-relaxed text-[#CBD5E1]">
          {command}
        </pre>
      </section>
    </div>
  );
}
