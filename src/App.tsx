/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Activity,
  Cpu,
  Film,
  FolderArchive,
  FolderSearch,
  Home,
  Menu,
  Radar,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ActivityView } from './components/ActivityView';
import { AutomationView } from './components/AutomationView';
import { DeployConfigView } from './components/DeployConfigView';
import { LibraryView } from './components/LibraryView';
import { MediaDetailModal } from './components/MediaDetailModal';
import { MediaPlayerModal } from './components/MediaPlayerModal';
import { OverviewView } from './components/OverviewView';
import { ScannerView } from './components/ScannerView';
import { TranscodingView } from './components/TranscodingView';
import { UsersAuthView } from './components/UsersAuthView';
import {
  INITIAL_ACQUISITION,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_AUTH,
  INITIAL_CLIENTS,
  INITIAL_FOLDERS,
  INITIAL_INDEXERS,
  INITIAL_MEDIA,
  INITIAL_REMOTE_CLIENTS,
  INITIAL_SERVER_CONFIG,
  INITIAL_SESSIONS,
  INITIAL_TRANSCODE,
  INITIAL_UNMATCHED,
  INITIAL_USERS,
} from './data/seedData';
import {
  AcquisitionItem,
  ActiveView,
  ActivityCategory,
  ActivityLogEntry,
  AuthConfig,
  DownloadClientConfig,
  IndexerConfig,
  LibraryFolder,
  MediaItem,
  RemoteClient,
  ServerConfig,
  StreamSession,
  TranscodeConfig,
  UnmatchedFile,
  UserAccount,
} from './types/vesper';
import { downloadRustProjectZip } from './utils/generators';

const STORAGE_KEY = 'vesper_dashboard_state_v2';

const NAV_ITEMS: Array<{ id: ActiveView; label: string; icon: typeof Home }> = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'library', label: 'Library', icon: Film },
  { id: 'automation', label: 'Automation', icon: Radar },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'scanner', label: 'Scanner', icon: FolderSearch },
  { id: 'transcoding', label: 'Transcoding', icon: Cpu },
  { id: 'users', label: 'Users & SSO', icon: ShieldCheck },
  { id: 'deploy', label: 'Server & Deploy', icon: Server },
];

function loadSavedState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return (parsed[key] as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [playingMediaId, setPlayingMediaId] = useState<string | null>(null);

  const [media, setMedia] = useState<MediaItem[]>(() =>
    loadSavedState('media', INITIAL_MEDIA)
  );
  const [queue, setQueue] = useState<AcquisitionItem[]>(() =>
    loadSavedState('queue', INITIAL_ACQUISITION)
  );
  const [indexers, setIndexers] = useState<IndexerConfig[]>(() =>
    loadSavedState('indexers', INITIAL_INDEXERS)
  );
  const [clients, setClients] = useState<DownloadClientConfig[]>(() =>
    loadSavedState('clients', INITIAL_CLIENTS)
  );
  const [transcode, setTranscode] = useState<TranscodeConfig>(() =>
    loadSavedState('transcode', INITIAL_TRANSCODE)
  );
  const [auth, setAuth] = useState<AuthConfig>(() =>
    loadSavedState('auth', INITIAL_AUTH)
  );
  const [users, setUsers] = useState<UserAccount[]>(() =>
    loadSavedState('users', INITIAL_USERS)
  );
  const [remoteClients, setRemoteClients] = useState<RemoteClient[]>(() =>
    loadSavedState('remoteClients', INITIAL_REMOTE_CLIENTS)
  );
  const [serverConfig, setServerConfig] = useState<ServerConfig>(() =>
    loadSavedState('serverConfig', INITIAL_SERVER_CONFIG)
  );
  const [sessions, setSessions] = useState<StreamSession[]>(() =>
    loadSavedState('sessions', INITIAL_SESSIONS)
  );
  const [logs, setLogs] = useState<ActivityLogEntry[]>(() =>
    loadSavedState('logs', INITIAL_ACTIVITY_LOGS)
  );
  const [folders, setFolders] = useState<LibraryFolder[]>(() =>
    loadSavedState('folders', INITIAL_FOLDERS)
  );
  const [unmatched, setUnmatched] = useState<UnmatchedFile[]>(() =>
    loadSavedState('unmatched', INITIAL_UNMATCHED)
  );
  const [zipping, setZipping] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          media,
          queue,
          indexers,
          clients,
          transcode,
          auth,
          users,
          remoteClients,
          serverConfig,
          sessions,
          logs,
          folders,
          unmatched,
        })
      );
    } catch {
      // Ignore quota errors in restricted environments
    }
  }, [
    media,
    queue,
    indexers,
    clients,
    transcode,
    auth,
    users,
    remoteClients,
    serverConfig,
    sessions,
    logs,
    folders,
    unmatched,
  ]);

  const selectedMedia = media.find((m) => m.id === selectedMediaId) || null;
  const playingMedia = media.find((m) => m.id === playingMediaId) || null;
  const activeNav = NAV_ITEMS.find((item) => item.id === activeView) || NAV_ITEMS[0];

  function addLog(category: ActivityCategory, actor: string, message: string) {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setLogs((prev) => [
      { id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: stamp, category, actor, message },
      ...prev.slice(0, 99),
    ]);
  }

  function handlePlayMedia(item: MediaItem) {
    setSelectedMediaId(null);
    setPlayingMediaId(item.id);
    setSessions((prev) => {
      if (prev.some((s) => s.mediaId === item.id)) {
        return prev.map((s) => (s.mediaId === item.id ? { ...s, state: 'playing' } : s));
      }
      return [
        {
          id: `sess-${Date.now()}`,
          mediaId: item.id,
          title: item.title,
          user: users[0]?.username || 'erik',
          client: 'Web Player',
          ipAddress: '127.0.0.1',
          method: item.type === 'music' ? 'Direct Play' : transcode.backend === 'nvenc' ? 'NVENC' : transcode.backend === 'vaapi' ? 'VAAPI' : 'Software',
          videoStream: item.quality,
          audioStream: item.audioTracks[0]?.codec || 'AAC 2.0',
          subtitleStream: item.subtitles[0]?.language || 'None',
          bitrateMbps: item.type === 'music' ? 2.1 : transcode.maxBitrateMbps,
          progress: item.watchedProgress,
          state: 'playing',
        },
        ...prev,
      ];
    });
    addLog('playback', users[0]?.username || 'erik', `Started playback for ${item.title} (${item.quality}).`);
  }

  function handleUpdateProgress(mediaId: string, progress: number) {
    setMedia((prev) =>
      prev.map((m) =>
        m.id === mediaId && m.watchedProgress !== progress
          ? { ...m, watchedProgress: progress }
          : m
      )
    );
    setSessions((prev) =>
      prev.map((s) => (s.mediaId === mediaId ? { ...s, progress } : s))
    );
  }

  function handleNavigate(view: ActiveView) {
    setActiveView(view);
    setMobileMenuOpen(false);
  }

  function handleExtractSubtitle(mediaId: string, subId: string) {
    const target = media.find((m) => m.id === mediaId);
    setMedia((prev) =>
      prev.map((m) =>
        m.id === mediaId
          ? {
              ...m,
              subtitles: m.subtitles.map((s) =>
                s.id === subId ? { ...s, extracted: true } : s
              ),
            }
          : m
      )
    );
    if (target) {
      addLog('metadata', 'ffmpeg', `Extracted WebVTT subtitle stream for ${target.title}.`);
    }
  }

  function handleToggleMonitored(mediaId: string) {
    setMedia((prev) =>
      prev.map((m) => (m.id === mediaId ? { ...m, monitored: !m.monitored } : m))
    );
  }

  function handleDeleteMedia(mediaId: string) {
    const target = media.find((m) => m.id === mediaId);
    setMedia((prev) => prev.filter((m) => m.id !== mediaId));
    if (target) {
      addLog('scanner', 'admin', `Removed ${target.title} from library catalog.`);
    }
  }

  function handleMatchUnmatched(file: UnmatchedFile) {
    const newItem: MediaItem = {
      id: `med-${Date.now()}`,
      tmdbId: file.suggestedTmdbId,
      title: file.suggestedTitle,
      type: file.folderType,
      year: file.suggestedYear,
      runtime: file.folderType === 'series' ? '1 episode' : '1h 52m',
      quality: file.fileName.includes('2160p') ? '2160p HDR10' : '1080p WEB-DL',
      videoCodec: file.fileName.includes('2160p') ? 'HEVC 10-bit' : 'H.264 High',
      fileSizeGb: file.sizeGb,
      container: 'MKV',
      rating: 7.9,
      genres: ['Drama'],
      directorOrArtist: 'Matched via TMDB',
      overview: `Matched from watched folder file ${file.fileName} and indexed via TMDB #${file.suggestedTmdbId}.`,
      addedAt: new Date().toISOString().slice(0, 10),
      monitored: true,
      watchedProgress: 0,
      filePath: file.filePath,
      accentTint: '#233042',
      subtitles: [
        {
          id: `sub-${Date.now()}`,
          language: 'English',
          code: 'en',
          codec: 'SRT',
          source: 'Embedded',
          extracted: false,
          sampleCue: '00:01:10.000 --> 00:01:13.200  Embedded stream ready for extraction.',
        },
      ],
      audioTracks: [
        { id: `aud-${Date.now()}`, language: 'English', codec: 'EAC3', channels: '5.1', default: true },
      ],
    };
    setMedia((prev) => [newItem, ...prev]);
    setUnmatched((prev) => prev.filter((u) => u.id !== file.id));
    setFolders((prev) =>
      prev.map((f) => (f.type === file.folderType ? { ...f, itemCount: f.itemCount + 1 } : f))
    );
    addLog('metadata', 'tmdb-sync', `Matched ${file.fileName} to ${file.suggestedTitle} (TMDB #${file.suggestedTmdbId}).`);
  }

  async function handleExportZip() {
    setZipping(true);
    try {
      await downloadRustProjectZip(serverConfig, transcode, auth);
    } finally {
      setZipping(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F1F5F9]">
      {/* Mobile drawer backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[240px] flex-col border-r border-[#20252F] bg-[#0D1014] transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[60px] items-center justify-between border-b border-[#20252F] px-5">
          <button
            onClick={() => handleNavigate('overview')}
            className="font-display text-lg font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap"
          >
            Vesper
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                onClick={() => handleNavigate(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#171B22] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:bg-[#13171E] hover:text-[#F1F5F9]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#E5A93B]' : 'text-[#64748B]'
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#20252F] p-4 text-xs text-[#64748B]">
          <p className="truncate font-medium text-[#CBD5E1]">{serverConfig.instanceName}</p>
          <p className="mt-1 truncate font-mono text-[11px] tabular-nums">
            {serverConfig.dbBackend === 'sqlite' ? 'SQLite3' : 'PostgreSQL'} · {transcode.backend.toUpperCase()} · :{serverConfig.httpPort}
          </p>
        </div>
      </aside>

      {/* Main layout */}
      <div className="lg:pl-[240px]">
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-4 border-b border-[#20252F] bg-[#0B0D10]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-2 text-[#94A3B8] hover:bg-[#171B22] hover:text-[#F1F5F9] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden text-[#64748B] sm:inline">Vesper</span>
              <span className="hidden text-[#475569] sm:inline">/</span>
              <span className="truncate font-display text-base font-semibold text-[#F1F5F9]">
                {activeNav.label}
              </span>
            </div>
          </div>

          <button
            onClick={handleExportZip}
            disabled={zipping}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93B] px-3.5 py-2 text-xs font-medium text-[#0B0D10] transition-colors hover:bg-[#F0B950] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FolderArchive className="h-3.5 w-3.5" />
            {zipping ? 'Bundling...' : 'Export Rust .zip'}
          </button>
        </header>

        <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeView === 'overview' && (
            <OverviewView
              media={media}
              acquisition={queue}
              transcode={transcode}
              serverConfig={serverConfig}
              onSelectMedia={(item) => setSelectedMediaId(item.id)}
              onPlayMedia={handlePlayMedia}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'library' && (
            <LibraryView
              media={media}
              onSelectMedia={(item) => setSelectedMediaId(item.id)}
              onPlayMedia={handlePlayMedia}
              onAddMedia={(item) => {
                setMedia((prev) => [item, ...prev]);
                addLog('metadata', 'library', `Added ${item.title} (${item.year}) to catalog.`);
              }}
            />
          )}

          {activeView === 'automation' && (
            <AutomationView
              queue={queue}
              indexers={indexers}
              clients={clients}
              onAddRequest={(item) => {
                setQueue((prev) => [item, ...prev]);
                addLog('automation', 'vesper-arr', `Queued automated search for ${item.title}.`);
              }}
              onTogglePause={(id) =>
                setQueue((prev) =>
                  prev.map((q) =>
                    q.id === id
                      ? {
                          ...q,
                          status: q.status === 'paused' ? 'downloading' : 'paused',
                          eta: q.status === 'paused' ? 'Resuming' : 'Paused',
                        }
                      : q
                  )
                )
              }
              onRemoveQueueItem={(id) =>
                setQueue((prev) => prev.filter((q) => q.id !== id))
              }
              onClearCompleted={() =>
                setQueue((prev) => prev.filter((q) => q.status !== 'completed'))
              }
              onToggleIndexer={(id) =>
                setIndexers((prev) =>
                  prev.map((i) => (i.id === id ? { ...i, enabled: !i.enabled } : i))
                )
              }
              onToggleClient={(id) =>
                setClients((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c))
                )
              }
            />
          )}

          {activeView === 'activity' && (
            <ActivityView
              sessions={sessions}
              logs={logs}
              onToggleSessionState={(id) =>
                setSessions((prev) =>
                  prev.map((s) =>
                    s.id === id
                      ? { ...s, state: s.state === 'playing' ? 'paused' : 'playing' }
                      : s
                  )
                )
              }
              onStopSession={(id) => {
                const target = sessions.find((s) => s.id === id);
                setSessions((prev) => prev.filter((s) => s.id !== id));
                if (target) {
                  addLog('playback', 'admin', `Terminated session for ${target.title} (${target.client}).`);
                }
              }}
              onClearLogs={() => setLogs([])}
              onOpenMediaById={(mediaId) => setSelectedMediaId(mediaId)}
            />
          )}

          {activeView === 'scanner' && (
            <ScannerView
              folders={folders}
              unmatched={unmatched}
              onAddFolder={(folder) => {
                setFolders((prev) => [...prev, folder]);
                addLog('scanner', 'watcher', `Added watched folder ${folder.path}.`);
              }}
              onRemoveFolder={(id) =>
                setFolders((prev) => prev.filter((f) => f.id !== id))
              }
              onToggleFolderOption={(id, key) =>
                setFolders((prev) =>
                  prev.map((f) => (f.id === id ? { ...f, [key]: !f[key] } : f))
                )
              }
              onScanAll={() => {
                const now = new Date();
                const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
                  2,
                  '0'
                )}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(
                  2,
                  '0'
                )}:${String(now.getMinutes()).padStart(2, '0')}`;
                setFolders((prev) => prev.map((f) => ({ ...f, lastScanned: stamp })));
                addLog('scanner', 'watcher', `Manual library scan completed across ${folders.length} folders.`);
              }}
              onMatchUnmatched={handleMatchUnmatched}
              onDismissUnmatched={(id) =>
                setUnmatched((prev) => prev.filter((u) => u.id !== id))
              }
            />
          )}

          {activeView === 'transcoding' && (
            <TranscodingView config={transcode} onChange={setTranscode} />
          )}

          {activeView === 'users' && (
            <UsersAuthView
              auth={auth}
              users={users}
              clients={remoteClients}
              onAuthChange={setAuth}
              onAddUser={(user) => setUsers((prev) => [...prev, user])}
              onDeleteUser={(id) => setUsers((prev) => prev.filter((u) => u.id !== id))}
              onToggleUserRole={(id) =>
                setUsers((prev) =>
                  prev.map((u) =>
                    u.id === id
                      ? {
                          ...u,
                          role:
                            u.role === 'Admin'
                              ? 'Member'
                              : u.role === 'Member'
                              ? 'Guest'
                              : 'Admin',
                        }
                      : u
                  )
                )
              }
              onDisconnectClient={(id) =>
                setRemoteClients((prev) => prev.filter((c) => c.id !== id))
              }
            />
          )}

          {activeView === 'deploy' && (
            <DeployConfigView
              server={serverConfig}
              transcode={transcode}
              auth={auth}
              onChange={setServerConfig}
            />
          )}
        </main>
      </div>

      {selectedMedia && (
        <MediaDetailModal
          item={selectedMedia}
          transcode={transcode}
          onClose={() => setSelectedMediaId(null)}
          onPlay={handlePlayMedia}
          onExtractSubtitle={handleExtractSubtitle}
          onToggleMonitored={handleToggleMonitored}
          onDelete={handleDeleteMedia}
        />
      )}

      {playingMedia && (
        <MediaPlayerModal
          item={playingMedia}
          queue={media}
          transcode={transcode}
          onClose={() => setPlayingMediaId(null)}
          onSelectItem={(item) => setPlayingMediaId(item.id)}
          onUpdateProgress={handleUpdateProgress}
        />
      )}
    </div>
  );
}
