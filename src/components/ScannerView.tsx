import {
  Check,
  FolderPlus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { LibraryFolder, MediaType, UnmatchedFile } from '../types/vesper';

interface ScannerViewProps {
  folders: LibraryFolder[];
  unmatched: UnmatchedFile[];
  onAddFolder: (folder: LibraryFolder) => void;
  onRemoveFolder: (id: string) => void;
  onToggleFolderOption: (
    id: string,
    key: 'autoScan' | 'scrapeTmdb' | 'extractSubtitles'
  ) => void;
  onScanAll: () => void;
  onMatchUnmatched: (file: UnmatchedFile) => void;
  onDismissUnmatched: (id: string) => void;
}

export function ScannerView({
  folders,
  unmatched,
  onAddFolder,
  onRemoveFolder,
  onToggleFolderOption,
  onScanAll,
  onMatchUnmatched,
  onDismissUnmatched,
}: ScannerViewProps) {
  const [scanning, setScanning] = useState(false);
  const [label, setLabel] = useState('');
  const [path, setPath] = useState('');
  const [type, setType] = useState<MediaType>('movie');
  const [lastFeedback, setLastFeedback] = useState('');

  function triggerScan() {
    setScanning(true);
    setLastFeedback('');
    window.setTimeout(() => {
      onScanAll();
      setScanning(false);
      setLastFeedback(`Scanned ${folders.length} folders successfully.`);
      window.setTimeout(() => setLastFeedback(''), 3000);
    }, 650);
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!label.trim() || !path.trim()) return;
    onAddFolder({
      id: `fld-${Date.now()}`,
      label: label.trim(),
      path: path.trim(),
      type,
      autoScan: true,
      scrapeTmdb: type !== 'music',
      extractSubtitles: type !== 'music',
      itemCount: 0,
      lastScanned: 'Pending',
    });
    setLabel('');
    setPath('');
  }

  return (
    <div className="space-y-6">
      {/* Header action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">
            Watched library folders
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Filesystem paths monitored by Vesper's Rust watcher (`notify` crate) for live indexing and TMDB matching.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {lastFeedback && <span className="text-xs text-[#34D399]">{lastFeedback}</span>}
          <button
            onClick={triggerScan}
            disabled={scanning}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93B] px-4 py-2 text-xs font-medium text-[#0B0D10] hover:bg-[#F0B950] disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'Scanning...' : 'Scan all folders'}
          </button>
        </div>
      </div>

      {/* Add watched folder form */}
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-xl border border-[#20252F] bg-[#111419] p-4 sm:grid-cols-[180px_1fr_140px_auto]"
      >
        <input
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Label (e.g. 4K Remux)"
          className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B]"
        />
        <input
          required
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="/mnt/storage/movies-uhd"
          className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9] placeholder-[#64748B]"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as MediaType)}
          className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-xs text-[#F1F5F9]"
        >
          <option value="movie">Movies</option>
          <option value="series">Series</option>
          <option value="music">Music</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2D3442] bg-[#171B22] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631] whitespace-nowrap"
        >
          <FolderPlus className="h-4 w-4" />
          Add folder
        </button>
      </form>

      {/* Folder table */}
      <div className="overflow-x-auto rounded-xl border border-[#20252F] bg-[#111419]">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-[#20252F] text-xs font-medium text-[#94A3B8]">
            <tr>
              <th className="px-4 py-3">Library</th>
              <th className="px-4 py-3">Path</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Automation</th>
              <th className="px-4 py-3">Last scanned</th>
              <th className="px-4 py-3 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#20252F]">
            {folders.map((folder) => (
              <tr key={folder.id} className="hover:bg-[#161A22]">
                <td className="px-4 py-3">
                  <p className="font-medium text-[#F1F5F9]">{folder.label}</p>
                  <p className="text-xs capitalize text-[#64748B]">{folder.type}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1]">{folder.path}</td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#94A3B8]">
                  {folder.itemCount}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {(
                      [
                        ['autoScan', 'Watch'],
                        ['scrapeTmdb', 'TMDB'],
                        ['extractSubtitles', 'Subtitles'],
                      ] as const
                    ).map(([key, text]) => (
                      <button
                        key={key}
                        onClick={() => onToggleFolderOption(folder.id, key)}
                        className={`rounded-md border px-2 py-1 font-medium transition-colors ${
                          folder[key]
                            ? 'border-[#E5A93B]/40 bg-[#E5A93B]/10 text-[#E5A93B]'
                            : 'border-[#20252F] bg-[#0B0D10] text-[#64748B]'
                        }`}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#64748B]">
                  {folder.lastScanned}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onRemoveFolder(folder.id)}
                    aria-label={`Remove ${folder.label}`}
                    className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#F87171]/15 hover:text-[#F87171]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Unmatched files */}
      <section className="space-y-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
            Unmatched files pending review
          </h3>
          <p className="text-xs text-[#94A3B8]">
            Confirm suggested TMDB matches to import files directly into your catalog.
          </p>
        </div>

        {unmatched.length === 0 ? (
          <div className="rounded-xl border border-[#20252F] bg-[#111419] px-5 py-8 text-center text-sm text-[#64748B]">
            All discovered media files are matched and indexed.
          </div>
        ) : (
          <div className="divide-y divide-[#20252F] rounded-xl border border-[#20252F] bg-[#111419]">
            {unmatched.map((file) => (
              <div
                key={file.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs text-[#F1F5F9]">{file.fileName}</p>
                  <p className="mt-1 text-xs text-[#94A3B8] tabular-nums">
                    Suggested: <span className="font-medium text-[#CBD5E1]">{file.suggestedTitle}</span> ({file.suggestedYear}) · TMDB {file.suggestedTmdbId} · {file.sizeGb.toFixed(1)} GB
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onMatchUnmatched(file)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93B] px-3 py-1.5 text-xs font-medium text-[#0B0D10] hover:bg-[#F0B950] whitespace-nowrap"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Match & import
                  </button>
                  <button
                    onClick={() => onDismissUnmatched(file.id)}
                    className="rounded-lg border border-[#2D3442] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] whitespace-nowrap"
                  >
                    Ignore
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
