import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HERO_BACKDROP } from '../data/seedData';
import { MediaItem, TranscodeConfig } from '../types/vesper';

interface MediaPlayerModalProps {
  item: MediaItem;
  queue: MediaItem[];
  transcode: TranscodeConfig;
  onClose: () => void;
  onSelectItem: (item: MediaItem) => void;
  onUpdateProgress: (mediaId: string, progress: number) => void;
}

function parseRuntimeSeconds(runtime: string): number {
  const hMatch = runtime.match(/(\d+)\s*h/);
  const mMatch = runtime.match(/(\d+)\s*m/);
  const sMatch = runtime.match(/(\d+)\s*s/);
  if (hMatch || mMatch || sMatch) {
    return (
      (hMatch ? Number(hMatch[1]) * 3600 : 0) +
      (mMatch ? Number(mMatch[1]) * 60 : 0) +
      (sMatch ? Number(sMatch[1]) : 0)
    );
  }
  if (runtime.toLowerCase().includes('episode')) return 52 * 60;
  return 118 * 60;
}

function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MediaPlayerModal({
  item,
  queue,
  transcode,
  onClose,
  onSelectItem,
  onUpdateProgress,
}: MediaPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState<string>(
    item.type === 'music' ? 'FLAC Lossless' : `Direct Play (${item.quality})`
  );
  const [activeSubId, setActiveSubId] = useState<string>(item.subtitles[0]?.id || 'off');
  const [activeAudioId, setActiveAudioId] = useState<string>(item.audioTracks[0]?.id || '');
  const [showSettings, setShowSettings] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const estimatedDuration = useMemo(() => parseRuntimeSeconds(item.runtime), [item.runtime]);
  const [duration, setDuration] = useState(estimatedDuration);
  const [currentTime, setCurrentTime] = useState(
    Math.floor((item.watchedProgress / 100) * estimatedDuration)
  );

  // Reset state when changing active media item
  useEffect(() => {
    if (localUrl) {
      URL.revokeObjectURL(localUrl);
      setLocalUrl(null);
      setLocalFileName(null);
    }
    const est = parseRuntimeSeconds(item.runtime);
    setDuration(est);
    setCurrentTime(item.watchedProgress >= 99 ? 0 : Math.floor((item.watchedProgress / 100) * est));
    setActiveSubId(item.subtitles[0]?.id || 'off');
    setActiveAudioId(item.audioTracks[0]?.id || '');
    setQuality(item.type === 'music' ? 'FLAC Lossless' : `Direct Play (${item.quality})`);
    setIsPlaying(true);
    setShowSettings(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [localUrl]);

  // Advance simulated clock when playing catalog preview without a local file
  useEffect(() => {
    if (localUrl || !isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + speed;
        if (next >= duration) {
          setIsPlaying(false);
          onUpdateProgress(item.id, 100);
          return duration;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [localUrl, isPlaying, speed, duration, item.id, onUpdateProgress]);

  // Persist watch progress periodically
  useEffect(() => {
    if (duration <= 0) return;
    const pct = Math.min(100, Math.round((currentTime / duration) * 100));
    const timer = window.setTimeout(() => {
      onUpdateProgress(item.id, pct);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [currentTime, duration, item.id, onUpdateProgress]);

  // Sync HTML5 video element properties when playing a local file
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !localUrl) return;
    vid.volume = isMuted ? 0 : volume;
    vid.muted = isMuted;
    vid.playbackRate = speed;
    if (isPlaying) {
      vid.play().catch(() => setIsPlaying(false));
    } else {
      vid.pause();
    }
  }, [isPlaying, isMuted, volume, speed, localUrl]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        seekBy(10);
      } else if (e.key === 'ArrowLeft') {
        seekBy(-10);
      } else if (e.key.toLowerCase() === 'm') {
        setIsMuted((m) => !m);
      } else if (e.key.toLowerCase() === 'c' && item.subtitles.length > 0) {
        cycleSubtitles();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  function seekTo(seconds: number) {
    const clamped = Math.max(0, Math.min(duration, seconds));
    setCurrentTime(clamped);
    if (videoRef.current && localUrl) {
      videoRef.current.currentTime = clamped;
    }
  }

  function seekBy(delta: number) {
    seekTo(currentTime + delta);
  }

  function cycleSubtitles() {
    if (item.subtitles.length === 0) return;
    if (activeSubId === 'off') {
      setActiveSubId(item.subtitles[0].id);
      return;
    }
    const idx = item.subtitles.findIndex((s) => s.id === activeSubId);
    if (idx === item.subtitles.length - 1) {
      setActiveSubId('off');
    } else {
      setActiveSubId(item.subtitles[idx + 1].id);
    }
  }

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }

  function handleLocalFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localUrl) URL.revokeObjectURL(localUrl);
    const url = URL.createObjectURL(file);
    setLocalUrl(url);
    setLocalFileName(file.name);
    setCurrentTime(0);
    setIsPlaying(true);
  }

  const activeSub =
    activeSubId === 'off'
      ? null
      : item.subtitles.find((s) => s.id === activeSubId) || null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const currentIndex = queue.findIndex((q) => q.id === item.id);
  const prevItem = currentIndex > 0 ? queue[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < queue.length - 1 ? queue[currentIndex + 1] : null;

  const subtitleLines = useMemo(() => {
    if (!activeSub) return '';
    const cleaned = activeSub.sampleCue.replace(/^\d{2}:\d{2}:\d{2}\.\d+\s*-->\s*\d{2}:\d{2}:\d{2}\.\d+\s*/, '');
    const rotatingCues = [
      cleaned,
      'Signal telemetry remains nominal across all remote relay nodes.',
      'Hold frame on the horizon marker until the tide clears the pier.',
      'Archive sync verified — switching to local optical feed.',
    ];
    return rotatingCues[Math.floor(currentTime / 7) % rotatingCues.length];
  }, [activeSub, currentTime]);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${item.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#050608] text-[#F1F5F9]"
      onMouseMove={() => setShowControls(true)}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,audio/*,.mkv,.mp4,.webm,.mov,.flac,.mp3,.wav"
        className="hidden"
        onChange={handleLocalFile}
      />

      {/* Top player bar */}
      <div
        className={`flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-gradient-to-b from-black/90 to-black/40 px-4 sm:px-6 transition-opacity duration-200 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="min-w-0">
          <p className="truncate text-xs text-[#94A3B8]">
            <span>{localFileName ? 'Local file playback' : item.type === 'music' ? 'Lossless audio preview' : 'Stream preview'}</span>
            <span className="mx-2 text-[#475569]">·</span>
            <span className="font-mono">{quality}</span>
          </p>
          <h2 className="truncate font-display text-base font-semibold text-[#F8FAFC] sm:text-lg">
            {localFileName || item.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#F1F5F9] transition-colors hover:bg-white/10 whitespace-nowrap"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#E5A93B]" />
            <span className="hidden sm:inline">Play local file</span>
          </button>

          <button
            onClick={onClose}
            aria-label="Close player"
            className="rounded-lg p-2 text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Center viewport */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-black"
        onClick={() => {
          setShowSettings(false);
          setIsPlaying((p) => !p);
        }}
      >
        {localUrl ? (
          <video
            ref={videoRef}
            src={localUrl}
            className="h-full w-full object-contain"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 0) setDuration(dur);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onEnded={() => setIsPlaying(false)}
          />
        ) : item.type === 'music' ? (
          <div className="flex flex-col items-center gap-6 px-6 text-center">
            <div className="relative h-64 w-64 overflow-hidden rounded-xl border border-white/10 shadow-2xl sm:h-80 sm:w-80">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover transition-transform duration-1000 ${
                    isPlaying ? 'scale-[1.04]' : 'scale-100'
                  }`}
                />
              ) : (
                <div
                  className="flex h-full w-full flex-col justify-end p-6 text-left"
                  style={{
                    background: `linear-gradient(155deg, ${item.accentTint} 0%, #0D1014 85%)`,
                  }}
                >
                  <p className="font-display text-2xl font-semibold text-[#F8FAFC]">
                    {item.title}
                  </p>
                </div>
              )}
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-[#F8FAFC]">{item.title}</p>
              <p className="mt-1 text-sm text-[#94A3B8]">
                {item.directorOrArtist} · {item.year} · {item.quality}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative h-full w-full overflow-hidden">
            <img
              src={item.backdropUrl || item.imageUrl || HERO_BACKDROP}
              alt={item.title}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-transform duration-[12000ms] ease-linear ${
                isPlaying ? 'scale-[1.06]' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/35" />

            {/* Subtle paused play indicator */}
            {!isPlaying && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-black/55 backdrop-blur-sm">
                  <Play className="h-9 w-9 translate-x-0.5 fill-[#E5A93B] text-[#E5A93B]" />
                </div>
              </div>
            )}

            {/* Synchronized subtitle preview overlay */}
            {activeSub && !localUrl && (
              <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center px-6">
                <p className="max-w-2xl rounded bg-black/75 px-4 py-1.5 text-center text-sm font-medium leading-relaxed text-[#F8FAFC] sm:text-base">
                  {subtitleLines}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Settings popover */}
        {showSettings && (
          <div
            className="absolute bottom-4 right-4 z-20 w-72 space-y-4 rounded-xl border border-[#2D3442] bg-[#111419]/95 p-4 text-xs shadow-2xl backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="mb-1.5 font-medium text-[#94A3B8]">Quality / transcode</p>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
              >
                <option value={`Direct Play (${item.quality})`}>Direct Play ({item.quality})</option>
                <option value={`1080p ${transcode.backend.toUpperCase()} 12 Mbps`}>
                  1080p {transcode.backend.toUpperCase()} · 12 Mbps
                </option>
                <option value={`1080p ${transcode.backend.toUpperCase()} 8 Mbps`}>
                  1080p {transcode.backend.toUpperCase()} · 8 Mbps
                </option>
                <option value={`720p ${transcode.backend.toUpperCase()} 4 Mbps`}>
                  720p {transcode.backend.toUpperCase()} · 4 Mbps
                </option>
              </select>
            </div>

            {item.audioTracks.length > 0 && (
              <div>
                <p className="mb-1.5 font-medium text-[#94A3B8]">Audio stream</p>
                <select
                  value={activeAudioId}
                  onChange={(e) => setActiveAudioId(e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                >
                  {item.audioTracks.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.language} · {track.codec} {track.channels}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {item.subtitles.length > 0 && (
              <div>
                <p className="mb-1.5 font-medium text-[#94A3B8]">Subtitles</p>
                <select
                  value={activeSubId}
                  onChange={(e) => setActiveSubId(e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                >
                  <option value="off">Off</option>
                  {item.subtitles.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.language} ({sub.codec})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <p className="mb-1.5 font-medium text-[#94A3B8]">Playback speed</p>
              <div className="grid grid-cols-5 gap-1">
                {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                  <button
                    key={r}
                    onClick={() => setSpeed(r)}
                    className={`rounded-md py-1 font-mono text-[11px] tabular-nums ${
                      speed === r
                        ? 'bg-[#E5A93B] text-[#0B0D10] font-semibold'
                        : 'bg-[#171B22] text-[#CBD5E1] hover:bg-[#202631]'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div
        className={`border-t border-white/10 bg-[#0A0C10]/95 px-4 py-3.5 sm:px-6 transition-opacity duration-200 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Scrub timeline */}
        <div className="flex items-center gap-3">
          <span className="w-14 font-mono text-[11px] tabular-nums text-[#CBD5E1]">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            aria-label="Seek timeline"
            min={0}
            max={duration || 1}
            value={Math.min(currentTime, duration || 1)}
            onChange={(e) => seekTo(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-[#E5A93B]"
            style={{
              background: `linear-gradient(to right, #E5A93B ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
            }}
          />
          <span className="w-14 text-right font-mono text-[11px] tabular-nums text-[#94A3B8]">
            {formatTime(duration)}
          </span>
        </div>

        {/* Control row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {prevItem && (
              <button
                onClick={() => onSelectItem(prevItem)}
                aria-label="Previous title"
                className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}

            <button
              onClick={() => seekBy(-10)}
              aria-label="Back 10 seconds"
              className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E5A93B] text-[#0B0D10] transition-colors hover:bg-[#F0B950]"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5 fill-current" />
              )}
            </button>

            <button
              onClick={() => seekBy(10)}
              aria-label="Forward 10 seconds"
              className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/10 hover:text-white"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            {nextItem && (
              <button
                onClick={() => onSelectItem(nextItem)}
                aria-label="Next title"
                className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/10 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}

            <div className="ml-2 hidden items-center gap-2 sm:flex">
              <button
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/10 hover:text-white"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && isMuted) setIsMuted(false);
                }}
                className="h-1 w-20 cursor-pointer accent-[#E5A93B]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {item.subtitles.length > 0 && (
              <button
                onClick={cycleSubtitles}
                aria-label="Toggle subtitles"
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  activeSub
                    ? 'bg-[#E5A93B]/15 text-[#E5A93B]'
                    : 'text-[#CBD5E1] hover:bg-white/10'
                }`}
              >
                <Subtitles className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {activeSub ? activeSub.code.toUpperCase() : 'Off'}
                </span>
              </button>
            )}

            <button
              onClick={() => setShowSettings((s) => !s)}
              aria-label="Player settings"
              className={`rounded-lg p-2 transition-colors ${
                showSettings
                  ? 'bg-white/15 text-white'
                  : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="rounded-lg p-2 text-[#CBD5E1] hover:bg-white/10 hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
