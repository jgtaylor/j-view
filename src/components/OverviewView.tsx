import { ArrowRight, Play, SlidersHorizontal, Subtitles } from 'lucide-react';
import { HERO_BACKDROP } from '../data/seedData';
import {
  AcquisitionItem,
  ActiveView,
  MediaItem,
  ServerConfig,
  TranscodeConfig,
} from '../types/vesper';
import { MediaPoster } from './MediaPoster';

interface OverviewViewProps {
  media: MediaItem[];
  acquisition: AcquisitionItem[];
  transcode: TranscodeConfig;
  serverConfig: ServerConfig;
  onSelectMedia: (item: MediaItem) => void;
  onPlayMedia: (item: MediaItem) => void;
  onNavigate: (view: ActiveView) => void;
}

export function OverviewView({
  media,
  acquisition,
  transcode,
  serverConfig,
  onSelectMedia,
  onPlayMedia,
  onNavigate,
}: OverviewViewProps) {
  const featured = media[0];
  const movieCount = media.filter((m) => m.type === 'movie').length;
  const seriesCount = media.filter((m) => m.type === 'series').length;
  const musicCount = media.filter((m) => m.type === 'music').length;
  const totalSizeGb = media.reduce((sum, m) => sum + m.fileSizeGb, 0);
  const activeDownloads = acquisition.filter(
    (a) => a.status === 'downloading' || a.status === 'queued'
  );
  const continueWatching = media.filter(
    (m) => m.watchedProgress > 0 && m.watchedProgress < 100
  );
  const collections = [
    {
      id: 'col-hdr',
      title: '4K HDR Showcase',
      subtitle: `${media.filter((m) => m.quality.includes('2160p')).length} titles`,
      items: media.filter((m) => m.quality.includes('2160p')),
    },
    {
      id: 'col-noir',
      title: 'Noir & Mystery',
      subtitle: `${media.filter((m) => m.genres.some((g) => g === 'Mystery' || g === 'Noir' || g === 'Thriller')).length} titles`,
      items: media.filter((m) =>
        m.genres.some((g) => g === 'Mystery' || g === 'Noir' || g === 'Thriller')
      ),
    },
    {
      id: 'col-series',
      title: 'Prestige Series',
      subtitle: `${seriesCount} series`,
      items: media.filter((m) => m.type === 'series'),
    },
    {
      id: 'col-flac',
      title: 'Lossless Audio',
      subtitle: `${musicCount} albums`,
      items: media.filter((m) => m.type === 'music'),
    },
  ].filter((c) => c.items.length > 0);
  const recentMedia = media.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Featured cinematic backdrop */}
      {featured && (
        <section className="relative overflow-hidden rounded-xl border border-[#20252F] bg-[#111419]">
          <div className="relative h-[320px] w-full sm:h-[360px]">
            <img
              src={featured.backdropUrl || HERO_BACKDROP}
              alt={featured.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D10] via-[#0B0D10]/55 to-[#0B0D10]/15" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D10]/90 via-[#0B0D10]/45 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end gap-4 p-6 sm:p-8">
              <div className="max-w-xl space-y-2.5">
                <p className="text-xs text-[#CBD5E1]">
                  <span>Featured in library</span>
                  <span aria-hidden="true" className="mx-2 text-[#64748B]">·</span>
                  <span>{featured.year}</span>
                  <span aria-hidden="true" className="mx-2 text-[#64748B]">·</span>
                  <span>{featured.quality}</span>
                  <span aria-hidden="true" className="mx-2 text-[#64748B]">·</span>
                  <span>{featured.runtime}</span>
                </p>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F8FAFC] sm:text-4xl">
                  {featured.title}
                </h1>
                <p className="line-clamp-2 text-sm leading-relaxed text-[#CBD5E1]">
                  {featured.overview}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => onPlayMedia(featured)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93B] px-4 py-2.5 text-sm font-medium text-[#0B0D10] transition-colors hover:bg-[#F0B950] whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {featured.watchedProgress > 0 && featured.watchedProgress < 100
                    ? `Resume · ${featured.watchedProgress}%`
                    : 'Play now'}
                </button>
                <button
                  onClick={() => onSelectMedia(featured)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#333B4B] bg-[#111419]/85 px-4 py-2.5 text-sm font-medium text-[#F1F5F9] backdrop-blur-sm transition-colors hover:bg-[#171B22] whitespace-nowrap shrink-0"
                >
                  <Subtitles className="h-4 w-4 text-[#94A3B8]" />
                  Details & subtitles
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Flat 4-column summary strip separated by hairlines */}
      <section className="grid grid-cols-2 divide-y divide-[#20252F] rounded-xl border border-[#20252F] bg-[#111419] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-[#94A3B8]">Catalog</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
            {media.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {movieCount} movies · {seriesCount} series · {musicCount} albums
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#94A3B8]">Indexed storage</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
            {totalSizeGb.toFixed(1)} GB
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            TMDB synced every {serverConfig.tmdbScanIntervalMins} min
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#94A3B8]">Transcoding</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold uppercase text-[#F1F5F9]">
            {transcode.backend}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {transcode.targetCodec.toUpperCase()} · {transcode.maxBitrateMbps} Mbps cap
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#94A3B8]">Database & bind</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold capitalize text-[#F1F5F9]">
            {serverConfig.dbBackend === 'sqlite' ? 'SQLite3' : 'PostgreSQL'}
          </p>
          <p className="mt-1 text-xs font-mono text-[#64748B] tabular-nums">
            :{serverConfig.httpPort} · TLS {serverConfig.sslMode}
          </p>
        </div>
      </section>

      {/* Continue watching row */}
      {continueWatching.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#F1F5F9]">
              Continue watching
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">
              {continueWatching.length} in progress
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {continueWatching.slice(0, 3).map((item) => (
              <div
                key={`cw-${item.id}`}
                className="group relative overflow-hidden rounded-xl border border-[#20252F] bg-[#111419]"
              >
                <div className="relative h-36 w-full overflow-hidden bg-[#171B22]">
                  {item.backdropUrl || item.imageUrl ? (
                    <img
                      src={item.backdropUrl || item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{
                        background: `linear-gradient(135deg, ${item.accentTint} 0%, #101318 85%)`,
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D10]/90 via-[#0B0D10]/25 to-transparent" />
                  <button
                    onClick={() => onPlayMedia(item)}
                    aria-label={`Resume ${item.title}`}
                    className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E5A93B] text-[#0B0D10] shadow-lg transition-transform hover:scale-105 hover:bg-[#F0B950]"
                  >
                    <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                    <div
                      className="h-full bg-[#E5A93B]"
                      style={{ width: `${item.watchedProgress}%` }}
                    />
                  </div>
                </div>
                <button
                  onClick={() => onSelectMedia(item)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F1F5F9] group-hover:text-[#E5A93B]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {item.watchedProgress}% watched · {item.runtime}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#64748B]">
                    {item.quality.split(' ')[0]}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently added row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#F1F5F9]">
            Recently added
          </h2>
          <button
            onClick={() => onNavigate('library')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            Browse library
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {recentMedia.map((item) => (
            <div key={item.id} className="group text-left">
              <div className="relative">
                <button
                  onClick={() => onSelectMedia(item)}
                  className="block w-full text-left"
                  aria-label={`Open details for ${item.title}`}
                >
                  <MediaPoster item={item} aspect={item.type === 'music' ? 'square' : 'poster'} />
                </button>
                <button
                  onClick={() => onPlayMedia(item)}
                  aria-label={`Play ${item.title}`}
                  className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E5A93B] text-[#0B0D10] shadow-lg opacity-90 transition-all duration-150 hover:scale-105 hover:bg-[#F0B950] sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                </button>
              </div>
              <button
                onClick={() => onSelectMedia(item)}
                className="mt-2.5 block w-full space-y-0.5 text-left"
              >
                <p className="truncate text-sm font-medium text-[#F1F5F9] group-hover:text-[#E5A93B]">
                  {item.title}
                </p>
                <p className="truncate text-xs text-[#94A3B8] tabular-nums">
                  {item.year} · {item.type === 'music' ? 'FLAC' : item.quality.split(' ')[0]}
                </p>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Lower two-column split: Automation queue + Transcode profile */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#20252F] bg-[#111419] p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#20252F]">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              Active downloads
            </h2>
            <button
              onClick={() => onNavigate('automation')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
            >
              Manage queue
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeDownloads.length === 0 ? (
            <p className="py-8 text-sm text-[#64748B]">
              No active transfers. Search for releases in Automation to queue new media.
            </p>
          ) : (
            <div className="divide-y divide-[#20252F]">
              {activeDownloads.map((item) => (
                <div key={item.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F1F5F9]">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {item.qualityProfile} · {item.client} · {item.indexer}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-xs tabular-nums">
                      <p className="text-[#F1F5F9]">{item.progress}%</p>
                      <p className="text-[#64748B]">
                        {item.status === 'downloading' ? `${item.speedMbps} Mbps · ${item.eta}` : item.eta}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1C212B]">
                    <div
                      className="h-full rounded-full bg-[#E5A93B] transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#20252F] bg-[#111419] p-5">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#20252F]">
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
                Transcode pipeline
              </h2>
              <SlidersHorizontal className="h-4 w-4 text-[#64748B]" />
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#94A3B8]">Hardware</dt>
                <dd className="font-mono text-xs uppercase text-[#F1F5F9]">{transcode.backend}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#94A3B8]">Device</dt>
                <dd className="truncate font-mono text-xs text-[#F1F5F9]">
                  {transcode.backend === 'nvenc' ? `CUDA #${transcode.gpuIndex}` : transcode.devicePath}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#94A3B8]">Output codec</dt>
                <dd className="font-mono text-xs uppercase text-[#F1F5F9]">{transcode.targetCodec}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#94A3B8]">Tone mapping</dt>
                <dd className="font-mono text-xs text-[#F1F5F9]">{transcode.toneMapping}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#94A3B8]">Subtitles</dt>
                <dd className="font-mono text-xs text-[#F1F5F9]">
                  {transcode.subtitlePolicy === 'extract_webvtt'
                    ? 'Extract WebVTT'
                    : transcode.subtitlePolicy === 'prefer_external'
                    ? 'External SRT'
                    : 'Burn PGS'}
                </dd>
              </div>
            </dl>
          </div>

          <button
            onClick={() => onNavigate('transcoding')}
            className="mt-6 w-full rounded-lg border border-[#2D3442] bg-[#171B22] px-4 py-2 text-sm font-medium text-[#F1F5F9] transition-colors hover:bg-[#1E242E] whitespace-nowrap"
          >
            Configure hardware acceleration
          </button>
        </div>
      </section>

      {/* Curated collections shelf */}
      {collections.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#F1F5F9]">
              Collections
            </h2>
            <button
              onClick={() => onNavigate('library')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {collections.map((col) => {
              const cover = col.items[0];
              return (
                <button
                  key={col.id}
                  onClick={() => onSelectMedia(cover)}
                  className="group relative overflow-hidden rounded-xl border border-[#20252F] bg-[#111419] p-5 text-left transition-colors hover:border-[#2D3442]"
                >
                  <p className="text-xs text-[#94A3B8] tabular-nums">{col.subtitle}</p>
                  <p className="mt-1 font-display text-lg font-semibold text-[#F1F5F9] group-hover:text-[#E5A93B]">
                    {col.title}
                  </p>
                  <p className="mt-2 truncate text-xs text-[#64748B]">
                    {col.items.map((i) => i.title).join(' · ')}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
