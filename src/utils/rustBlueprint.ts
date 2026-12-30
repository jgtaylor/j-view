import { AuthConfig, ServerConfig, TranscodeConfig } from '../types/vesper';

export function generateSqliteMigration(): string {
  return `-- Vesper SQLite3 schema (WAL mode)
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS media_items (
    id TEXT PRIMARY KEY,
    tmdb_id TEXT,
    title TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'series', 'music')),
    year INTEGER,
    runtime TEXT,
    quality TEXT,
    video_codec TEXT,
    container TEXT,
    file_size_gb REAL DEFAULT 0,
    rating REAL DEFAULT 0,
    director_or_artist TEXT,
    overview TEXT,
    file_path TEXT NOT NULL UNIQUE,
    poster_url TEXT,
    backdrop_url TEXT,
    monitored INTEGER NOT NULL DEFAULT 1,
    watched_progress INTEGER NOT NULL DEFAULT 0 CHECK (watched_progress BETWEEN 0 AND 100),
    added_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS subtitle_tracks (
    id TEXT PRIMARY KEY,
    media_id TEXT NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    stream_index INTEGER NOT NULL,
    language TEXT NOT NULL,
    code TEXT NOT NULL,
    codec TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('Embedded', 'External')),
    forced INTEGER NOT NULL DEFAULT 0,
    extracted_path TEXT
);

CREATE TABLE IF NOT EXISTS audio_tracks (
    id TEXT PRIMARY KEY,
    media_id TEXT NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    stream_index INTEGER NOT NULL,
    language TEXT NOT NULL,
    codec TEXT NOT NULL,
    channels TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS library_folders (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    path TEXT NOT NULL UNIQUE,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'series', 'music')),
    auto_scan INTEGER NOT NULL DEFAULT 1,
    scrape_tmdb INTEGER NOT NULL DEFAULT 1,
    extract_subtitles INTEGER NOT NULL DEFAULT 1,
    last_scanned TEXT
);

CREATE TABLE IF NOT EXISTS indexers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    protocol TEXT NOT NULL CHECK (protocol IN ('Torznab', 'Newznab')),
    url TEXT NOT NULL,
    api_key_env TEXT NOT NULL,
    categories TEXT NOT NULL,
    priority INTEGER NOT NULL DEFAULT 1,
    enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS download_clients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    client_type TEXT NOT NULL CHECK (client_type IN ('qBittorrent', 'SABnzbd', 'Transmission')),
    host TEXT NOT NULL,
    port INTEGER NOT NULL,
    category TEXT NOT NULL,
    credentials_env TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS acquisition_queue (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'series', 'music')),
    year INTEGER,
    quality_profile TEXT NOT NULL,
    status TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    size_gb REAL DEFAULT 0,
    indexer_id TEXT REFERENCES indexers(id) ON DELETE SET NULL,
    client_id TEXT REFERENCES download_clients(id) ON DELETE SET NULL,
    release_title TEXT,
    monitored INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('Admin', 'Member', 'Guest')),
    source TEXT NOT NULL,
    password_hash TEXT,
    allowed_libraries TEXT NOT NULL DEFAULT 'movies,series,music',
    transcode_allowed INTEGER NOT NULL DEFAULT 1,
    last_active TEXT
);

CREATE TABLE IF NOT EXISTS playback_sessions (
    id TEXT PRIMARY KEY,
    media_id TEXT NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    method TEXT NOT NULL,
    bitrate_mbps REAL DEFAULT 0,
    progress INTEGER DEFAULT 0,
    state TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    actor TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_media_type ON media_items(media_type);
CREATE INDEX IF NOT EXISTS idx_media_tmdb ON media_items(tmdb_id);
CREATE INDEX IF NOT EXISTS idx_queue_status ON acquisition_queue(status);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
`;
}

export function generatePostgresMigration(): string {
  return `-- Vesper PostgreSQL schema
CREATE TABLE IF NOT EXISTS media_items (
    id UUID PRIMARY KEY,
    tmdb_id TEXT,
    title TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'series', 'music')),
    year INTEGER,
    runtime TEXT,
    quality TEXT,
    video_codec TEXT,
    container TEXT,
    file_size_gb DOUBLE PRECISION DEFAULT 0,
    rating DOUBLE PRECISION DEFAULT 0,
    director_or_artist TEXT,
    overview TEXT,
    file_path TEXT NOT NULL UNIQUE,
    poster_url TEXT,
    backdrop_url TEXT,
    monitored BOOLEAN NOT NULL DEFAULT TRUE,
    watched_progress INTEGER NOT NULL DEFAULT 0 CHECK (watched_progress BETWEEN 0 AND 100),
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subtitle_tracks (
    id UUID PRIMARY KEY,
    media_id UUID NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    stream_index INTEGER NOT NULL,
    language TEXT NOT NULL,
    code TEXT NOT NULL,
    codec TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('Embedded', 'External')),
    forced BOOLEAN NOT NULL DEFAULT FALSE,
    extracted_path TEXT
);

CREATE TABLE IF NOT EXISTS audio_tracks (
    id UUID PRIMARY KEY,
    media_id UUID NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    stream_index INTEGER NOT NULL,
    language TEXT NOT NULL,
    codec TEXT NOT NULL,
    channels TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS library_folders (
    id UUID PRIMARY KEY,
    label TEXT NOT NULL,
    path TEXT NOT NULL UNIQUE,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'series', 'music')),
    auto_scan BOOLEAN NOT NULL DEFAULT TRUE,
    scrape_tmdb BOOLEAN NOT NULL DEFAULT TRUE,
    extract_subtitles BOOLEAN NOT NULL DEFAULT TRUE,
    last_scanned TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS indexers (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    protocol TEXT NOT NULL CHECK (protocol IN ('Torznab', 'Newznab')),
    url TEXT NOT NULL,
    api_key_env TEXT NOT NULL,
    categories TEXT NOT NULL,
    priority INTEGER NOT NULL DEFAULT 1,
    enabled BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS download_clients (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    client_type TEXT NOT NULL CHECK (client_type IN ('qBittorrent', 'SABnzbd', 'Transmission')),
    host TEXT NOT NULL,
    port INTEGER NOT NULL,
    category TEXT NOT NULL,
    credentials_env TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS acquisition_queue (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'series', 'music')),
    year INTEGER,
    quality_profile TEXT NOT NULL,
    status TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    size_gb DOUBLE PRECISION DEFAULT 0,
    indexer_id UUID REFERENCES indexers(id) ON DELETE SET NULL,
    client_id UUID REFERENCES download_clients(id) ON DELETE SET NULL,
    release_title TEXT,
    monitored BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('Admin', 'Member', 'Guest')),
    source TEXT NOT NULL,
    password_hash TEXT,
    allowed_libraries TEXT[] NOT NULL DEFAULT ARRAY['movies', 'series', 'music'],
    transcode_allowed BOOLEAN NOT NULL DEFAULT TRUE,
    last_active TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS playback_sessions (
    id UUID PRIMARY KEY,
    media_id UUID NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    ip_address INET NOT NULL,
    method TEXT NOT NULL,
    bitrate_mbps DOUBLE PRECISION DEFAULT 0,
    progress INTEGER DEFAULT 0,
    state TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID PRIMARY KEY,
    category TEXT NOT NULL,
    actor TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_type ON media_items(media_type);
CREATE INDEX IF NOT EXISTS idx_media_tmdb ON media_items(tmdb_id);
CREATE INDEX IF NOT EXISTS idx_queue_status ON acquisition_queue(status);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
`;
}

export function generateRustConfigRs(server: ServerConfig): string {
  const prefix = server.envPrefix.replace(/_$/, '');
  return `use serde::Deserialize;
use std::path::PathBuf;

#[derive(Debug, Clone, Deserialize)]
pub struct VesperConfig {
    pub server: ServerSection,
    pub tls: TlsSection,
    pub database: DatabaseSection,
    pub library: LibrarySection,
    pub transcoding: TranscodeSection,
    pub auth: AuthSection,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ServerSection {
    pub instance_name: String,
    pub host: String,
    pub http_port: u16,
    pub https_port: u16,
    pub public_url: String,
    pub remote_discovery: bool,
    pub metrics_enabled: bool,
    pub metrics_port: u16,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TlsSection {
    pub mode: String, // "acme" | "manual" | "proxy"
    pub cert_path: PathBuf,
    pub key_path: PathBuf,
    pub acme_email: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct DatabaseSection {
    pub backend: String, // "sqlite" | "postgres"
    pub sqlite_path: String,
    pub postgres_url: String,
    pub max_connections: u32,
}

#[derive(Debug, Clone, Deserialize)]
pub struct LibrarySection {
    pub movies_path: PathBuf,
    pub series_path: PathBuf,
    pub music_path: PathBuf,
    pub scan_interval_minutes: u64,
    pub tmdb_language: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TranscodeSection {
    pub backend: String, // "vaapi" | "nvenc" | "software"
    pub device_path: String,
    pub gpu_index: u32,
    pub target_codec: String, // "h264" | "hevc" | "av1"
    pub max_bitrate_mbps: u32,
    pub preset: String,
    pub tone_mapping: String,
    pub allow_hevc_direct_play: bool,
    pub max_concurrent_sessions: u32,
    pub hls_segment_seconds: u32,
    pub subtitle_policy: String,
    pub temp_dir: PathBuf,
    pub throttle_idle: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AuthSection {
    pub provider: String, // "authelia_forward" | "authentik_oidc" | "generic_oidc" | "local"
    pub issuer_url: String,
    pub client_id: String,
    pub redirect_uri: String,
    pub trusted_proxies: String,
    pub header_user: String,
    pub header_email: String,
    pub header_groups: String,
    pub admin_group: String,
    pub allow_local_fallback: bool,
    pub session_ttl_hours: u64,
    pub require_mfa_for_admin: bool,
}

impl VesperConfig {
    /// Load configuration from vesper.toml and override with ${prefix}_<SECTION>_<KEY> env vars.
    pub fn load(config_path: &str) -> anyhow::Result<Self> {
        let settings = config::Config::builder()
            .add_source(config::File::with_name(config_path).required(false))
            .add_source(
                config::Environment::with_prefix("${prefix}")
                    .separator("_")
                    .try_parsing(true),
            )
            .build()?;

        Ok(settings.try_deserialize()?)
    }

    /// Return all configured media library roots for strict path confinement checks.
    pub fn media_roots(&self) -> Vec<PathBuf> {
        vec![
            self.library.movies_path.clone(),
            self.library.series_path.clone(),
            self.library.music_path.clone(),
        ]
    }
}
`;
}

export function generateRustDbRs(): string {
  return `use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct MediaRow {
    pub id: String,
    pub tmdb_id: Option<String>,
    pub title: String,
    pub media_type: String,
    pub year: Option<i64>,
    pub file_path: String,
    pub watched_progress: i64,
}

#[cfg(feature = "sqlite")]
#[derive(Clone)]
pub struct DbPool {
    pub inner: sqlx::SqlitePool,
}

#[cfg(feature = "sqlite")]
impl DbPool {
    pub async fn connect(sqlite_path: &str, max_connections: u32) -> anyhow::Result<Self> {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(max_connections)
            .connect(&format!("sqlite://{sqlite_path}?mode=rwc"))
            .await?;

        sqlx::query(include_str!("../migrations/sqlite/001_init.sql"))
            .execute(&pool)
            .await?;

        Ok(Self { inner: pool })
    }

    pub async fn list_media(&self) -> anyhow::Result<Vec<MediaRow>> {
        let rows = sqlx::query_as::<_, (String, Option<String>, String, String, Option<i64>, String, i64)>(
            "SELECT id, tmdb_id, title, media_type, year, file_path, watched_progress
             FROM media_items ORDER BY added_at DESC"
        )
        .fetch_all(&self.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| MediaRow {
                id: r.0,
                tmdb_id: r.1,
                title: r.2,
                media_type: r.3,
                year: r.4,
                file_path: r.5,
                watched_progress: r.6,
            })
            .collect())
    }

    pub async fn update_progress(&self, id: &str, progress: i64) -> anyhow::Result<()> {
        let clamped = progress.clamp(0, 100);
        sqlx::query("UPDATE media_items SET watched_progress = ? WHERE id = ?")
            .bind(clamped)
            .bind(id)
            .execute(&self.inner)
            .await?;
        Ok(())
    }

    pub async fn lookup_file_path(&self, id: &str) -> anyhow::Result<Option<String>> {
        let row = sqlx::query_scalar::<_, String>("SELECT file_path FROM media_items WHERE id = ?")
            .bind(id)
            .fetch_optional(&self.inner)
            .await?;
        Ok(row)
    }

    pub async fn log_event(&self, id: &str, category: &str, actor: &str, message: &str) -> anyhow::Result<()> {
        sqlx::query("INSERT INTO activity_logs (id, category, actor, message) VALUES (?, ?, ?, ?)")
            .bind(id)
            .bind(category)
            .bind(actor)
            .bind(message)
            .execute(&self.inner)
            .await?;
        Ok(())
    }
}

#[cfg(all(feature = "postgres", not(feature = "sqlite")))]
#[derive(Clone)]
pub struct DbPool {
    pub inner: sqlx::PgPool,
}

#[cfg(all(feature = "postgres", not(feature = "sqlite")))]
impl DbPool {
    pub async fn connect(postgres_url: &str, max_connections: u32) -> anyhow::Result<Self> {
        let pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(max_connections)
            .connect(postgres_url)
            .await?;

        sqlx::raw_sql(include_str!("../migrations/postgres/001_init.sql"))
            .execute(&pool)
            .await?;

        Ok(Self { inner: pool })
    }

    pub async fn list_media(&self) -> anyhow::Result<Vec<MediaRow>> {
        let rows = sqlx::query_as::<_, (uuid::Uuid, Option<String>, String, String, Option<i32>, String, i32)>(
            "SELECT id, tmdb_id, title, media_type, year, file_path, watched_progress
             FROM media_items ORDER BY added_at DESC"
        )
        .fetch_all(&self.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| MediaRow {
                id: r.0.to_string(),
                tmdb_id: r.1,
                title: r.2,
                media_type: r.3,
                year: r.4.map(i64::from),
                file_path: r.5,
                watched_progress: i64::from(r.6),
            })
            .collect())
    }

    pub async fn update_progress(&self, id: &str, progress: i64) -> anyhow::Result<()> {
        let uuid = uuid::Uuid::parse_str(id)?;
        let clamped = progress.clamp(0, 100) as i32;
        sqlx::query("UPDATE media_items SET watched_progress = $1 WHERE id = $2")
            .bind(clamped)
            .bind(uuid)
            .execute(&self.inner)
            .await?;
        Ok(())
    }

    pub async fn lookup_file_path(&self, id: &str) -> anyhow::Result<Option<String>> {
        let uuid = uuid::Uuid::parse_str(id)?;
        let row = sqlx::query_scalar::<_, String>("SELECT file_path FROM media_items WHERE id = $1")
            .bind(uuid)
            .fetch_optional(&self.inner)
            .await?;
        Ok(row)
    }

    pub async fn log_event(&self, id: &str, category: &str, actor: &str, message: &str) -> anyhow::Result<()> {
        let uuid = uuid::Uuid::parse_str(id)?;
        sqlx::query("INSERT INTO activity_logs (id, category, actor, message) VALUES ($1, $2, $3, $4)")
            .bind(uuid)
            .bind(category)
            .bind(actor)
            .bind(message)
            .execute(&self.inner)
            .await?;
        Ok(())
    }
}
`;
}

export function generateRustTranscodeRs(): string {
  return `use crate::config::TranscodeSection;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use tokio::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProbeStream {
    pub index: u32,
    pub codec_type: String,
    pub codec_name: Option<String>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub channels: Option<u32>,
    pub tags: Option<StreamTags>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StreamTags {
    pub language: Option<String>,
    pub title: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProbeResult {
    pub streams: Vec<ProbeStream>,
}

/// Canonicalize a media path and ensure it remains strictly inside configured library roots.
pub fn confine_media_path(raw: &Path, allowed_roots: &[PathBuf]) -> anyhow::Result<PathBuf> {
    let canonical = std::fs::canonicalize(raw)?;
    for root in allowed_roots {
        if let Ok(canonical_root) = std::fs::canonicalize(root) {
            if canonical.starts_with(&canonical_root) {
                return Ok(canonical);
            }
        }
    }
    anyhow::bail!("Requested media path escapes configured library directories")
}

/// Run ffprobe safely using an argument array (no shell interpolation).
pub async fn probe_media(path: &Path) -> anyhow::Result<ProbeResult> {
    let output = Command::new("ffprobe")
        .args([
            "-v", "quiet",
            "-print_format", "json",
            "-show_streams",
        ])
        .arg(path)
        .output()
        .await?;

    if !output.status.success() {
        anyhow::bail!("ffprobe failed with status {}", output.status);
    }

    Ok(serde_json::from_slice(&output.stdout)?)
}

/// Build an FFmpeg HLS transcode command for VAAPI, NVENC, or CPU software encoding.
pub fn build_hls_command(
    cfg: &TranscodeSection,
    input: &Path,
    output_dir: &Path,
) -> Command {
    let mut cmd = Command::new("ffmpeg");
    cmd.args(["-hide_banner", "-loglevel", "warning", "-y"]);

    match cfg.backend.as_str() {
        "vaapi" => {
            cmd.args(["-init_hw_device", &format!("vaapi=va:{}", cfg.device_path)]);
            cmd.args(["-filter_hw_device", "va"]);
            if cfg.tone_mapping == "opencl" {
                cmd.args(["-init_hw_device", "opencl=ocl@va"]);
            }
            cmd.args(["-hwaccel", "vaapi", "-hwaccel_output_format", "vaapi"]);
        }
        "nvenc" => {
            cmd.args([
                "-hwaccel", "cuda",
                "-hwaccel_device", &cfg.gpu_index.to_string(),
                "-hwaccel_output_format", "cuda",
            ]);
        }
        _ => {}
    }

    cmd.arg("-i").arg(input);

    let vf = match (cfg.backend.as_str(), cfg.tone_mapping.as_str()) {
        ("vaapi", "opencl") => {
            "hwmap=derive_device=opencl,tonemap_opencl=tonemap=bt2390:format=nv12,hwmap=derive_device=vaapi:reverse=1"
        }
        ("vaapi", _) => "scale_vaapi=format=nv12:w=1920:h=-2",
        ("nvenc", "cuda") => "tonemap_cuda=tonemap=bt2390:format=nv12",
        ("nvenc", _) => "scale_cuda=w=1920:h=-2:format=nv12",
        _ => "scale=1920:-2",
    };
    cmd.args(["-vf", vf]);

    let encoder = match (cfg.backend.as_str(), cfg.target_codec.as_str()) {
        ("vaapi", codec) => format!("{codec}_vaapi"),
        ("nvenc", codec) => format!("{codec}_nvenc"),
        (_, "av1") => "libsvtav1".to_string(),
        (_, "hevc") => "libx265".to_string(),
        _ => "libx264".to_string(),
    };

    cmd.args(["-c:v", &encoder]);
    let bitrate = format!("{}M", cfg.max_bitrate_mbps);
    let bufsize = format!("{}M", cfg.max_bitrate_mbps * 2);

    if cfg.backend == "nvenc" {
        let preset = match cfg.preset.as_str() {
            "performance" => "p2",
            "quality" => "p6",
            _ => "p4",
        };
        cmd.args(["-preset", preset, "-rc", "vbr", "-cq", "23", "-b:v", &bitrate, "-maxrate", &bitrate, "-bufsize", &bufsize]);
    } else if cfg.backend == "vaapi" {
        cmd.args(["-qp", "22", "-b:v", &bitrate, "-maxrate", &bitrate]);
    } else {
        cmd.args(["-preset", "veryfast", "-crf", "21", "-maxrate", &bitrate]);
    }

    cmd.args(["-c:a", "aac", "-b:a", "192k", "-ac", "2"]);
    cmd.args([
        "-f", "hls",
        "-hls_time", &cfg.hls_segment_seconds.to_string(),
        "-hls_playlist_type", "event",
        "-hls_segment_filename", &output_dir.join("seg_%05d.m4s").to_string_lossy(),
    ]);
    cmd.arg(output_dir.join("master.m3u8"));
    cmd
}

/// Extract an embedded text subtitle track into WebVTT for instant browser playback.
pub async fn extract_subtitle_webvtt(
    input: &Path,
    subtitle_index: u32,
    out_path: &Path,
) -> anyhow::Result<()> {
    if let Some(parent) = out_path.parent() {
        tokio::fs::create_dir_all(parent).await?;
    }

    let status = Command::new("ffmpeg")
        .args(["-hide_banner", "-loglevel", "error", "-y"])
        .arg("-i")
        .arg(input)
        .args(["-map", &format!("0:s:{subtitle_index}"), "-c:s", "webvtt"])
        .arg(out_path)
        .status()
        .await?;

    if !status.success() {
        anyhow::bail!("Subtitle extraction failed with status {status}");
    }
    Ok(())
}
`;
}

export function generateRustTmdbRs(): string {
  return `use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct TmdbMatch {
    pub tmdb_id: String,
    pub title: String,
    pub media_type: String,
    pub year: Option<i64>,
    pub rating: f64,
    pub overview: String,
    pub poster_url: Option<String>,
    pub backdrop_url: Option<String>,
}

#[derive(Debug, Deserialize)]
struct TmdbResponse {
    results: Vec<TmdbRawItem>,
}

#[derive(Debug, Deserialize)]
struct TmdbRawItem {
    id: i64,
    media_type: Option<String>,
    title: Option<String>,
    name: Option<String>,
    release_date: Option<String>,
    first_air_date: Option<String>,
    vote_average: Option<f64>,
    overview: Option<String>,
    poster_path: Option<String>,
    backdrop_path: Option<String>,
}

pub struct TmdbClient {
    http: reqwest::Client,
    api_key: String,
    language: String,
}

impl TmdbClient {
    pub fn from_env(prefix: &str, language: String) -> Option<Self> {
        let var_name = format!("{prefix}TMDB_API_KEY");
        let api_key = std::env::var(var_name).ok()?.trim().to_string();
        if api_key.is_empty() {
            return None;
        }
        Some(Self {
            http: reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(8))
                .build()
                .ok()?,
            api_key,
            language,
        })
    }

    pub async fn search_multi(&self, query: &str) -> anyhow::Result<Vec<TmdbMatch>> {
        let mut req = self
            .http
            .get("https://api.themoviedb.org/3/search/multi")
            .query(&[
                ("query", query),
                ("language", self.language.as_str()),
                ("include_adult", "false"),
            ]);

        if self.api_key.starts_with("eyJ") {
            req = req.bearer_auth(&self.api_key);
        } else {
            req = req.query(&[("api_key", self.api_key.as_str())]);
        }

        let payload: TmdbResponse = req.send().await?.error_for_status()?.json().await?;
        let matches = payload
            .results
            .into_iter()
            .filter(|r| matches!(r.media_type.as_deref(), Some("movie") | Some("tv")))
            .take(10)
            .map(|r| {
                let is_tv = r.media_type.as_deref() == Some("tv");
                let year = if is_tv { r.first_air_date } else { r.release_date }
                    .and_then(|d| d.get(0..4)?.parse::<i64>().ok());
                TmdbMatch {
                    tmdb_id: r.id.to_string(),
                    title: if is_tv { r.name } else { r.title }.unwrap_or_default(),
                    media_type: if is_tv { "series" } else { "movie" }.to_string(),
                    year,
                    rating: r.vote_average.unwrap_or(0.0),
                    overview: r.overview.unwrap_or_default(),
                    poster_url: r.poster_path.map(|p| format!("https://image.tmdb.org/t/p/w500{p}")),
                    backdrop_url: r.backdrop_path.map(|p| format!("https://image.tmdb.org/t/p/w1280{p}")),
                }
            })
            .collect();

        Ok(matches)
    }
}
`;
}

export function generateRustAuthRs(): string {
  return `use crate::config::AuthSection;
use axum::http::{HeaderMap, StatusCode};
use std::net::IpAddr;

#[derive(Debug, Clone, serde::Serialize)]
pub struct AuthenticatedUser {
    pub username: String,
    pub email: Option<String>,
    pub groups: Vec<String>,
    pub is_admin: bool,
    pub provider: String,
}

/// Check whether the connecting peer IP belongs to a configured trusted reverse proxy CIDR.
pub fn is_trusted_proxy(peer: IpAddr, cidrs_csv: &str) -> bool {
    for raw in cidrs_csv.split(',').map(str::trim).filter(|s| !s.is_empty()) {
        if let Some((addr_str, prefix_str)) = raw.split_once('/') {
            if let (Ok(net_ip), Ok(bits)) = (addr_str.parse::<IpAddr>(), prefix_str.parse::<u8>()) {
                match (peer, net_ip) {
                    (IpAddr::V4(p), IpAddr::V4(n)) if bits <= 32 => {
                        let mask = if bits == 0 { 0 } else { u32::MAX << (32 - bits) };
                        if (u32::from(p) & mask) == (u32::from(n) & mask) {
                            return true;
                        }
                    }
                    (IpAddr::V6(p), IpAddr::V6(n)) if bits <= 128 => {
                        let mask = if bits == 0 { 0 } else { u128::MAX << (128 - bits) };
                        if (u128::from(p) & mask) == (u128::from(n) & mask) {
                            return true;
                        }
                    }
                    _ => {}
                }
            }
        }
    }
    false
}

/// Resolve caller identity from Authelia/Authentik ForwardAuth headers only when sent via a trusted proxy.
pub fn extract_forward_auth_user(
    cfg: &AuthSection,
    headers: &HeaderMap,
    peer_ip: IpAddr,
) -> Result<AuthenticatedUser, StatusCode> {
    if !is_trusted_proxy(peer_ip, &cfg.trusted_proxies) {
        return Err(StatusCode::FORBIDDEN);
    }

    let username = headers
        .get(&cfg.header_user)
        .and_then(|v| v.to_str().ok())
        .filter(|s| !s.trim().is_empty())
        .ok_or(StatusCode::UNAUTHORIZED)?
        .trim()
        .to_string();

    let email = headers
        .get(&cfg.header_email)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.trim().to_string());

    let groups: Vec<String> = headers
        .get(&cfg.header_groups)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.split(',').map(|g| g.trim().to_string()).collect())
        .unwrap_or_default();

    let is_admin = groups.iter().any(|g| g == &cfg.admin_group);

    Ok(AuthenticatedUser {
        username,
        email,
        groups,
        is_admin,
        provider: cfg.provider.clone(),
    })
}
`;
}

export function generateRustAutomationRs(): string {
  return `use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReleaseCandidate {
    pub title: String,
    pub indexer: String,
    pub size_bytes: u64,
    pub download_url: String,
}

/// Query a Torznab / Newznab indexer (e.g., Prowlarr or NZBGeek) for matching releases.
pub async fn query_torznab(
    http: &reqwest::Client,
    indexer_url: &str,
    api_key: &str,
    query: &str,
    categories: &str,
) -> anyhow::Result<Vec<ReleaseCandidate>> {
    let body = http
        .get(indexer_url)
        .query(&[
            ("t", "search"),
            ("q", query),
            ("cat", categories),
            ("apikey", api_key),
        ])
        .send()
        .await?
        .error_for_status()?
        .text()
        .await?;

    // Full RSS/XML parsing can use quick-xml; return placeholder candidate summary count here.
    let _len = body.len();
    Ok(vec![])
}

/// Send a torrent magnet/URL to qBittorrent WebUI v2 API.
pub async fn send_to_qbittorrent(
    http: &reqwest::Client,
    base_url: &str,
    username: &str,
    password: &str,
    download_url: &str,
    category: &str,
) -> anyhow::Result<()> {
    http.post(format!("{base_url}/api/v2/auth/login"))
        .form(&[("username", username), ("password", password)])
        .send()
        .await?
        .error_for_status()?;

    http.post(format!("{base_url}/api/v2/torrents/add"))
        .form(&[("urls", download_url), ("category", category)])
        .send()
        .await?
        .error_for_status()?;

    Ok(())
}

/// Import a completed download into the library via atomic hardlink (falling back to copy across filesystems).
pub fn hardlink_or_copy(src: &Path, dest: &Path) -> anyhow::Result<()> {
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent)?;
    }
    if std::fs::hard_link(src, dest).is_err() {
        std::fs::copy(src, dest)?;
    }
    Ok(())
}
`;
}

export function generateRustScannerRs(): string {
  return `use notify::{Config, Event, RecommendedWatcher, RecursiveMode, Watcher};
use std::path::{Path, PathBuf};
use tokio::sync::mpsc;

const VIDEO_EXTS: &[&str] = &["mkv", "mp4", "mov", "m4v", "webm"];
const AUDIO_EXTS: &[&str] = &["flac", "mp3", "m4a", "opus", "wav"];

pub fn is_media_file(path: &Path) -> bool {
    let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
        return false;
    };
    let lower = ext.to_ascii_lowercase();
    VIDEO_EXTS.contains(&lower.as_str()) || AUDIO_EXTS.contains(&lower.as_str())
}

/// Recursively discover media files inside configured library folders.
pub fn scan_directory(root: &Path) -> Vec<PathBuf> {
    let mut found = Vec::new();
    let Ok(entries) = std::fs::read_dir(root) else {
        return found;
    };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_dir() {
            found.extend(scan_directory(&p));
        } else if is_media_file(&p) {
            found.push(p);
        }
    }
    found
}

/// Start a filesystem watcher that pushes newly created or renamed media paths onto a channel.
pub fn spawn_library_watcher(
    roots: Vec<PathBuf>,
) -> anyhow::Result<(RecommendedWatcher, mpsc::Receiver<PathBuf>)> {
    let (tx, rx) = mpsc::channel(128);
    let mut watcher = RecommendedWatcher::new(
        move |res: Result<Event, notify::Error>| {
            if let Ok(event) = res {
                for path in event.paths {
                    if is_media_file(&path) {
                        let _ = tx.try_send(path);
                    }
                }
            }
        },
        Config::default(),
    )?;

    for root in roots {
        if root.exists() {
            watcher.watch(&root, RecursiveMode::Recursive)?;
        }
    }
    Ok((watcher, rx))
}
`;
}

export function generateRustMain(server: ServerConfig, transcode: TranscodeConfig, auth: AuthConfig): string {
  return `mod auth;
mod automation;
mod config;
mod db;
mod scanner;
mod tmdb;
mod transcode;

use crate::{config::VesperConfig, db::DbPool, tmdb::TmdbClient};
use axum::{
    extract::{ConnectInfo, Path, Query, State},
    http::{header, HeaderMap, StatusCode},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde::Deserialize;
use std::{net::SocketAddr, path::PathBuf, sync::Arc};
use tower_http::{cors::CorsLayer, trace::TraceLayer};

#[derive(Clone)]
struct AppState {
    config: Arc<VesperConfig>,
    db: DbPool,
    tmdb: Option<Arc<TmdbClient>>,
    http: reqwest::Client,
}

#[derive(Deserialize)]
struct SearchQuery {
    q: String,
}

#[derive(Deserialize)]
struct ProgressBody {
    progress: i64,
}

#[derive(Deserialize)]
struct ExtractSubtitleBody {
    track_index: u32,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt::init();

    let cfg = VesperConfig::load("/etc/vesper/vesper.toml").unwrap_or_else(|_| VesperConfig {
        server: config::ServerSection {
            instance_name: "${server.instanceName}".into(),
            host: "${server.host}".into(),
            http_port: ${server.httpPort},
            https_port: ${server.httpsPort},
            public_url: "${server.publicUrl}".into(),
            remote_discovery: ${server.enableRemoteDiscovery},
            metrics_enabled: ${server.enableMetrics},
            metrics_port: ${server.metricsPort},
        },
        tls: config::TlsSection {
            mode: "${server.sslMode}".into(),
            cert_path: PathBuf::from("${server.sslCertPath}"),
            key_path: PathBuf::from("${server.sslKeyPath}"),
            acme_email: "${server.acmeEmail}".into(),
        },
        database: config::DatabaseSection {
            backend: "${server.dbBackend}".into(),
            sqlite_path: "${server.sqlitePath}".into(),
            postgres_url: std::env::var("${server.envPrefix}DATABASE_POSTGRES_URL").unwrap_or_default(),
            max_connections: ${server.postgresPoolSize},
        },
        library: config::LibrarySection {
            movies_path: PathBuf::from("${server.mediaMoviesPath}"),
            series_path: PathBuf::from("${server.mediaSeriesPath}"),
            music_path: PathBuf::from("${server.mediaMusicPath}"),
            scan_interval_minutes: ${server.tmdbScanIntervalMins},
            tmdb_language: "${server.tmdbLanguage}".into(),
        },
        transcoding: config::TranscodeSection {
            backend: "${transcode.backend}".into(),
            device_path: "${transcode.devicePath}".into(),
            gpu_index: ${transcode.gpuIndex},
            target_codec: "${transcode.targetCodec}".into(),
            max_bitrate_mbps: ${transcode.maxBitrateMbps},
            preset: "${transcode.preset}".into(),
            tone_mapping: "${transcode.toneMapping}".into(),
            allow_hevc_direct_play: ${transcode.allowHevcDirectPlay},
            max_concurrent_sessions: ${transcode.maxConcurrentSessions},
            hls_segment_seconds: ${transcode.segmentDurationSec},
            subtitle_policy: "${transcode.subtitlePolicy}".into(),
            temp_dir: PathBuf::from("${transcode.tempDir}"),
            throttle_idle: ${transcode.throttleIdle},
        },
        auth: config::AuthSection {
            provider: "${auth.provider}".into(),
            issuer_url: "${auth.issuerUrl}".into(),
            client_id: "${auth.clientId}".into(),
            redirect_uri: "${auth.redirectUri}".into(),
            trusted_proxies: "${auth.trustedProxies}".into(),
            header_user: "${auth.headerUser}".into(),
            header_email: "${auth.headerEmail}".into(),
            header_groups: "${auth.headerGroups}".into(),
            admin_group: "${auth.adminGroup}".into(),
            allow_local_fallback: ${auth.allowLocalFallback},
            session_ttl_hours: ${auth.sessionTtlHours},
            require_mfa_for_admin: ${auth.requireMfaForAdmin},
        },
    });

    #[cfg(feature = "sqlite")]
    let db = DbPool::connect(&cfg.database.sqlite_path, cfg.database.max_connections).await?;
    #[cfg(all(feature = "postgres", not(feature = "sqlite")))]
    let db = DbPool::connect(&cfg.database.postgres_url, cfg.database.max_connections).await?;

    let tmdb = TmdbClient::from_env("${server.envPrefix}", cfg.library.tmdb_language.clone()).map(Arc::new);

    let (_watcher, mut scan_rx) = scanner::spawn_library_watcher(cfg.media_roots())?;
    tokio::spawn(async move {
        while let Some(path) = scan_rx.recv().await {
            tracing::info!("Detected media file change: {:?}", path);
        }
    });

    let state = AppState {
        config: Arc::new(cfg.clone()),
        db,
        tmdb,
        http: reqwest::Client::new(),
    };

    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/auth/whoami", get(whoami))
        .route("/api/media", get(list_media))
        .route("/api/media/:id/progress", post(update_progress))
        .route("/api/probe/:id", get(probe_item))
        .route("/api/stream/:id/master.m3u8", get(start_hls_stream))
        .route("/api/subtitles/:id/extract", post(extract_subtitle))
        .route("/api/tmdb/search", get(tmdb_search))
        .route("/api/scanner/scan", post(trigger_scan))
        .layer(CorsLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let http_addr: SocketAddr = format!("{}:{}", cfg.server.host, cfg.server.http_port).parse()?;
    tracing::info!("Vesper listening on http://{} (db={}, hw={})", http_addr, cfg.database.backend, cfg.transcoding.backend);

    if cfg.tls.mode == "manual" {
        let https_addr: SocketAddr = format!("{}:{}", cfg.server.host, cfg.server.https_port).parse()?;
        let rustls = axum_server::tls_rustls::RustlsConfig::from_pem_file(&cfg.tls.cert_path, &cfg.tls.key_path).await?;
        axum_server::bind_rustls(https_addr, rustls)
            .serve(app.into_make_service_with_connect_info::<SocketAddr>())
            .await?;
    } else {
        let listener = tokio::net::TcpListener::bind(http_addr).await?;
        axum::serve(listener, app.into_make_service_with_connect_info::<SocketAddr>()).await?;
    }

    Ok(())
}

async fn health(State(state): State<AppState>) -> impl IntoResponse {
    Json(serde_json::json!({
        "status": "ok",
        "database": state.config.database.backend,
        "transcoding": state.config.transcoding.backend,
        "tmdbConfigured": state.tmdb.is_some(),
    }))
}

async fn whoami(
    State(state): State<AppState>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, StatusCode> {
    let user = auth::extract_forward_auth_user(&state.config.auth, &headers, addr.ip())?;
    Ok(Json(user))
}

async fn list_media(State(state): State<AppState>) -> Result<impl IntoResponse, StatusCode> {
    let items = state.db.list_media().await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(items))
}

async fn update_progress(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<ProgressBody>,
) -> Result<impl IntoResponse, StatusCode> {
    state.db.update_progress(&id, body.progress).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(StatusCode::NO_CONTENT)
}

async fn probe_item(State(state): State<AppState>, Path(id): Path<String>) -> Result<impl IntoResponse, StatusCode> {
    let raw_path = state.db.lookup_file_path(&id).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?.ok_or(StatusCode::NOT_FOUND)?;
    let safe_path = transcode::confine_media_path(&PathBuf::from(raw_path), &state.config.media_roots()).map_err(|_| StatusCode::FORBIDDEN)?;
    let info = transcode::probe_media(&safe_path).await.map_err(|_| StatusCode::BAD_GATEWAY)?;
    Ok(Json(info))
}

async fn start_hls_stream(State(state): State<AppState>, Path(id): Path<String>) -> Result<impl IntoResponse, StatusCode> {
    let raw_path = state.db.lookup_file_path(&id).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?.ok_or(StatusCode::NOT_FOUND)?;
    let safe_path = transcode::confine_media_path(&PathBuf::from(raw_path), &state.config.media_roots()).map_err(|_| StatusCode::FORBIDDEN)?;

    let out_dir = state.config.transcoding.temp_dir.join(&id);
    tokio::fs::create_dir_all(&out_dir).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let mut cmd = transcode::build_hls_command(&state.config.transcoding, &safe_path, &out_dir);
    let _child = cmd.spawn().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let manifest = out_dir.join("master.m3u8");
    for _ in 0..20 {
        if let Ok(content) = tokio::fs::read_to_string(&manifest).await {
            return Ok(([(header::CONTENT_TYPE, "application/vnd.apple.mpegurl")], content).into_response());
        }
        tokio::time::sleep(std::time::Duration::from_millis(250)).await;
    }
    Err(StatusCode::ACCEPTED)
}

async fn extract_subtitle(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<ExtractSubtitleBody>,
) -> Result<impl IntoResponse, StatusCode> {
    let raw_path = state.db.lookup_file_path(&id).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?.ok_or(StatusCode::NOT_FOUND)?;
    let safe_path = transcode::confine_media_path(&PathBuf::from(raw_path), &state.config.media_roots()).map_err(|_| StatusCode::FORBIDDEN)?;
    let out_path = state.config.transcoding.temp_dir.join("subtitles").join(format!("{}_{}.vtt", id, body.track_index));

    transcode::extract_subtitle_webvtt(&safe_path, body.track_index, &out_path).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(serde_json::json!({ "id": id, "track": body.track_index, "format": "webvtt", "status": "ready" })))
}

async fn tmdb_search(State(state): State<AppState>, Query(query): Query<SearchQuery>) -> Result<impl IntoResponse, StatusCode> {
    let Some(client) = &state.tmdb else {
        return Ok(Json(serde_json::json!({ "configured": false, "results": [] })));
    };
    let trimmed = query.q.trim();
    if trimmed.len() < 2 || trimmed.len() > 100 {
        return Err(StatusCode::BAD_REQUEST);
    }
    let results = client.search_multi(trimmed).await.map_err(|_| StatusCode::BAD_GATEWAY)?;
    Ok(Json(serde_json::json!({ "configured": true, "results": results })))
}

async fn trigger_scan(State(state): State<AppState>) -> impl IntoResponse {
    let mut count = 0usize;
    for root in state.config.media_roots() {
        count += scanner::scan_directory(&root).len();
    }
    let _ = &state.http;
    Json(serde_json::json!({ "discovered": count }))
}
`;
}
