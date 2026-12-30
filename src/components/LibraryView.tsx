import {
  Grid2X2,
  List,
  Play,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { MediaItem, MediaType, TmdbSearchResult } from '../types/vesper';
import { MediaPoster } from './MediaPoster';

interface LibraryViewProps {
  media: MediaItem[];
  onSelectMedia: (item: MediaItem) => void;
  onPlayMedia: (item: MediaItem) => void;
  onAddMedia: (item: MediaItem) => void;
}

export function LibraryView({ media, onSelectMedia, onPlayMedia, onAddMedia }: LibraryViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MediaType>('all');
  const [sortBy, setSortBy] = useState<'added' | 'title' | 'year' | 'rating'>('added');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [addOpen, setAddOpen] = useState(false);

  // Add media form state
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<MediaType>('movie');
  const [newYear, setNewYear] = useState('2026');
  const [newTmdbId, setNewTmdbId] = useState('');
  const [newDirector, setNewDirector] = useState('');
  const [newQuality, setNewQuality] = useState<MediaItem['quality']>('2160p HDR10');
  const [newOverview, setNewOverview] = useState('');
  const [newPosterUrl, setNewPosterUrl] = useState<string | undefined>(undefined);
  const [newBackdropUrl, setNewBackdropUrl] = useState<string | undefined>(undefined);
  const [scraping, setScraping] = useState(false);
  const [tmdbResults, setTmdbResults] = useState<TmdbSearchResult[]>([]);
  const [tmdbNotice, setTmdbNotice] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = media.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.directorOrArtist.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        item.tmdbId.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'year') return b.year - a.year;
      if (sortBy === 'rating') return b.rating - a.rating;
      return b.addedAt.localeCompare(a.addedAt);
    });
  }, [media, search, typeFilter, sortBy]);

  async function handleScrapeTmdb() {
    if (!newTitle.trim()) return;
    setScraping(true);
    setTmdbNotice('');
    setTmdbResults([]);
    try {
      const q = encodeURIComponent(newTitle.trim());
      const typeParam = newType === 'music' ? 'multi' : newType;
      const res = await fetch(`/api/tmdb/search?q=${q}&type=${typeParam}`);
      const data = (await res.json()) as {
        configured?: boolean;
        error?: string;
        results?: TmdbSearchResult[];
      };

      if (data.configured && Array.isArray(data.results) && data.results.length > 0) {
        setTmdbResults(data.results);
        setTmdbNotice(`Found ${data.results.length} live TMDB matches — select one to autofill.`);
      } else if (data.configured === false) {
        setNewTmdbId(newTmdbId || String(800000 + Math.floor(Math.random() * 190000)));
        if (!newDirector) setNewDirector(newType === 'music' ? 'Studio Ensemble' : 'Martin Halvorsen');
        if (!newOverview) {
          setNewOverview(
            `Metadata prepared for ${newTitle.trim()} (${newYear}). Set TMDB_API_KEY in server secrets for live poster & overview fetching.`
          );
        }
        setTmdbNotice('TMDB_API_KEY is not configured yet — filled offline template.');
      } else {
        setTmdbNotice(data.error || 'No TMDB matches found for that title.');
      }
    } catch {
      setTmdbNotice('Search proxy unavailable — you can still add the entry manually.');
    } finally {
      setScraping(false);
    }
  }

  function applyTmdbResult(result: TmdbSearchResult) {
    setNewTitle(result.title);
    setNewType(result.type);
    setNewYear(String(result.year));
    setNewTmdbId(result.tmdbId);
    setNewOverview(result.overview);
    setNewPosterUrl(result.posterUrl);
    setNewBackdropUrl(result.backdropUrl);
    setTmdbResults([]);
    setTmdbNotice(`Loaded TMDB #${result.tmdbId} (${result.title}).`);
  }

  function handleSubmitAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const cleanTitle = newTitle.trim();
    const yearNum = Number.parseInt(newYear, 10) || 2026;
    const item: MediaItem = {
      id: `med-${Date.now()}`,
      tmdbId: newTmdbId || String(810000 + Math.floor(Math.random() * 90000)),
      title: cleanTitle,
      type: newType,
      year: yearNum,
      runtime: newType === 'series' ? '8 episodes' : newType === 'music' ? '44m 10s' : '1h 58m',
      quality: newType === 'music' ? 'FLAC 24-bit' : newQuality,
      videoCodec: newType === 'music' ? 'PCM 96kHz' : newQuality.includes('2160p') ? 'HEVC 10-bit' : 'H.264 High',
      fileSizeGb: newType === 'music' ? 1.2 : newQuality.includes('2160p') ? 28.6 : 12.4,
      container: newType === 'music' ? 'FLAC' : 'MKV',
      rating: 8.0,
      genres: newType === 'music' ? ['Ambient'] : ['Drama'],
      directorOrArtist: newDirector.trim() || 'Unknown Creator',
      overview:
        newOverview.trim() ||
        `Added directly to Vesper library and scheduled for TMDB artwork and subtitle scan.`,
      addedAt: new Date().toISOString().slice(0, 10),
      monitored: true,
      watchedProgress: 0,
      filePath:
        newType === 'movie'
          ? `/media/movies/${cleanTitle} (${yearNum})/${cleanTitle.replaceAll(' ', '.')}.mkv`
          : newType === 'series'
          ? `/media/series/${cleanTitle}/Season 01/`
          : `/media/music/${cleanTitle}/`,
      accentTint: '#232B38',
      imageUrl: newPosterUrl,
      backdropUrl: newBackdropUrl,
      subtitles:
        newType === 'music'
          ? []
          : [
              {
                id: `sub-${Date.now()}`,
                language: 'English',
                code: 'en',
                codec: 'SRT',
                source: 'Embedded',
                extracted: false,
                sampleCue: '00:01:12.000 --> 00:01:14.800  Embedded subtitle stream detected by ffprobe.',
              },
            ],
      audioTracks: [
        {
          id: `aud-${Date.now()}`,
          language: newType === 'music' ? 'Stereo' : 'English',
          codec: newType === 'music' ? 'FLAC 24/96' : 'EAC3',
          channels: newType === 'music' ? '2.0' : '5.1',
          default: true,
        },
      ],
    };

    onAddMedia(item);
    setNewTitle('');
    setNewTmdbId('');
    setNewDirector('');
    setNewOverview('');
    setNewPosterUrl(undefined);
    setNewBackdropUrl(undefined);
    setTmdbResults([]);
    setTmdbNotice('');
    setAddOpen(false);
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#20252F] bg-[#111419] p-1">
            {(['all', 'movie', 'series', 'music'] as const).map((tab) => {
              const label =
                tab === 'all' ? 'All' : tab === 'movie' ? 'Movies' : tab === 'series' ? 'Series' : 'Music';
              return (
                <button
                  key={tab}
                  onClick={() => setTypeFilter(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === tab
                      ? 'bg-[#20252F] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[220px] flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, genres, TMDB ID..."
              className="w-full rounded-lg border border-[#20252F] bg-[#111419] py-2 pl-9 pr-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#E5A93B] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort library"
            className="rounded-lg border border-[#20252F] bg-[#111419] px-3 py-2 text-xs font-medium text-[#F1F5F9] focus:border-[#E5A93B] focus:outline-none"
          >
            <option value="added">Recently added</option>
            <option value="title">Title A–Z</option>
            <option value="year">Release year</option>
            <option value="rating">TMDB rating</option>
          </select>

          <div className="inline-flex rounded-lg border border-[#20252F] bg-[#111419] p-1">
            <button
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 transition-colors ${
                layout === 'grid' ? 'bg-[#20252F] text-[#F1F5F9]' : 'text-[#64748B] hover:text-[#F1F5F9]'
              }`}
            >
              <Grid2X2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setLayout('list')}
              aria-label="List view"
              className={`rounded-md p-1.5 transition-colors ${
                layout === 'list' ? 'bg-[#20252F] text-[#F1F5F9]' : 'text-[#64748B] hover:text-[#F1F5F9]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93B] px-3.5 py-2 text-xs font-medium text-[#0B0D10] transition-colors hover:bg-[#F0B950] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add title
          </button>
        </div>
      </div>

      {/* Add Title inline panel */}
      {addOpen && (
        <form
          onSubmit={handleSubmitAdd}
          className="rounded-xl border border-[#2D3442] bg-[#111419] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#20252F] pb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                Add media & scrape TMDB metadata
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Creates a library entry and prepares ffprobe subtitle extraction.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#1C212B] hover:text-[#F1F5F9]"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Title</label>
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Northern Approach"
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Media type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as MediaType)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9]"
              >
                <option value="movie">Movie</option>
                <option value="series">Series</option>
                <option value="music">Music album</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Year</label>
              <input
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">TMDB ID</label>
              <input
                value={newTmdbId}
                onChange={(e) => setNewTmdbId(e.target.value)}
                placeholder="Auto-filled on scrape"
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-[#F1F5F9] placeholder-[#64748B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Director / Artist</label>
              <input
                value={newDirector}
                onChange={(e) => setNewDirector(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Quality</label>
              <select
                value={newQuality}
                onChange={(e) => setNewQuality(e.target.value as MediaItem['quality'])}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9]"
              >
                <option value="2160p Remux">2160p Remux</option>
                <option value="2160p HDR10">2160p HDR10</option>
                <option value="1080p BluRay">1080p BluRay</option>
                <option value="1080p WEB-DL">1080p WEB-DL</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleScrapeTmdb}
                disabled={scraping || !newTitle.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#2D3442] bg-[#171B22] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#1E242E] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${scraping ? 'animate-spin' : ''}`} />
                Search TMDB
              </button>
            </div>
          </div>

          {tmdbNotice && (
            <p className="text-xs text-[#94A3B8]">{tmdbNotice}</p>
          )}

          {tmdbResults.length > 0 && (
            <div className="grid grid-cols-1 gap-3 border-t border-[#20252F] pt-3 sm:grid-cols-2 lg:grid-cols-4">
              {tmdbResults.map((res) => (
                <button
                  key={`${res.type}-${res.tmdbId}`}
                  type="button"
                  onClick={() => applyTmdbResult(res)}
                  className="flex gap-3 rounded-lg border border-[#20252F] bg-[#0B0D10] p-2.5 text-left transition-colors hover:border-[#E5A93B]"
                >
                  {res.posterUrl ? (
                    <img
                      src={res.posterUrl}
                      alt={res.title}
                      referrerPolicy="no-referrer"
                      className="h-16 w-11 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <div className="h-16 w-11 shrink-0 rounded bg-[#171B22]" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#F1F5F9]">{res.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8] tabular-nums">
                      {res.year} · {res.type} · {res.rating.toFixed(1)}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#64748B]">{res.overview}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#E5A93B] px-4 py-2 text-xs font-medium text-[#0B0D10] hover:bg-[#F0B950]"
            >
              Save to library
            </button>
          </div>
        </form>
      )}

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#20252F] bg-[#111419] p-12 text-center">
          <p className="font-display text-lg font-medium text-[#F1F5F9]">No matching titles</p>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Adjust your filter or add a new item to the catalog.
          </p>
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {filtered.map((item) => (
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
                  {item.year} · {item.quality} · TMDB {item.rating.toFixed(1)}
                </p>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#20252F] bg-[#111419]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#20252F] text-xs font-medium text-[#94A3B8]">
              <tr>
                <th className="w-12 px-4 py-3" aria-label="Play" />
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Quality</th>
                <th className="px-4 py-3">Subtitles</th>
                <th className="px-4 py-3 text-right">Size</th>
                <th className="px-4 py-3 text-right">TMDB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#20252F]">
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => onSelectMedia(item)}
                  className="cursor-pointer transition-colors hover:bg-[#171B22]"
                >
                  <td className="px-4 py-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayMedia(item);
                      }}
                      aria-label={`Play ${item.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E5A93B]/15 text-[#E5A93B] transition-colors hover:bg-[#E5A93B] hover:text-[#0B0D10]"
                    >
                      <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                    </button>
                  </td>
                  <td className="px-4 py-3 font-medium text-[#F1F5F9]">{item.title}</td>
                  <td className="px-4 py-3 capitalize text-[#94A3B8]">{item.type}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#94A3B8]">
                    {item.year}
                  </td>
                  <td className="px-4 py-3 text-[#CBD5E1]">{item.quality}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#94A3B8]">
                    {item.subtitles.length > 0
                      ? `${item.subtitles.filter((s) => s.extracted).length}/${item.subtitles.length} extracted`
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#CBD5E1]">
                    {item.fileSizeGb.toFixed(1)} GB
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#E5A93B]">
                    {item.rating.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
