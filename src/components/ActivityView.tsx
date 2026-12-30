import {
  Activity,
  Download,
  Pause,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActivityCategory, ActivityLogEntry, StreamSession } from '../types/vesper';
import { downloadTextFile } from '../utils/generators';

interface ActivityViewProps {
  sessions: StreamSession[];
  logs: ActivityLogEntry[];
  onToggleSessionState: (id: string) => void;
  onStopSession: (id: string) => void;
  onClearLogs: () => void;
  onOpenMediaById: (mediaId: string) => void;
}

export function ActivityView({
  sessions,
  logs,
  onToggleSessionState,
  onStopSession,
  onClearLogs,
  onOpenMediaById,
}: ActivityViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');

  const filteredLogs = useMemo(() => {
    if (categoryFilter === 'all') return logs;
    return logs.filter((l) => l.category === categoryFilter);
  }, [logs, categoryFilter]);

  function exportCsv() {
    const header = 'timestamp,category,actor,message';
    const rows = filteredLogs.map((l) =>
      [l.timestamp, l.category, l.actor, `"${l.message.replaceAll('"', '""')}"`].join(',')
    );
    downloadTextFile('vesper-activity.csv', [header, ...rows].join('\n'));
  }

  return (
    <div className="space-y-6">
      {/* Live active streams */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">
              Active streams
            </h2>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {sessions.length} active playback {sessions.length === 1 ? 'session' : 'sessions'} across connected clients.
            </p>
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-xl border border-[#20252F] bg-[#111419] p-10 text-center">
            <Activity className="mx-auto h-6 w-6 text-[#64748B]" />
            <p className="mt-2 font-display text-base font-medium text-[#F1F5F9]">
              No active streams
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Start playing a title from Overview or Library to inspect its stream session here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-col justify-between rounded-xl border border-[#20252F] bg-[#111419] p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#94A3B8]">
                      <span>{session.user}</span>
                      <span className="mx-1.5 text-[#475569]">·</span>
                      <span>{session.client}</span>
                      <span className="mx-1.5 text-[#475569]">·</span>
                      <span className="font-mono tabular-nums">{session.ipAddress}</span>
                    </p>
                    <button
                      onClick={() => onOpenMediaById(session.mediaId)}
                      className="mt-1 block truncate text-left font-display text-lg font-semibold text-[#F1F5F9] hover:text-[#E5A93B]"
                    >
                      {session.title}
                    </button>
                  </div>
                  <span className="shrink-0 font-mono text-xs uppercase text-[#E5A93B]">
                    {session.method}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#20252F] pt-3.5 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Video</dt>
                    <dd className="font-mono text-[#CBD5E1]">{session.videoStream}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Audio</dt>
                    <dd className="font-mono text-[#CBD5E1]">{session.audioStream}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Subtitles</dt>
                    <dd className="text-[#CBD5E1]">{session.subtitleStream}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Bitrate</dt>
                    <dd className="font-mono tabular-nums text-[#CBD5E1]">
                      {session.bitrateMbps.toFixed(1)} Mbps
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#94A3B8]">
                    <span className="capitalize">{session.state}</span>
                    <span>{session.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C212B]">
                    <div
                      className="h-full rounded-full bg-[#E5A93B] transition-all"
                      style={{ width: `${session.progress}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2">
                  <button
                    onClick={() => onToggleSessionState(session.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3442] bg-[#171B22] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631]"
                  >
                    {session.state === 'playing' ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Resume
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => onStopSession(session.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3442] px-3 py-1.5 text-xs font-medium text-[#F87171] hover:bg-[#F87171]/10"
                  >
                    <Square className="h-3 w-3 fill-current" /> Terminate
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Activity log */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap rounded-lg border border-[#20252F] bg-[#111419] p-1 w-fit">
            {(['all', 'playback', 'metadata', 'automation', 'auth', 'scanner'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#20252F] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3442] bg-[#171B22] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3442] px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F87171] whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear log
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#20252F] bg-[#111419]">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#20252F] text-xs font-medium text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 w-40">Timestamp</th>
                <th className="px-4 py-3 w-28">Category</th>
                <th className="px-4 py-3 w-28">Actor</th>
                <th className="px-4 py-3">Event</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#20252F]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    No events recorded for this filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#161A22]">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#64748B]">
                      {entry.timestamp}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-[#CBD5E1]">
                      {entry.category}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#94A3B8]">
                      {entry.actor}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#F1F5F9]">{entry.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
