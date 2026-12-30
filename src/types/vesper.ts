export type MediaType = 'movie' | 'series' | 'music';

export type ActiveView =
  | 'overview'
  | 'library'
  | 'automation'
  | 'activity'
  | 'scanner'
  | 'transcoding'
  | 'users'
  | 'deploy';

export interface SubtitleTrack {
  id: string;
  language: string;
  code: string;
  codec: 'SRT' | 'ASS' | 'PGS' | 'WebVTT';
  source: 'Embedded' | 'External';
  forced?: boolean;
  extracted: boolean;
  sampleCue: string;
}

export interface AudioTrack {
  id: string;
  language: string;
  codec: string;
  channels: string;
  default?: boolean;
}

export interface MediaItem {
  id: string;
  tmdbId: string;
  title: string;
  type: MediaType;
  year: number;
  runtime: string;
  quality: '2160p Remux' | '2160p HDR10' | '1080p BluRay' | '1080p WEB-DL' | 'FLAC 24-bit';
  videoCodec: string;
  fileSizeGb: number;
  container: 'MKV' | 'MP4' | 'FLAC';
  rating: number;
  genres: string[];
  directorOrArtist: string;
  overview: string;
  addedAt: string;
  monitored: boolean;
  watchedProgress: number; // 0..100
  filePath: string;
  imageUrl?: string;
  backdropUrl?: string;
  accentTint: string;
  seasons?: number;
  episodes?: number;
  tracks?: number;
  subtitles: SubtitleTrack[];
  audioTracks: AudioTrack[];
}

export type AcquisitionStatus =
  | 'downloading'
  | 'queued'
  | 'searching'
  | 'completed'
  | 'paused'
  | 'wanted';

export interface AcquisitionItem {
  id: string;
  title: string;
  type: MediaType;
  year: number;
  qualityProfile: 'Remux 2160p' | 'WEB-DL 1080p' | 'Bluray 1080p' | 'FLAC Lossless';
  status: AcquisitionStatus;
  progress: number;
  sizeGb: number;
  speedMbps: number;
  indexer: string;
  client: string;
  monitored: boolean;
  releaseTitle: string;
  eta: string;
}

export interface IndexerConfig {
  id: string;
  name: string;
  protocol: 'Torznab' | 'Newznab';
  url: string;
  categories: string;
  enabled: boolean;
  priority: number;
}

export interface DownloadClientConfig {
  id: string;
  name: string;
  type: 'qBittorrent' | 'SABnzbd' | 'Transmission';
  host: string;
  port: number;
  category: string;
  enabled: boolean;
}

export type HwAccelBackend = 'vaapi' | 'nvenc' | 'software';
export type VideoCodecTarget = 'h264' | 'hevc' | 'av1';

export interface TranscodeConfig {
  backend: HwAccelBackend;
  devicePath: string;
  gpuIndex: number;
  targetCodec: VideoCodecTarget;
  maxBitrateMbps: number;
  preset: 'performance' | 'balanced' | 'quality';
  toneMapping: 'none' | 'opencl' | 'vulkan' | 'cuda';
  allowHevcDirectPlay: boolean;
  maxConcurrentSessions: number;
  segmentDurationSec: number;
  subtitlePolicy: 'extract_webvtt' | 'prefer_external' | 'burn_pgs';
  tempDir: string;
  throttleIdle: boolean;
}

export type AuthProviderType = 'authelia_forward' | 'authentik_oidc' | 'generic_oidc' | 'local';

export interface AuthConfig {
  provider: AuthProviderType;
  issuerUrl: string;
  clientId: string;
  redirectUri: string;
  trustedProxies: string;
  headerUser: string;
  headerEmail: string;
  headerGroups: string;
  adminGroup: string;
  allowLocalFallback: boolean;
  sessionTtlHours: number;
  requireMfaForAdmin: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: 'Admin' | 'Member' | 'Guest';
  source: 'Authelia' | 'Authentik' | 'OIDC' | 'Local';
  libraries: ('Movies' | 'Series' | 'Music')[];
  lastActive: string;
  transcodeAllowed: boolean;
}

export interface RemoteClient {
  id: string;
  name: string;
  platform: 'Apple TV' | 'Android TV' | 'iOS' | 'Web' | 'Desktop';
  user: string;
  playbackMode: 'Direct Play' | 'VAAPI' | 'NVENC' | 'Idle';
  lastSeen: string;
  ipAddress: string;
}

export type DbBackend = 'sqlite' | 'postgres';
export type SslMode = 'acme' | 'manual' | 'proxy';
export type DeployTarget = 'local' | 'gcp';

export interface ServerConfig {
  instanceName: string;
  host: string;
  httpPort: number;
  httpsPort: number;
  metricsPort: number;
  publicUrl: string;
  envPrefix: string;
  dbBackend: DbBackend;
  sqlitePath: string;
  postgresUrl: string;
  postgresPoolSize: number;
  sslMode: SslMode;
  sslCertPath: string;
  sslKeyPath: string;
  acmeEmail: string;
  tmdbLanguage: string;
  tmdbScanIntervalMins: number;
  mediaMoviesPath: string;
  mediaSeriesPath: string;
  mediaMusicPath: string;
  enableRemoteDiscovery: boolean;
  enableMetrics: boolean;
  deployTarget: DeployTarget;
  gcpRegion: string;
  gcpMachineType: string;
  gcpGpuType: 'none' | 'nvidia-tesla-t4' | 'nvidia-l4';
}

export interface StreamSession {
  id: string;
  mediaId: string;
  title: string;
  user: string;
  client: string;
  ipAddress: string;
  method: 'Direct Play' | 'VAAPI' | 'NVENC' | 'Software';
  videoStream: string;
  audioStream: string;
  subtitleStream: string;
  bitrateMbps: number;
  progress: number;
  state: 'playing' | 'paused';
}

export type ActivityCategory = 'playback' | 'metadata' | 'automation' | 'auth' | 'scanner';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  category: ActivityCategory;
  actor: string;
  message: string;
}

export interface LibraryFolder {
  id: string;
  label: string;
  path: string;
  type: MediaType;
  autoScan: boolean;
  scrapeTmdb: boolean;
  extractSubtitles: boolean;
  itemCount: number;
  lastScanned: string;
}

export interface UnmatchedFile {
  id: string;
  fileName: string;
  filePath: string;
  folderType: MediaType;
  sizeGb: number;
  suggestedTitle: string;
  suggestedYear: number;
  suggestedTmdbId: string;
}

export interface TmdbSearchResult {
  tmdbId: string;
  title: string;
  type: 'movie' | 'series';
  year: number;
  rating: number;
  overview: string;
  posterUrl?: string;
  backdropUrl?: string;
}
