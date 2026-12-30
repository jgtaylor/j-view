import { Check, Copy, Download, FolderArchive, Server } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AuthConfig, ServerConfig, TranscodeConfig } from '../types/vesper';
import {
  downloadRustProjectZip,
  downloadTextFile,
  generateCargoToml,
  generateDockerfile,
  generateDockerCompose,
  generateEnvFile,
  generateGcpStartupScript,
  generatePostgresMigration,
  generateRustAuthRs,
  generateRustAutomationRs,
  generateRustConfigRs,
  generateRustDbRs,
  generateRustMain,
  generateRustScannerRs,
  generateRustTmdbRs,
  generateRustTranscodeRs,
  generateSqliteMigration,
  generateStitchTokensJson,
  generateSystemdUnit,
  generateVesperToml,
} from '../utils/generators';

interface DeployConfigViewProps {
  server: ServerConfig;
  transcode: TranscodeConfig;
  auth: AuthConfig;
  onChange: (next: ServerConfig) => void;
}

type ArtifactKey =
  | 'vesper.toml'
  | '.env'
  | 'Cargo.toml'
  | 'src/main.rs'
  | 'src/transcode.rs'
  | 'src/db.rs'
  | 'src/auth.rs'
  | 'src/tmdb.rs'
  | 'src/automation.rs'
  | 'src/scanner.rs'
  | 'src/config.rs'
  | 'migrations/sqlite/001_init.sql'
  | 'migrations/postgres/001_init.sql'
  | 'Dockerfile'
  | 'docker-compose.yml'
  | 'gcp-startup.sh'
  | 'vesper.service'
  | 'stitch-tokens.json';

export function DeployConfigView({
  server,
  transcode,
  auth,
  onChange,
}: DeployConfigViewProps) {
  const [activeFile, setActiveFile] = useState<ArtifactKey>('vesper.toml');
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  function update<K extends keyof ServerConfig>(key: K, value: ServerConfig[K]) {
    onChange({ ...server, [key]: value });
  }

  const artifacts = useMemo<Record<ArtifactKey, string>>(
    () => ({
      'vesper.toml': generateVesperToml(server, transcode, auth),
      '.env': generateEnvFile(server, transcode, auth),
      'Cargo.toml': generateCargoToml(server),
      'src/main.rs': generateRustMain(server, transcode, auth),
      'src/transcode.rs': generateRustTranscodeRs(),
      'src/db.rs': generateRustDbRs(),
      'src/auth.rs': generateRustAuthRs(),
      'src/tmdb.rs': generateRustTmdbRs(),
      'src/automation.rs': generateRustAutomationRs(),
      'src/scanner.rs': generateRustScannerRs(),
      'src/config.rs': generateRustConfigRs(server),
      'migrations/sqlite/001_init.sql': generateSqliteMigration(),
      'migrations/postgres/001_init.sql': generatePostgresMigration(),
      Dockerfile: generateDockerfile(server),
      'docker-compose.yml': generateDockerCompose(server, transcode, auth),
      'gcp-startup.sh': generateGcpStartupScript(server, transcode),
      'vesper.service': generateSystemdUnit(server),
      'stitch-tokens.json': generateStitchTokensJson(),
    }),
    [server, transcode, auth]
  );

  async function handleDownloadZip() {
    setZipping(true);
    try {
      await downloadRustProjectZip(server, transcode, auth);
    } finally {
      setZipping(false);
    }
  }

  const currentCode = artifacts[activeFile];

  function copyArtifact() {
    navigator.clipboard?.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function downloadArtifact() {
    const filename = activeFile.includes('/') ? activeFile.split('/').pop()! : activeFile;
    downloadTextFile(filename, currentCode);
  }

  return (
    <div className="space-y-6">
      {/* Top configuration grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#20252F] pb-3">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#F1F5F9]">
              <Server className="h-4 w-4 text-[#E5A93B]" />
              Runtime & network binding
            </h2>
            <div className="inline-flex rounded-lg border border-[#20252F] bg-[#0B0D10] p-0.5 text-xs">
              <button
                onClick={() => update('deployTarget', 'local')}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  server.deployTarget === 'local'
                    ? 'bg-[#20252F] text-[#F1F5F9]'
                    : 'text-[#94A3B8]'
                }`}
              >
                Local
              </button>
              <button
                onClick={() => update('deployTarget', 'gcp')}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  server.deployTarget === 'gcp'
                    ? 'bg-[#20252F] text-[#F1F5F9]'
                    : 'text-[#94A3B8]'
                }`}
              >
                Google Cloud
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Bind host</label>
              <input
                value={server.host}
                onChange={(e) => update('host', e.target.value)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">ENV variable prefix</label>
              <input
                value={server.envPrefix}
                onChange={(e) => update('envPrefix', e.target.value)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">HTTP port</label>
              <input
                type="number"
                value={server.httpPort}
                onChange={(e) => update('httpPort', Number(e.target.value) || 8096)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">HTTPS port</label>
              <input
                type="number"
                value={server.httpsPort}
                onChange={(e) => update('httpsPort', Number(e.target.value) || 8443)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Public URL</label>
              <input
                value={server.publicUrl}
                onChange={(e) => update('publicUrl', e.target.value)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
              />
            </div>
            {server.deployTarget === 'gcp' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs text-[#94A3B8]">GCP Region</label>
                  <input
                    value={server.gcpRegion}
                    onChange={(e) => update('gcpRegion', e.target.value)}
                    className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#94A3B8]">Accelerator GPU</label>
                  <select
                    value={server.gcpGpuType}
                    onChange={(e) =>
                      update('gcpGpuType', e.target.value as ServerConfig['gcpGpuType'])
                    }
                    className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-xs text-[#F1F5F9]"
                  >
                    <option value="none">None (CPU / software)</option>
                    <option value="nvidia-tesla-t4">NVIDIA Tesla T4 (NVENC)</option>
                    <option value="nvidia-l4">NVIDIA L4 (NVENC + AV1)</option>
                  </select>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#20252F] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              Database & SSL/TLS
            </h2>
            <div className="inline-flex rounded-lg border border-[#20252F] bg-[#0B0D10] p-0.5 text-xs">
              <button
                onClick={() => update('dbBackend', 'sqlite')}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  server.dbBackend === 'sqlite'
                    ? 'bg-[#20252F] text-[#F1F5F9]'
                    : 'text-[#94A3B8]'
                }`}
              >
                SQLite3
              </button>
              <button
                onClick={() => update('dbBackend', 'postgres')}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  server.dbBackend === 'postgres'
                    ? 'bg-[#20252F] text-[#F1F5F9]'
                    : 'text-[#94A3B8]'
                }`}
              >
                PostgreSQL
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {server.dbBackend === 'sqlite' ? (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs text-[#94A3B8]">
                  SQLite3 database path (WAL mode)
                </label>
                <input
                  value={server.sqlitePath}
                  onChange={(e) => update('sqlitePath', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                />
              </div>
            ) : (
              <>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs text-[#94A3B8]">
                    PostgreSQL connection URL
                  </label>
                  <input
                    value={server.postgresUrl}
                    onChange={(e) => update('postgresUrl', e.target.value)}
                    className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#94A3B8]">Max pool connections</label>
                  <input
                    type="number"
                    min={2}
                    max={128}
                    value={server.postgresPoolSize}
                    onChange={(e) => update('postgresPoolSize', Number(e.target.value) || 16)}
                    className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">SSL / TLS mode</label>
              <select
                value={server.sslMode}
                onChange={(e) => update('sslMode', e.target.value as ServerConfig['sslMode'])}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-xs text-[#F1F5F9]"
              >
                <option value="proxy">Behind reverse proxy (Traefik/Caddy)</option>
                <option value="acme">Automatic Let's Encrypt (ACME)</option>
                <option value="manual">Manual PEM cert & key</option>
              </select>
            </div>

            {server.sslMode === 'manual' ? (
              <>
                <div>
                  <label className="mb-1.5 block text-xs text-[#94A3B8]">Certificate path</label>
                  <input
                    value={server.sslCertPath}
                    onChange={(e) => update('sslCertPath', e.target.value)}
                    className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#94A3B8]">Private key path</label>
                  <input
                    value={server.sslKeyPath}
                    onChange={(e) => update('sslKeyPath', e.target.value)}
                    className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                  />
                </div>
              </>
            ) : server.sslMode === 'acme' ? (
              <div>
                <label className="mb-1.5 block text-xs text-[#94A3B8]">ACME email</label>
                <input
                  value={server.acmeEmail}
                  onChange={(e) => update('acmeEmail', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                />
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">TMDB language</label>
              <input
                value={server.tmdbLanguage}
                onChange={(e) => update('tmdbLanguage', e.target.value)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">Library scan interval (min)</label>
              <input
                type="number"
                min={5}
                value={server.tmdbScanIntervalMins}
                onChange={(e) => update('tmdbScanIntervalMins', Number(e.target.value) || 30)}
                className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Generated Rust single-binary & deployment artifact viewer */}
      <section className="rounded-xl border border-[#20252F] bg-[#111419] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#20252F] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
              Single-binary Rust blueprint & configs
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Updates live with your database ({server.dbBackend}), transcoding ({transcode.backend.toUpperCase()}), SSL, port, and SSO selections.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={copyArtifact}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3442] bg-[#171B22] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631] whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={downloadArtifact}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3442] bg-[#171B22] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {activeFile.split('/').pop()}
            </button>
            <button
              onClick={handleDownloadZip}
              disabled={zipping}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93B] px-3 py-2 text-xs font-medium text-[#0B0D10] hover:bg-[#F0B950] disabled:opacity-60 whitespace-nowrap"
            >
              <FolderArchive className="h-3.5 w-3.5" />
              {zipping ? 'Bundling...' : 'Download project (.zip)'}
            </button>
          </div>
        </div>

        <div className="flex overflow-x-auto border-b border-[#20252F] bg-[#0D1015] px-3">
          {(Object.keys(artifacts) as ArtifactKey[]).map((key) => (
            <button
              key={key}
              onClick={() => setActiveFile(key)}
              className={`border-b-2 px-3.5 py-2.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                activeFile === key
                  ? 'border-[#E5A93B] text-[#F1F5F9]'
                  : 'border-transparent text-[#64748B] hover:text-[#CBD5E1]'
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        <pre className="max-h-[460px] overflow-auto bg-[#0B0D10] p-5 font-mono text-xs leading-relaxed text-[#CBD5E1]">
          {currentCode}
        </pre>
      </section>

      <div className="rounded-xl border border-[#20252F] bg-[#111419] px-5 py-4 text-xs text-[#94A3B8]">
        Compile command:{' '}
        <code className="ml-1 font-mono text-[#F1F5F9]">
          cargo build --release --no-default-features --features {server.dbBackend}
        </code>
      </div>
    </div>
  );
}
