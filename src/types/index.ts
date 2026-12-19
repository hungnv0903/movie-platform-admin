export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  is_public: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Country {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  is_public: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Actor {
  _id: string;
  name: string;
  slug?: string;
  avatar?: string;
  bio?: string;
  birth_date?: string;
  nationality?: string;
  is_public: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EpisodeData {
  name: string;
  slug: string;
  filename?: string;
  link_embed: string;
  link_m3u8: string;
}

export interface ServerEpisode {
  server_name: string;
  server_data: EpisodeData[];
}

export interface Movie {
  _id: string;
  name: string;
  slug: string;
  origin_name?: string;
  content?: string;
  description?: string;
  type?: string;
  status?: string;
  thumb_url?: string;
  poster_url?: string;
  backdrop_url?: string;
  galleries?: string[];
  is_public: boolean;
  is_copyright?: boolean;
  sub_docquyen?: boolean;
  chieurap?: boolean;
  trailer_url?: string;
  time?: string;
  episode_current?: string;
  episode_total?: string;
  quality?: string;
  lang?: string;
  notify?: string;
  showtimes?: string;
  year?: number;
  view?: number;
  actor?: string[];
  actor_refs?: Actor[];
  director?: string[];
  category?: Category[];
  country?: Country[];
  episodes?: ServerEpisode[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthProviderInfo {
  provider: 'google' | 'facebook' | 'github';
  provider_id: string;
  email?: string;
  linked_at?: string;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  name?: string;
  gender?: 'male' | 'female' | 'other';
  avatar?: string;
  role: 'user' | 'admin';
  is_active: boolean;
  email_verified?: boolean;
  auth_providers?: AuthProviderInfo[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CrawlerHistory {
  _id: string;
  task_type?: string;
  type?: string;
  page?: number;
  slug?: string;
  status?: 'pending' | 'success' | 'failed';
  is_success?: boolean;
  synced?: number;
  failed?: number;
  total?: number;
  totalMovies?: number;
  successCount?: number;
  failedCount?: number;
  duration_ms?: number;
  message?: string;
  details?: unknown;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FilmReport {
  _id: string;
  user_id?: string | User | null;
  movie_id: string | Movie;
  movie_slug?: string;
  episode_slug?: string;
  issue_type: string;
  description?: string;
  status: 'pending' | 'resolved' | 'ignored';
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  movie_slug: string;
  movie_id?: string | Movie;
  user_id: User;
  content: string;
  parent_comment_id?: string | null;
  rating?: number;
  up_votes: number;
  down_votes: number;
  is_approved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RatingItem {
  _id: string;
  user_id: User;
  movie_id: Movie | string;
  score: number;
  content?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TypeAvatar {
  _id: string;
  name: string;
  description?: string;
  is_public: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ImgAvatar {
  _id: string;
  type_avatar_id: string | TypeAvatar;
  image_url: string;
  is_public: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginatedResponse<T> {
  items?: T[];
  data?: T[];
  total: number;
  page: number;
  totalPages: number;
  limit?: number;
}

export interface RedisInfo {
  connected?: boolean;
  db_size?: number;
  redis_version?: string;
  used_memory_human?: string;
  uptime_seconds?: number;
  hit_rate?: number;
  keyspace_hits?: number;
  keyspace_misses?: number;
  [key: string]: unknown;
}

export interface Role {
  _id: string;
  name: string;
  description?: string;
  permissions: string[];
  is_system?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PermissionItem {
  key: string;
  label?: string;
  description?: string;
  module?: string;
}

export interface RedisKeyItem {
  key: string;
  type?: string;
  ttl?: number;
}

