import JSZip from 'jszip';
import { AuthConfig, ServerConfig, TranscodeConfig } from '../types/vesper';
import {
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
} from './rustBlueprint';

export {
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
};

export function buildFfmpegCommand(
  cfg: TranscodeConfig,
  inputPath = '/media/movies/Meridian Station (2025)/Meridian.Station.2025.2160p.HDR10.mkv'
): string {
  const lines: string[] = ['ffmpeg -hide_banner -loglevel warning'];

  if (cfg.backend === 'vaapi') {
    lines.push(`  -init_hw_device vaapi=va:${cfg.devicePath} -filter_hw_device va`);
    if (cfg.toneMapping === 'opencl') {
      lines.push('  -init_hw_device opencl=ocl@va');
    } else if (cfg.toneMapping === 'vulkan') {
      lines.push('  -init_hw_device vulkan=vk');
    }
    lines.push('  -hwaccel vaapi -hwaccel_output_format vaapi');
  } else if (cfg.backend === 'nvenc') {
    lines.push(`  -hwaccel cuda -hwaccel_device ${cfg.gpuIndex} -hwaccel_output_format cuda`);
  }

  lines.push(`  -i "${inputPath}"`);

  const vfChain: string[] = [];
  if (cfg.backend === 'vaapi') {
    if (cfg.toneMapping === 'opencl') {
      vfChain.push('hwmap=derive_device=opencl,tonemap_opencl=tonemap=bt2390:format=nv12,hwmap=derive_device=vaapi:reverse=1');
    } else {
      vfChain.push('scale_vaapi=format=nv12:w=1920:h=-2');
    }
  } else if (cfg.backend === 'nvenc') {
    if (cfg.toneMapping === 'cuda') {
      vfChain.push('tonemap_cuda=tonemap=bt2390:format=nv12');
    } else {
      vfChain.push('scale_cuda=w=1920:h=-2:format=nv12');
    }
  } else {
    vfChain.push('scale=1920:-2');
  }

  if (cfg.subtitlePolicy === 'burn_pgs' && cfg.backend === 'software') {
    vfChain.push('subtitles=track=0');
  }

  lines.push(`  -vf "${vfChain.join(',')}"`);

  const encoder =
    cfg.backend === 'vaapi'
      ? `${cfg.targetCodec}_vaapi`
      : cfg.backend === 'nvenc'
      ? `${cfg.targetCodec}_nvenc`
      : cfg.targetCodec === 'av1'
      ? 'libsvtav1'
      : cfg.targetCodec === 'hevc'
      ? 'libx265'
      : 'libx264';

  const nvPreset =
    cfg.preset === 'performance' ? 'p2' : cfg.preset === 'quality' ? 'p6' : 'p4';

  lines.push(`  -c:v ${encoder}`);
  if (cfg.backend === 'nvenc') {
    lines.push(`  -preset ${nvPreset} -rc vbr -cq 23 -b:v ${cfg.maxBitrateMbps}M -maxrate ${cfg.maxBitrateMbps}M -bufsize ${cfg.maxBitrateMbps * 2}M`);
  } else if (cfg.backend === 'vaapi') {
    lines.push(`  -qp 22 -b:v ${cfg.maxBitrateMbps}M -maxrate ${cfg.maxBitrateMbps}M`);
  } else {
    lines.push(`  -preset ${cfg.preset === 'performance' ? 'veryfast' : cfg.preset === 'quality' ? 'slow' : 'medium'} -crf 21 -maxrate ${cfg.maxBitrateMbps}M`);
  }

  lines.push('  -c:a aac -b:a 192k -ac 2');
  lines.push(
    `  -f hls -hls_time ${cfg.segmentDurationSec} -hls_playlist_type event -hls_segment_filename "${cfg.tempDir}/seg_%05d.m4s" "${cfg.tempDir}/master.m3u8"`
  );

  return lines.join(' \\\n');
}

export function buildSubtitleExtractCommand(inputPath: string, trackIndex = 0, format = 'webvtt'): string {
  const ext = format === 'webvtt' ? 'vtt' : 'srt';
  return `ffmpeg -hide_banner -i "${inputPath}" -map 0:s:${trackIndex} -c:s ${format === 'webvtt' ? 'webvtt' : 'srt'} "/var/cache/vesper/subtitles/track_${trackIndex}.${ext}"`;
}

export function generateVesperToml(
  server: ServerConfig,
  transcode: TranscodeConfig,
  auth: AuthConfig
): string {
  return `# Vesper Unified Media Server configuration
# Override any field via ${server.envPrefix}<SECTION>_<KEY> environment variables.

[server]
instance_name = "${server.instanceName}"
host = "${server.host}"
http_port = ${server.httpPort}
https_port = ${server.httpsPort}
public_url = "${server.publicUrl}"
remote_discovery = ${server.enableRemoteDiscovery}
metrics_enabled = ${server.enableMetrics}
metrics_port = ${server.metricsPort}

[tls]
mode = "${server.sslMode}" # "acme" | "manual" | "proxy"
cert_path = "${server.sslCertPath}"
key_path = "${server.sslKeyPath}"
acme_email = "${server.acmeEmail}"

[database]
backend = "${server.dbBackend}" # "sqlite" | "postgres"
sqlite_path = "${server.sqlitePath}"
postgres_url = "${server.postgresUrl}"
max_connections = ${server.postgresPoolSize}

[library]
movies_path = "${server.mediaMoviesPath}"
series_path = "${server.mediaSeriesPath}"
music_path = "${server.mediaMusicPath}"
scan_interval_minutes = ${server.tmdbScanIntervalMins}
tmdb_language = "${server.tmdbLanguage}"

[transcoding]
backend = "${transcode.backend}" # "vaapi" | "nvenc" | "software"
device_path = "${transcode.devicePath}"
gpu_index = ${transcode.gpuIndex}
target_codec = "${transcode.targetCodec}"
max_bitrate_mbps = ${transcode.maxBitrateMbps}
preset = "${transcode.preset}"
tone_mapping = "${transcode.toneMapping}"
allow_hevc_direct_play = ${transcode.allowHevcDirectPlay}
max_concurrent_sessions = ${transcode.maxConcurrentSessions}
hls_segment_seconds = ${transcode.segmentDurationSec}
subtitle_policy = "${transcode.subtitlePolicy}"
temp_dir = "${transcode.tempDir}"
throttle_idle = ${transcode.throttleIdle}

[auth]
provider = "${auth.provider}" # "authelia_forward" | "authentik_oidc" | "generic_oidc" | "local"
issuer_url = "${auth.issuerUrl}"
client_id = "${auth.clientId}"
redirect_uri = "${auth.redirectUri}"
trusted_proxies = "${auth.trustedProxies}"
header_user = "${auth.headerUser}"
header_email = "${auth.headerEmail}"
header_groups = "${auth.headerGroups}"
admin_group = "${auth.adminGroup}"
allow_local_fallback = ${auth.allowLocalFallback}
session_ttl_hours = ${auth.sessionTtlHours}
require_mfa_for_admin = ${auth.requireMfaForAdmin}
`;
}

export function generateEnvFile(server: ServerConfig, transcode: TranscodeConfig, auth: AuthConfig): string {
  const p = server.envPrefix;
  return `# Environment overrides for Vesper single binary
${p}SERVER_HOST=${server.host}
${p}SERVER_HTTP_PORT=${server.httpPort}
${p}SERVER_HTTPS_PORT=${server.httpsPort}
${p}SERVER_PUBLIC_URL=${server.publicUrl}

# Database (${server.dbBackend})
${p}DATABASE_BACKEND=${server.dbBackend}
${server.dbBackend === 'sqlite' ? `${p}DATABASE_SQLITE_PATH=${server.sqlitePath}` : `${p}DATABASE_POSTGRES_URL=${server.postgresUrl}`}

# TLS / SSL
${p}TLS_MODE=${server.sslMode}
${server.sslMode === 'manual' ? `${p}TLS_CERT_PATH=${server.sslCertPath}\n${p}TLS_KEY_PATH=${server.sslKeyPath}` : `${p}TLS_ACME_EMAIL=${server.acmeEmail}`}

# Hardware Transcoding
${p}TRANSCODE_BACKEND=${transcode.backend}
${p}TRANSCODE_DEVICE_PATH=${transcode.devicePath}
${p}TRANSCODE_TEMP_DIR=${transcode.tempDir}

# External Services (configure privately; never commit real secrets)
${p}TMDB_API_KEY="your_tmdb_v4_read_token"
${p}OIDC_CLIENT_SECRET="your_oidc_client_secret"
${p}SESSION_SIGNING_KEY="generate_32_byte_hex_secret"

# SSO (${auth.provider})
${p}AUTH_PROVIDER=${auth.provider}
${p}AUTH_ISSUER_URL=${auth.issuerUrl}
${p}AUTH_TRUSTED_PROXIES="${auth.trustedProxies}"
`;
}

export function generateCargoToml(server: ServerConfig): string {
  return `[package]
name = "vesper"
version = "0.1.0"
edition = "2021"
description = "Single-binary media server with VAAPI/NVENC transcoding, TMDB scraping, automation, and SSO"

[features]
default = ["${server.dbBackend}"]
sqlite = ["sqlx/sqlite"]
postgres = ["sqlx/postgres"]
all-dbs = ["sqlite", "postgres"]

[dependencies]
axum = { version = "0.7", features = ["ws", "macros"] }
axum-server = { version = "0.7", features = ["tls-rustls"] }
tokio = { version = "1", features = ["full"] }
tower-http = { version = "0.6", features = ["cors", "fs", "trace", "compression-gzip"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
toml = "0.8"
config = { version = "0.14", features = ["toml"] }
sqlx = { version = "0.8", default-features = false, features = ["runtime-tokio", "tls-rustls", "migrate", "uuid", "chrono"] }
reqwest = { version = "0.12", default-features = false, features = ["json", "rustls-tls"] }
openidconnect = "3.5"
rust-embed = "8.5"
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter"] }
notify = "6.1"
uuid = { version = "1", features = ["v4", "serde"] }
chrono = { version = "0.4", features = ["serde"] }
anyhow = "1"

[profile.release]
lto = true
codegen-units = 1
strip = true
`;
}

export function generateDockerCompose(
  server: ServerConfig,
  transcode: TranscodeConfig,
  auth: AuthConfig
): string {
  const vaapiBlock =
    transcode.backend === 'vaapi'
      ? `    devices:\n      - ${transcode.devicePath}:${transcode.devicePath}\n    group_add:\n      - "video"\n      - "render"\n`
      : '';

  const nvencBlock =
    transcode.backend === 'nvenc'
      ? `    deploy:\n      resources:\n        reservations:\n          devices:\n            - driver: nvidia\n              count: 1\n              capabilities: [gpu, video]\n`
      : '';

  const postgresService =
    server.dbBackend === 'postgres'
      ? `
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: vesper
      POSTGRES_USER: vesper
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
    volumes:
      - vesper_pgdata:/var/lib/postgresql/data
`
      : '';

  return `services:
  vesper:
    image: ghcr.io/your-org/vesper:latest
    container_name: vesper
    restart: unless-stopped
    ports:
      - "${server.httpPort}:${server.httpPort}"${server.sslMode === 'manual' ? `\n      - "${server.httpsPort}:${server.httpsPort}"` : ''}
    env_file:
      - .env
    volumes:
      - ./vesper.toml:/etc/vesper/vesper.toml:ro
      - vesper_data:/var/lib/vesper
      - ${transcode.tempDir}:${transcode.tempDir}
      - ${server.mediaMoviesPath}:/media/movies
      - ${server.mediaSeriesPath}:/media/series
      - ${server.mediaMusicPath}:/media/music
${vaapiBlock}${nvencBlock}${
    auth.provider === 'authelia_forward'
      ? `    labels:\n      - "traefik.enable=true"\n      - "traefik.http.middlewares.authelia.forwardauth.address=${auth.issuerUrl}/api/verify?rd=${auth.issuerUrl}"\n      - "traefik.http.middlewares.authelia.forwardauth.authResponseHeaders=${auth.headerUser},${auth.headerEmail},${auth.headerGroups}"\n`
      : ''
  }${server.dbBackend === 'postgres' ? '    depends_on:\n      - postgres\n' : ''}${postgresService}
volumes:
  vesper_data:${server.dbBackend === 'postgres' ? '\n  vesper_pgdata:' : ''}
`;
}

export function generateGcpStartupScript(server: ServerConfig, transcode: TranscodeConfig): string {
  const gpuFlag =
    server.gcpGpuType !== 'none'
      ? ` --accelerator=type=${server.gcpGpuType},count=1 --maintenance-policy=TERMINATE`
      : '';

  return `#!/usr/bin/env bash
set -euo pipefail

# 1. Optional gcloud command to provision this Compute Engine VM:
# gcloud compute instances create vesper-server \\
#   --zone=${server.gcpRegion}-a \\
#   --machine-type=${server.gcpMachineType}${gpuFlag} \\
#   --boot-disk-size=100GB --tags=vesper-media

# 2. Firewall rule for custom port binding:
# gcloud compute firewall-rules create allow-vesper \\
#   --allow=tcp:${server.httpPort},tcp:${server.httpsPort} \\
#   --target-tags=vesper-media

echo "Installing runtime dependencies (FFmpeg + drivers)..."
apt-get update -y
apt-get install -y --no-install-recommends ca-certificates curl ffmpeg ${
    transcode.backend === 'vaapi'
      ? 'intel-media-va-driver vainfo'
      : transcode.backend === 'nvenc'
      ? 'linux-headers-$(uname -r) nvidia-driver-550'
      : ''
  }

id -u vesper >/dev/null 2>&1 || useradd --system --home /var/lib/vesper --shell /usr/sbin/nologin vesper
mkdir -p /etc/vesper /var/lib/vesper ${transcode.tempDir} ${server.mediaMoviesPath} ${server.mediaSeriesPath} ${server.mediaMusicPath}
chown -R vesper:vesper /var/lib/vesper ${transcode.tempDir}

# Install compiled single binary (built with --features ${server.dbBackend})
install -m 0755 ./vesper /usr/local/bin/vesper
install -m 0644 ./vesper.toml /etc/vesper/vesper.toml
install -m 0644 ./vesper.service /etc/systemd/system/vesper.service

systemctl daemon-reload
systemctl enable --now vesper.service
echo "Vesper running on ${server.publicUrl}"
`;
}

export function generateSystemdUnit(server: ServerConfig): string {
  return `[Unit]
Description=Vesper Unified Rust Media Server
After=network-online.target${server.dbBackend === 'postgres' ? ' postgresql.service' : ''}
Wants=network-online.target

[Service]
Type=simple
User=vesper
Group=vesper
SupplementaryGroups=video render
EnvironmentFile=/etc/vesper/vesper.env
ExecStart=/usr/local/bin/vesper --config /etc/vesper/vesper.toml
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/var/lib/vesper /var/cache/vesper ${server.mediaMoviesPath} ${server.mediaSeriesPath} ${server.mediaMusicPath}

[Install]
WantedBy=multi-user.target
`;
}

export function generateStitchTokensJson(): string {
  return JSON.stringify(
    {
      brand: 'Vesper',
      theme: 'dark-cinema',
      colors: {
        canvas: '#0B0D10',
        surface: '#111419',
        surfaceElevated: '#171B22',
        border: '#20252F',
        textPrimary: '#F1F5F9',
        textMuted: '#94A3B8',
        accent: '#E5A93B',
        nominal: '#34D399',
        warning: '#F59E0B',
        danger: '#F87171',
      },
      typography: {
        display: 'Outfit',
        body: 'DM Sans',
        mono: 'JetBrains Mono',
      },
      radius: {
        sm: '6px',
        md: '8px',
        lg: '12px',
      },
      layout: {
        sidebarWidth: '240px',
        topbarHeight: '60px',
        density: 'compact',
      },
    },
    null,
    2
  );
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function generateDockerfile(server: ServerConfig): string {
  return `FROM rust:1.82-bookworm AS builder
WORKDIR /app
COPY Cargo.toml ./
COPY migrations ./migrations
COPY src ./src
RUN cargo build --release --no-default-features --features ${server.dbBackend}

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \\
    ca-certificates ffmpeg && rm -rf /var/lib/apt/lists/*
COPY --from=builder /app/target/release/vesper /usr/local/bin/vesper
EXPOSE ${server.httpPort} ${server.httpsPort}
ENTRYPOINT ["/usr/local/bin/vesper"]
`;
}

export async function downloadRustProjectZip(
  server: ServerConfig,
  transcode: TranscodeConfig,
  auth: AuthConfig
): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('vesper');
  if (!root) return;

  root.file('Cargo.toml', generateCargoToml(server));
  root.file('vesper.toml', generateVesperToml(server, transcode, auth));
  root.file('.env.example', generateEnvFile(server, transcode, auth));
  root.file('Dockerfile', generateDockerfile(server));
  root.file('docker-compose.yml', generateDockerCompose(server, transcode, auth));
  root.file('gcp-startup.sh', generateGcpStartupScript(server, transcode));
  root.file('vesper.service', generateSystemdUnit(server));
  root.file('stitch-tokens.json', generateStitchTokensJson());

  const src = root.folder('src');
  if (src) {
    src.file('main.rs', generateRustMain(server, transcode, auth));
    src.file('config.rs', generateRustConfigRs(server));
    src.file('db.rs', generateRustDbRs());
    src.file('auth.rs', generateRustAuthRs());
    src.file('transcode.rs', generateRustTranscodeRs());
    src.file('tmdb.rs', generateRustTmdbRs());
    src.file('automation.rs', generateRustAutomationRs());
    src.file('scanner.rs', generateRustScannerRs());
  }

  const migSqlite = root.folder('migrations/sqlite');
  if (migSqlite) {
    migSqlite.file('001_init.sql', generateSqliteMigration());
  }

  const migPostgres = root.folder('migrations/postgres');
  if (migPostgres) {
    migPostgres.file('001_init.sql', generatePostgresMigration());
  }

  root.file(
    'README.md',
    `# Vesper (${server.instanceName})

Generated single-binary Rust media server project.

- Database: \`${server.dbBackend}\` (migrations included for both SQLite3 and PostgreSQL)
- Hardware Transcoding: \`${transcode.backend}\` (VAAPI, NVENC, and CPU fallback in \`src/transcode.rs\`)
- Auth Provider: \`${auth.provider}\` (trusted-proxy CIDR check in \`src/auth.rs\`)
- TMDB Scraper: \`src/tmdb.rs\` (v3 API key or v4 Bearer token)
- Automation: \`src/automation.rs\` (Torznab/Newznab query + qBittorrent handoff + hardlink import)
- Library Watcher: \`src/scanner.rs\` (\`notify\` watcher + recursive scan)
- Bind Ports: HTTP \`${server.httpPort}\` / HTTPS \`${server.httpsPort}\` (TLS mode: \`${server.sslMode}\`)

## Build

\`\`\`bash
cargo build --release --no-default-features --features ${server.dbBackend}
\`\`\`

## Run locally

\`\`\`bash
cp .env.example .env
./target/release/vesper
\`\`\`

## Deploy with Docker Compose

\`\`\`bash
docker compose up -d
\`\`\`

## Deploy on Google Compute Engine

Run \`gcp-startup.sh\` on your Debian/Ubuntu VM in \`${server.gcpRegion}\`.
`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vesper-${server.dbBackend}-${transcode.backend}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
