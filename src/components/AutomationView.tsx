import {
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DISCOVER_CATALOG } from '../data/seedData';
import {
  AcquisitionItem,
  DownloadClientConfig,
  IndexerConfig,
  MediaType,
} from '../types/vesper';

interface AutomationViewProps {
  queue: AcquisitionItem[];
  indexers: IndexerConfig[];
  clients: DownloadClientConfig[];
  onAddRequest: (item: AcquisitionItem) => void;
  onTogglePause: (id: string) => void;
  onRemoveQueueItem: (id: string) => void;
  onClearCompleted: () => void;
  onToggleIndexer: (id: string) => void;
  onToggleClient: (id: string) => void;
}

export function AutomationView({
  queue,
  indexers,
  clients,
  onAddRequest,
  onTogglePause,
  onRemoveQueueItem,
  onClearCompleted,
  onToggleIndexer,
  onToggleClient,
}: AutomationViewProps) {
  const [tab, setTab] = useState<'queue' | 'discover' | 'providers'>('queue');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MediaType>('all');
  const [customTitle, setCustomTitle] = useState('');
  const [customType, setCustomType] = useState<MediaType>('movie');
  const [customProfile, setCustomProfile] =
    useState<AcquisitionItem['qualityProfile']>('Remux 2160p');

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queue.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.releaseTitle.toLowerCase().includes(q) ||
        item.indexer.toLowerCase().includes(q)
      );
    });
  }, [queue, search, typeFilter]);

  const filteredDiscover = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DISCOVER_CATALOG.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.overview.toLowerCase().includes(q)
      );
    });
  }, [search, typeFilter]);

  function queueCustomRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!customTitle.trim()) return;
    onAddRequest({
      id: `acq-${Date.now()}`,
      title: customTitle.trim(),
      type: customType,
      year: 2026,
      qualityProfile: customProfile,
      status: 'searching',
      progress: 0,
      sizeGb: customType === 'music' ? 0.8 : customProfile.includes('2160p') ? 32.0 : 9.6,
      speedMbps: 0,
      indexer: indexers.find((i) => i.enabled)?.name || 'Auto-search',
      client: clients.find((c) => c.enabled)?.name || 'Unassigned',
      monitored: true,
      releaseTitle: `Searching enabled indexers for ${customProfile}...`,
      eta: 'Searching',
    });
    setCustomTitle('');
    setTab('queue');
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation & filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex rounded-lg border border-[#20252F] bg-[#111419] p-1 w-fit">
          {(
            [
              ['queue', 'Queue & monitored'],
              ['discover', 'Search & request'],
              ['providers', 'Indexers & clients'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === key
                  ? 'bg-[#20252F] text-[#F1F5F9]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab !== 'providers' && (
            <>
              <div className="relative min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter movies, series, music..."
                  className="w-full rounded-lg border border-[#20252F] bg-[#111419] py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#E5A93B] focus:outline-none"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                aria-label="Filter media type"
                className="rounded-lg border border-[#20252F] bg-[#111419] px-3 py-2 text-xs text-[#F1F5F9]"
              >
                <option value="all">All types</option>
                <option value="movie">Movies (Radarr)</option>
                <option value="series">Series (Sonarr)</option>
                <option value="music">Music (Lidarr)</option>
              </select>
            </>
          )}

          {tab === 'queue' && queue.some((q) => q.status === 'completed') && (
            <button
              onClick={onClearCompleted}
              className="rounded-lg border border-[#2D3442] bg-[#171B22] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631] whitespace-nowrap"
            >
              Clear completed
            </button>
          )}
        </div>
      </div>

      {/* Queue tab */}
      {tab === 'queue' && (
        <div className="space-y-6">
          <form
            onSubmit={queueCustomRequest}
            className="grid grid-cols-1 gap-3 rounded-xl border border-[#20252F] bg-[#111419] p-4 sm:grid-cols-[1fr_140px_160px_auto]"
          >
            <input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Monitor & auto-grab title (movie, series, or album)"
              className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B]"
            />
            <select
              value={customType}
              onChange={(e) => setCustomType(e.target.value as MediaType)}
              className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-xs text-[#F1F5F9]"
            >
              <option value="movie">Movie</option>
              <option value="series">Series</option>
              <option value="music">Music</option>
            </select>
            <select
              value={customProfile}
              onChange={(e) =>
                setCustomProfile(e.target.value as AcquisitionItem['qualityProfile'])
              }
              className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-xs text-[#F1F5F9]"
            >
              <option value="Remux 2160p">Remux 2160p</option>
              <option value="WEB-DL 1080p">WEB-DL 1080p</option>
              <option value="Bluray 1080p">Bluray 1080p</option>
              <option value="FLAC Lossless">FLAC Lossless</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E5A93B] px-4 py-2 text-xs font-medium text-[#0B0D10] hover:bg-[#F0B950] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Monitor
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-[#20252F] bg-[#111419]">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#20252F] text-xs font-medium text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3">Title & release</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Profile</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#20252F]">
                {filteredQueue.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#64748B]">
                      Queue is empty for the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredQueue.map((item) => (
                    <tr key={item.id} className="hover:bg-[#161A22]">
                      <td className="px-4 py-3 max-w-[340px]">
                        <p className="truncate font-medium text-[#F1F5F9]">{item.title}</p>
                        <p className="truncate font-mono text-[11px] text-[#64748B]">
                          {item.releaseTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3 capitalize text-xs text-[#94A3B8]">{item.type}</td>
                      <td className="px-4 py-3 text-xs text-[#CBD5E1]">{item.qualityProfile}</td>
                      <td className="px-4 py-3 min-w-[140px]">
                        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#94A3B8]">
                          <span>{item.progress}%</span>
                          <span>{item.eta}</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1E232E]">
                          <div
                            className={`h-full rounded-full ${
                              item.status === 'completed' ? 'bg-[#34D399]' : 'bg-[#E5A93B]'
                            }`}
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-[#CBD5E1]">
                        {item.status}
                        <span className="block text-[11px] text-[#64748B]">{item.client}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {(item.status === 'downloading' || item.status === 'paused') && (
                            <button
                              onClick={() => onTogglePause(item.id)}
                              aria-label={item.status === 'paused' ? 'Resume transfer' : 'Pause transfer'}
                              className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#202631] hover:text-[#F1F5F9]"
                            >
                              {item.status === 'paused' ? (
                                <Play className="h-4 w-4" />
                              ) : (
                                <Pause className="h-4 w-4" />
                              )}
                            </button>
                          )}
                          <button
                            onClick={() => onRemoveQueueItem(item.id)}
                            aria-label="Remove item"
                            className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#F87171]/15 hover:text-[#F87171]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Discover tab */}
      {tab === 'discover' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDiscover.map((item) => {
            const alreadyQueued = queue.some(
              (q) => q.title.toLowerCase() === item.title.toLowerCase()
            );
            return (
              <div
                key={item.tmdbId}
                className="flex flex-col justify-between rounded-xl border border-[#20252F] bg-[#111419] p-5"
              >
                <div className="space-y-2">
                  <p className="text-xs text-[#94A3B8] tabular-nums">
                    <span className="capitalize">{item.type}</span>
                    <span className="mx-1.5 text-[#475569]">·</span>
                    <span>{item.year}</span>
                    <span className="mx-1.5 text-[#475569]">·</span>
                    <span>TMDB {item.rating.toFixed(1)}</span>
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#94A3B8]">{item.overview}</p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#20252F] pt-3.5">
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {item.qualitySuggestion}
                  </span>
                  <button
                    disabled={alreadyQueued}
                    onClick={() =>
                      onAddRequest({
                        id: `acq-${Date.now()}-${item.tmdbId}`,
                        title: item.title,
                        type: item.type,
                        year: item.year,
                        qualityProfile: item.qualitySuggestion,
                        status: 'searching',
                        progress: 0,
                        sizeGb: item.type === 'music' ? 0.9 : 24.5,
                        speedMbps: 0,
                        indexer: indexers.find((i) => i.enabled)?.name || 'Auto-search',
                        client: clients.find((c) => c.enabled)?.name || 'qBittorrent',
                        monitored: true,
                        releaseTitle: `Queued TMDB #${item.tmdbId} auto-search`,
                        eta: 'Searching',
                      })
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      alreadyQueued
                        ? 'bg-[#1C212B] text-[#64748B] cursor-default'
                        : 'bg-[#E5A93B] text-[#0B0D10] hover:bg-[#F0B950]'
                    }`}
                  >
                    {alreadyQueued ? 'Monitored' : 'Request & grab'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Providers tab */}
      {tab === 'providers' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-4">
            <div className="border-b border-[#20252F] pb-3">
              <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">Indexers</h3>
              <p className="text-xs text-[#94A3B8]">
                Unified Torznab and Newznab feeds across movies, series, and music.
              </p>
            </div>
            <div className="divide-y divide-[#20252F]">
              {indexers.map((idx) => (
                <div key={idx.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F1F5F9]">
                      {idx.name}
                      <span className="ml-2 text-xs font-normal text-[#64748B]">
                        {idx.protocol} · P{idx.priority}
                      </span>
                    </p>
                    <p className="truncate font-mono text-[11px] text-[#64748B]">{idx.url}</p>
                    <p className="text-[11px] text-[#94A3B8]">{idx.categories}</p>
                  </div>
                  <button
                    onClick={() => onToggleIndexer(idx.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      idx.enabled
                        ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                        : 'border-[#2D3442] bg-[#171B22] text-[#94A3B8]'
                    }`}
                  >
                    {idx.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-4">
            <div className="border-b border-[#20252F] pb-3">
              <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                Download clients
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Automated handoff and atomic hardlink import paths.
              </p>
            </div>
            <div className="divide-y divide-[#20252F]">
              {clients.map((cli) => (
                <div key={cli.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-[#F1F5F9]">
                      {cli.name}
                      <span className="ml-2 text-xs font-normal text-[#64748B]">{cli.type}</span>
                    </p>
                    <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {cli.host}:{cli.port} · category: {cli.category}
                    </p>
                  </div>
                  <button
                    onClick={() => onToggleClient(cli.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      cli.enabled
                        ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                        : 'border-[#2D3442] bg-[#171B22] text-[#94A3B8]'
                    }`}
                  >
                    {cli.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
