import {
  Check,
  Copy,
  Download,
  Play,
  RefreshCw,
  Subtitles,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { MediaItem, TranscodeConfig } from '../types/vesper';
import { buildFfmpegCommand, buildSubtitleExtractCommand, downloadTextFile } from '../utils/generators';
import { MediaPoster } from './MediaPoster';

interface MediaDetailModalProps {
  item: MediaItem;
  transcode: TranscodeConfig;
  onClose: () => void;
  onPlay: (item: MediaItem) => void;
  onExtractSubtitle: (mediaId: string, subId: string) => void;
  onToggleMonitored: (mediaId: string) => void;
  onDelete: (mediaId: string) => void;
}

export function MediaDetailModal({
  item,
  transcode,
  onClose,
  onPlay,
  onExtractSubtitle,
  onToggleMonitored,
  onDelete,
}: MediaDetailModalProps) {
  const [activeSubId, setActiveSubId] = useState<string>(item.subtitles[0]?.id || '');
  const [activeAudioId, setActiveAudioId] = useState<string>(item.audioTracks[0]?.id || '');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState('');

  const selectedSub = item.subtitles.find((s) => s.id === activeSubId) || item.subtitles[0];
  const ffmpegPreview = buildFfmpegCommand(transcode, item.filePath);

  function copyCommand() {
    navigator.clipboard?.writeText(ffmpegPreview);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  }

  function refreshTmdb() {
    setScraping(true);
    setTimeout(() => {
      setScraping(false);
      setRefreshMessage(`TMDB #${item.tmdbId} metadata verified.`);
      setTimeout(() => setRefreshMessage(''), 2400);
    }, 400);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#2D3442] bg-[#0F1217]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#20252F] p-5">
          <div>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              <span className="capitalize">{item.type}</span>
              <span className="mx-2 text-[#475569]">·</span>
              <span>{item.year}</span>
              <span className="mx-2 text-[#475569]">·</span>
              <span>{item.runtime}</span>
              <span className="mx-2 text-[#475569]">·</span>
              <span className="font-mono">TMDB {item.tmdbId}</span>
            </p>
            <h2
              id="media-modal-title"
              className="mt-1 font-display text-2xl font-semibold text-[#F1F5F9]"
            >
              {item.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close detail dialog"
            className="rounded-lg p-2 text-[#94A3B8] hover:bg-[#1A2029] hover:text-[#F1F5F9]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Top split */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_1fr]">
            <MediaPoster item={item} aspect={item.type === 'music' ? 'square' : 'poster'} />

            <div className="flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-[#CBD5E1]">{item.overview}</p>
                <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-[#94A3B8]">
                  <span>
                    Creator: <strong className="font-medium text-[#F1F5F9]">{item.directorOrArtist}</strong>
                  </span>
                  <span>
                    Format: <strong className="font-mono font-medium text-[#F1F5F9]">{item.quality}</strong>
                  </span>
                  <span>
                    Codec: <strong className="font-mono font-medium text-[#F1F5F9]">{item.videoCodec}</strong>
                  </span>
                  <span>
                    File: <strong className="font-mono font-medium tabular-nums text-[#F1F5F9]">{item.fileSizeGb.toFixed(1)} GB {item.container}</strong>
                  </span>
                </div>
                <p className="rounded-lg border border-[#20252F] bg-[#141820] px-3 py-2 font-mono text-xs text-[#94A3B8] break-all">
                  {item.filePath}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => onPlay(item)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93B] px-4 py-2 text-xs font-medium text-[#0B0D10] transition-colors hover:bg-[#F0B950] whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {item.watchedProgress > 0 && item.watchedProgress < 100
                    ? `Resume (${item.watchedProgress}%)`
                    : 'Play'}
                </button>

                <button
                  onClick={() => onToggleMonitored(item.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#2D3442] bg-[#171B22] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:bg-[#202631] whitespace-nowrap"
                >
                  {item.monitored ? 'Monitored' : 'Unmonitored'}
                </button>

                <button
                  onClick={refreshTmdb}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#2D3442] bg-[#171B22] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631] whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${scraping ? 'animate-spin' : ''}`} />
                  Refresh TMDB
                </button>

                <button
                  onClick={() => {
                    onDelete(item.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#2D3442] bg-transparent px-3.5 py-2 text-xs font-medium text-[#F87171] hover:bg-[#F87171]/10 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>

                {refreshMessage && (
                  <span className="text-xs text-[#34D399]">{refreshMessage}</span>
                )}
              </div>
            </div>
          </div>

          {/* Audio tracks */}
          <div className="border-t border-[#20252F] pt-5">
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Audio streams</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.audioTracks.map((track) => (
                <button
                  key={track.id}
                  onClick={() => setActiveAudioId(track.id)}
                  className={`rounded-lg border px-3 py-2 text-xs transition-colors ${
                    activeAudioId === track.id
                      ? 'border-[#E5A93B] bg-[#E5A93B]/10 text-[#F1F5F9]'
                      : 'border-[#20252F] bg-[#141820] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {track.language} · <span className="font-mono">{track.codec} {track.channels}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Subtitles extraction inspector */}
          {item.type !== 'music' && (
            <div className="border-t border-[#20252F] pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
                  <Subtitles className="h-4 w-4 text-[#94A3B8]" />
                  Subtitle extraction
                </h3>
                <span className="text-xs text-[#64748B]">
                  ffprobe embedded stream inspector
                </span>
              </div>

              {item.subtitles.length === 0 ? (
                <p className="text-xs text-[#64748B]">No subtitle streams found in container.</p>
              ) : (
                <div className="divide-y divide-[#20252F] rounded-lg border border-[#20252F] bg-[#141820]">
                  {item.subtitles.map((sub, index) => (
                    <div
                      key={sub.id}
                      onClick={() => setActiveSubId(sub.id)}
                      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs cursor-pointer transition-colors ${
                        activeSubId === sub.id ? 'bg-[#1B202A]' : 'hover:bg-[#171C25]'
                      }`}
                    >
                      <div>
                        <p className="font-medium text-[#F1F5F9]">
                          {sub.language}
                          <span className="ml-2 font-mono font-normal text-[#94A3B8]">
                            {sub.codec} · {sub.source}
                          </span>
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                          {sub.sampleCue}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {sub.extracted ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadTextFile(
                                `${item.title.toLowerCase().replaceAll(' ', '_')}.${sub.code}.vtt`,
                                `WEBVTT\n\n${sub.sampleCue}\n`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#2D3442] bg-[#111419] px-2.5 py-1.5 text-xs font-medium text-[#34D399] hover:bg-[#1B202A]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            WebVTT ready
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onExtractSubtitle(item.id, sub.id);
                            }}
                            className="rounded-md bg-[#E5A93B] px-2.5 py-1.5 text-xs font-medium text-[#0B0D10] hover:bg-[#F0B950]"
                          >
                            Extract stream #{index}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedSub && (
                <pre className="overflow-x-auto rounded-lg border border-[#20252F] bg-[#0B0D10] p-3 font-mono text-[11px] leading-relaxed text-[#94A3B8]">
                  {buildSubtitleExtractCommand(item.filePath, Math.max(0, item.subtitles.indexOf(selectedSub)))}
                </pre>
              )}
            </div>
          )}

          {/* Transcode command preview */}
          <div className="border-t border-[#20252F] pt-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#F1F5F9]">
                Playback transcode command ({transcode.backend.toUpperCase()})
              </h3>
              <button
                onClick={copyCommand}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2D3442] bg-[#171B22] px-2.5 py-1.5 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631]"
              >
                {copiedCmd ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCmd ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-[#20252F] bg-[#0B0D10] p-3.5 font-mono text-[11px] leading-relaxed text-[#CBD5E1]">
              {ffmpegPreview}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
