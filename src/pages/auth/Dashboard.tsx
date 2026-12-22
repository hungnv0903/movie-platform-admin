import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, Button, Space, Tag, Progress, Avatar, Segmented, Tooltip as AntTooltip } from 'antd';
import {
  Film,
  Users,
  Bot,
  AlertCircle,
  Eye,
  Activity,
  ArrowRight,
  MessageSquare,
  Star,
  Database,
  SlidersHorizontal,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { useFilms, useMovieViewStats } from '@hooks/useFilms';
import { useActors } from '@hooks/useActors';
import { useUsers } from '@hooks/useUsers';
import { useCategories } from '@hooks/useCategories';
import { useCountries } from '@hooks/useCountries';
import { useCrawlerDashboard, useCrawlerHistory } from '@hooks/useCrawler';
import { useFilmReports } from '@hooks/useFilmReports';
import { useComments, useRatings } from '@hooks/useComments';
import { useRedisInfo } from '@hooks/useRedis';
import { useAdminSlider } from '@hooks/useSliders';
import { CrawlerHistory, Movie } from '@types';

const FRONTEND_URL =
  (import.meta as { env?: { VITE_FRONTEND_URL?: string } }).env?.VITE_FRONTEND_URL ||
  'http://localhost:3005';

const MOVIE_TYPE_META: Record<string, { label: string; color: string }> = {
  series: { label: 'Phim bộ', color: '#8b5cf6' },
  single: { label: 'Phim lẻ', color: '#06b6d4' },
  hoathinh: { label: 'Hoạt hình', color: '#ec4899' },
  tvshows: { label: 'TV Shows', color: '#f59e0b' },
};

const ISSUE_LABELS: Record<string, { label: string; color: string }> = {
  link_die: { label: 'Hỏng link', color: 'red' },
  broken_link: { label: 'Hỏng link', color: 'red' },
  sai_tap: { label: 'Sai / trùng tập', color: 'purple' },
  wrong_episode: { label: 'Sai / trùng tập', color: 'purple' },
  sai_phu_de: { label: 'Lỗi phụ đề', color: 'volcano' },
  subtitle_issue: { label: 'Lỗi phụ đề', color: 'volcano' },
  sai_phim: { label: 'Sai phim', color: 'magenta' },
  audio_issue: { label: 'Lỗi âm thanh', color: 'orange' },
  poor_quality: { label: 'Chất lượng kém', color: 'blue' },
  khac: { label: 'Khác', color: 'default' },
  other: { label: 'Khác', color: 'default' },
};

function getCrawlerTaskMeta(taskType?: string): { label: string; color: string } {
  switch (taskType) {
    case 'recent_movies':
      return { label: 'Phim mới', color: 'blue' };
    case 'cinema_movies':
      return { label: 'Chiếu rạp', color: 'orange' };
    case 'category_movies':
      return { label: 'Theo thể loại', color: 'cyan' };
    case 'country_movies':
      return { label: 'Theo quốc gia', color: 'geekblue' };
    case 'movie_detail':
      return { label: 'Chi tiết phim', color: 'purple' };
    case 'taxonomies':
      return { label: 'Thể loại & QG', color: 'gold' };
    default:
      return { label: taskType || 'Phim mới', color: 'default' };
  }
}

function formatRelativeTime(value?: string): string {
  if (!value) return '—';
  const ts = new Date(value).getTime();
  if (Number.isNaN(ts)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return new Date(value).toLocaleDateString('vi-VN');
}

function formatUptime(seconds?: number): string {
  if (!seconds || seconds <= 0) return 'Đang hoạt động';
  if (seconds >= 86400) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    return hours > 0 ? `${days}n ${hours}g` : `${days} ngày`;
  }
  if (seconds >= 3600) {
    return `${Math.floor(seconds / 3600)} giờ`;
  }
  return `${Math.max(1, Math.floor(seconds / 60))} phút`;
}

function getMovieTitle(movie: Movie | string | undefined): string {
  if (!movie) return 'Không rõ phim';
  if (typeof movie === 'string') return movie;
  return movie.name || movie.slug || 'Không rõ phim';
}

function getMovieSlug(movie: Movie | string | undefined, fallback?: string): string | undefined {
  if (fallback) return fallback;
  if (movie && typeof movie === 'object') return movie.slug;
  return undefined;
}

function getMovieThumb(movie: Movie | string | undefined): string | undefined {
  if (movie && typeof movie === 'object') return movie.thumb_url || movie.poster_url;
  return undefined;
}

function formatDuration(ms?: number): string {
  if (ms === undefined || ms === null) return '';
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

function truncateLabel(text: string, maxLen = 14): string {
  return text.length > maxLen ? `${text.slice(0, maxLen)}…` : text;
}

function PulseValue({ className = 'h-9 w-20 bg-violet-500/15' }: { className?: string }) {
  return <div className={`rounded-lg animate-pulse ${className}`} />;
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [feedbackTab, setFeedbackTab] = useState<'comments' | 'ratings'>('comments');
  const [viewRange, setViewRange] = useState<'7' | '28' | '30'>('30');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: viewStats, isLoading: isViewStatsLoading } = useMovieViewStats();

  // Primary lightweight real-data queries
  const { data: recentFilmsData, isLoading: isRecentFilmsLoading } = useFilms({
    limit: 6,
    sort: '-createdAt',
    is_public: 'all',
  });

  const { data: topViewFilmsData, isLoading: isTopViewLoading } = useFilms({
    limit: 8,
    sort: '-view',
    is_public: 'all',
  });

  // Exact count queries (limit: 1, cached by React Query + Redis)
  const { data: cinemaFilmsData, isLoading: isCinemaLoading } = useFilms({
    limit: 1,
    chieurap: true,
    is_public: 'all',
  });
  const { data: hiddenFilmsData, isLoading: isHiddenLoading } = useFilms({
    limit: 1,
    is_public: 'false',
  });
  const { data: seriesData, isLoading: isSeriesLoading } = useFilms({
    limit: 1,
    type: 'series',
    is_public: 'all',
  });
  const { data: singleData, isLoading: isSingleLoading } = useFilms({
    limit: 1,
    type: 'single',
    is_public: 'all',
  });
  const { data: hoathinhData, isLoading: isHoathinhLoading } = useFilms({
    limit: 1,
    type: 'hoathinh',
    is_public: 'all',
  });
  const { data: tvshowsData, isLoading: isTvshowsLoading } = useFilms({
    limit: 1,
    type: 'tvshows',
    is_public: 'all',
  });

  // Taxonomies, actors, users
  const { data: actorsData, isLoading: isActorsLoading } = useActors(1, 1);
  const { data: usersData, isLoading: isUsersLoading } = useUsers(1, 1);
  const { data: categories = [], isLoading: isCategoriesLoading } = useCategories();
  const { data: countries = [], isLoading: isCountriesLoading } = useCountries();

  // Crawler, reports, comments, ratings, system health
  const { data: crawlDash, isLoading: isCrawlDashLoading } = useCrawlerDashboard();
  const { data: crawlHistoryData, isLoading: isCrawlHistoryLoading } = useCrawlerHistory(1, 10);
  const { data: reportsData, isLoading: isReportsLoading } = useFilmReports('pending', 1, 5);
  const { data: commentsData, isLoading: isCommentsLoading } = useComments({ page: 1, limit: 5 });
  const { data: ratingsData, isLoading: isRatingsLoading } = useRatings(1, 5);
  const { data: redisInfo, isLoading: isRedisLoading } = useRedisInfo();
  const { data: sliderData, isLoading: isSliderLoading } = useAdminSlider();

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Totals
  const totalFilms = recentFilmsData?.total ?? 0;
  const cinemaCount = cinemaFilmsData?.total ?? 0;
  const hiddenCount = hiddenFilmsData?.total ?? 0;
  const totalActors = actorsData?.total ?? 0;
  const totalUsers = usersData?.total ?? 0;
  const totalComments = commentsData?.total ?? 0;
  const totalRatings = ratingsData?.total ?? 0;
  const pendingReports = reportsData?.total ?? 0;

  const recentFilms = recentFilmsData?.items ?? [];
  const topViewFilms = useMemo(() => topViewFilmsData?.items ?? [], [topViewFilmsData]);
  const pendingReportItems = reportsData?.items ?? [];
  const recentComments = commentsData?.items ?? [];
  const recentRatings = useMemo(() => ratingsData?.items ?? [], [ratingsData]);

  const dailyViewSeries = useMemo(() => {
    const all = viewStats?.daily ?? [];
    const days = Number(viewRange);
    return all.slice(-days);
  }, [viewStats, viewRange]);

  const formattedTrackingSince = useMemo(() => {
    if (!viewStats?.trackingSince) return null;
    const [y, m, d] = viewStats.trackingSince.split('-');
    if (!y || !m || !d) return viewStats.trackingSince;
    return `${d}/${m}/${y}`;
  }, [viewStats]);

  const crawlHistoryItems: CrawlerHistory[] = useMemo(
    () =>
      crawlHistoryData?.data ??
      (crawlHistoryData as { items?: CrawlerHistory[] } | undefined)?.items ??
      [],
    [crawlHistoryData],
  );

  // Average score across the 5 latest ratings (explicitly labeled as recent sample)
  const avgRecentRating = useMemo(() => {
    if (recentRatings.length === 0) return null;
    const sum = recentRatings.reduce((acc, item) => acc + (Number(item.score) || 0), 0);
    return (sum / recentRatings.length).toFixed(1);
  }, [recentRatings]);

  // Chart 1: Top viewed movies
  const topViewChart = useMemo(
    () =>
      topViewFilms.map((movie) => ({
        name: truncateLabel(movie.name, 14),
        fullName: movie.name,
        view: movie.view ?? 0,
        year: movie.year ?? '—',
        quality: movie.quality || 'HD',
        typeLabel: MOVIE_TYPE_META[movie.type || '']?.label || movie.type || 'Khác',
      })),
    [topViewFilms],
  );
  const allTopViewsZero = topViewChart.length > 0 && topViewChart.every((m) => m.view === 0);

  // Chart 2: Movie type distribution
  const isTypeDistributionLoading =
    isSeriesLoading || isSingleLoading || isHoathinhLoading || isTvshowsLoading;
  const typeDistribution = useMemo(
    () =>
      [
        { key: 'series', value: seriesData?.total ?? 0 },
        { key: 'single', value: singleData?.total ?? 0 },
        { key: 'hoathinh', value: hoathinhData?.total ?? 0 },
        { key: 'tvshows', value: tvshowsData?.total ?? 0 },
      ]
        .map((item) => ({
          key: item.key,
          name: MOVIE_TYPE_META[item.key].label,
          color: MOVIE_TYPE_META[item.key].color,
          value: item.value,
        }))
        .filter((item) => item.value > 0),
    [seriesData, singleData, hoathinhData, tvshowsData],
  );
  const typeTotalSum = typeDistribution.reduce((sum, item) => sum + item.value, 0);

  // Chart 3: Crawler success vs failed
  const crawlSuccess = crawlDash?.successCount ?? crawlDash?.successful ?? 0;
  const crawlFailed = crawlDash?.failedCount ?? crawlDash?.failed ?? 0;
  const crawlTotalRuns = crawlDash?.totalHistory ?? crawlDash?.totalRuns ?? crawlSuccess + crawlFailed;
  const crawlSuccessRate =
    crawlTotalRuns > 0 ? Math.round((crawlSuccess / crawlTotalRuns) * 100) : 0;
  const crawlPieData = [
    { name: 'Thành công', value: crawlSuccess, color: '#10b981' },
    { name: 'Thất bại', value: crawlFailed, color: '#f43f5e' },
  ].filter((d) => d.value > 0);

  // Chart 4: Recent crawler runs stacked bar (oldest -> newest)
  const crawlRunsChart = useMemo(
    () =>
      crawlHistoryItems
        .slice(0, 8)
        .reverse()
        .map((run, idx) => {
          const ok = run.synced ?? run.successCount ?? 0;
          const fail = run.failed ?? run.failedCount ?? 0;
          const labelDate = run.createdAt
            ? new Date(run.createdAt).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
              })
            : `#${idx + 1}`;
          return {
            name: `${labelDate}`,
            ok,
            fail,
            taskLabel: getCrawlerTaskMeta(run.task_type || run.type).label,
            duration: formatDuration(run.duration_ms),
            page: run.page,
          };
        }),
    [crawlHistoryItems],
  );

  // Slider HD backdrop coverage
  const sliderMovies = sliderData?.movies ?? [];
  const sliderHdCount = sliderMovies.filter((m) => Boolean(m.backdrop_url)).length;
  const sliderHdPercent =
    sliderMovies.length > 0 ? Math.round((sliderHdCount / sliderMovies.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border-0 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex flex-wrap items-center gap-3">
            <span>BuPhim Control Center</span>
            <Tag color="purple" className="font-semibold text-xs m-0">
              v1.2 Online
            </Tag>
            {!isRedisLoading && (
              <Tag
                color={redisInfo?.connected ? 'success' : 'error'}
                className="font-semibold text-xs m-0"
              >
                Redis: {redisInfo?.connected ? 'Online' : 'Offline'}
              </Tag>
            )}
          </h1>
          <p className="text-sm text-violet-300/70 mt-1">
            {isRecentFilmsLoading || isUsersLoading
              ? 'Đang tải tổng quan thời gian thực hệ thống BuPhim...'
              : `Tổng quan thời gian thực • ${totalFilms.toLocaleString()} phim, ${totalUsers.toLocaleString()} thành viên, ${pendingReports} báo cáo chờ xử lý.`}
          </p>
        </div>
        <Space wrap>
          <Button
            icon={<RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />}
            onClick={handleRefreshAll}
            loading={isRefreshing}
            className="border-violet-500/30 text-slate-200 hover:text-white hover:bg-violet-900/30 flex items-center gap-1.5"
          >
            Làm mới
          </Button>
          <a href={FRONTEND_URL} target="_blank" rel="noopener noreferrer">
            <Button
              icon={<ExternalLink className="w-4 h-4" />}
              className="border-cyan-500/30 text-cyan-200 hover:text-white hover:bg-cyan-900/25 flex items-center gap-1.5"
            >
              Xem Web phim
            </Button>
          </a>
          <Link to="/crawler">
            <Button
              type="primary"
              icon={<Bot className="w-4 h-4" />}
              className="bg-violet-600 flex items-center gap-1.5"
            >
              Quản lý Crawler
            </Button>
          </Link>
          <Link to="/films/new">
            <Button className="border-violet-500/30 text-white hover:bg-violet-900/30">
              + Thêm Phim Mới
            </Button>
          </Link>
        </Space>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <Card className="glass-panel border-0 shadow-none hover:border-violet-500/30 transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-violet-300/75 font-bold uppercase tracking-wider">
              Tổng số phim
            </span>
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center shrink-0">
              <Film className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isRecentFilmsLoading ? <PulseValue /> : totalFilms.toLocaleString()}
          </div>
          <div className="text-[11px] text-violet-300/80 mt-2 truncate">
            {isCinemaLoading || isHiddenLoading ? (
              '—'
            ) : (
              <>
                <span className="text-orange-300 font-semibold">{cinemaCount}</span> chiếu rạp •{' '}
                <span className="text-slate-300">{hiddenCount}</span> ẩn
              </>
            )}
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none hover:border-pink-500/30 transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-pink-300/75 font-bold uppercase tracking-wider">
              Diễn viên
            </span>
            <div className="w-9 h-9 rounded-xl bg-pink-600/20 text-pink-400 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isActorsLoading ? (
              <PulseValue className="h-9 w-20 bg-pink-500/15" />
            ) : (
              totalActors.toLocaleString()
            )}
          </div>
          <div className="text-[11px] text-pink-300/80 mt-2 truncate">
            {isCategoriesLoading ? '—' : categories.length} thể loại •{' '}
            {isCountriesLoading ? '—' : countries.length} quốc gia
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none hover:border-cyan-500/30 transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-cyan-300/75 font-bold uppercase tracking-wider">
              Thành viên
            </span>
            <div className="w-9 h-9 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isUsersLoading ? (
              <PulseValue className="h-9 w-16 bg-cyan-500/15" />
            ) : (
              totalUsers.toLocaleString()
            )}
          </div>
          <Link to="/users" className="text-[11px] text-cyan-300/80 mt-2 hover:underline inline-block">
            Quản lý tài khoản &rarr;
          </Link>
        </Card>

        <Card className="glass-panel border-0 shadow-none hover:border-indigo-500/30 transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-indigo-300/75 font-bold uppercase tracking-wider">
              Bình luận
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isCommentsLoading ? (
              <PulseValue className="h-9 w-14 bg-indigo-500/15" />
            ) : (
              totalComments.toLocaleString()
            )}
          </div>
          <Link
            to="/comments"
            className="text-[11px] text-indigo-300/80 mt-2 hover:underline inline-block"
          >
            Kiểm duyệt bình luận &rarr;
          </Link>
        </Card>

        <Card className="glass-panel border-0 shadow-none hover:border-amber-500/30 transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-amber-300/75 font-bold uppercase tracking-wider">
              Đánh giá
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-600/20 text-amber-400 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isRatingsLoading ? (
              <PulseValue className="h-9 w-14 bg-amber-500/15" />
            ) : (
              totalRatings.toLocaleString()
            )}
          </div>
          <div className="text-[11px] text-amber-300/85 mt-2 truncate">
            {avgRecentRating ? `TB ${avgRecentRating}/10 (mẫu gần đây)` : 'Chưa có đánh giá'}
          </div>
        </Card>
      </div>

      {/* View Stats Over Time */}
      <Card
        title={
          <span className="text-base text-white font-bold flex flex-wrap items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            Thống kê lượt xem theo thời gian
            {!isViewStatsLoading && (
              <Tag color="cyan" className="m-0 text-[11px] font-semibold">
                Tích lũy: {(viewStats?.totalAllTime ?? 0).toLocaleString()} lượt
              </Tag>
            )}
          </span>
        }
        extra={
          <Segmented
            size="small"
            value={viewRange}
            onChange={(val) => setViewRange(val as '7' | '28' | '30')}
            options={[
              { label: '7 ngày', value: '7' },
              { label: '28 ngày', value: '28' },
              { label: '30 ngày', value: '30' },
            ]}
          />
        }
        className="glass-panel border-0 shadow-none"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          {[
            {
              label: 'Hôm nay',
              sub: 'Tính từ 00:00 (GMT+7)',
              value: viewStats?.today ?? 0,
              accent: 'text-cyan-300',
              border: 'border-cyan-500/20',
            },
            {
              label: '7 ngày qua',
              sub: 'Bao gồm hôm nay',
              value: viewStats?.last7Days ?? 0,
              accent: 'text-violet-300',
              border: 'border-violet-500/20',
            },
            {
              label: '28 ngày qua',
              sub: 'Chu kỳ 4 tuần gần nhất',
              value: viewStats?.last28Days ?? 0,
              accent: 'text-pink-300',
              border: 'border-pink-500/20',
            },
            {
              label: 'Tháng gần nhất',
              sub: '30 ngày qua',
              value: viewStats?.last30Days ?? 0,
              accent: 'text-emerald-300',
              border: 'border-emerald-500/20',
            },
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-xl bg-white/[0.03] border ${item.border} p-3.5`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {item.label}
              </div>
              <div className={`text-2xl font-black mt-1.5 ${item.accent}`}>
                {isViewStatsLoading ? (
                  <PulseValue className="h-7 w-16 bg-violet-500/15" />
                ) : (
                  item.value.toLocaleString()
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">{item.sub}</div>
            </div>
          ))}
        </div>

        <div className="h-56 w-full">
          {isViewStatsLoading ? (
            <div className="h-full w-full rounded-xl bg-violet-500/10 animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyViewSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dailyViewsArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94a3b8"
                  fontSize={11}
                  minTickGap={viewRange === '7' ? 0 : 14}
                />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as { date: string; label: string; views: number };
                    const [yy, mm, dd] = row.date.split('-');
                    return (
                      <div className="rounded-xl bg-[#130d24] border border-cyan-500/35 px-3 py-2 text-xs shadow-xl">
                        <div className="font-bold text-white">Ngày {dd}/{mm}/{yy}</div>
                        <div className="text-cyan-300 font-semibold mt-0.5">
                          {row.views.toLocaleString()} lượt xem
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  fill="url(#dailyViewsArea)"
                  activeDot={{ r: 5, fill: '#22d3ee', stroke: '#0c0817', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="text-[11px] text-slate-400 mt-2.5">
          {isViewStatsLoading ? (
            'Đang tải dữ liệu lượt xem...'
          ) : formattedTrackingSince ? (
            <>
              Số liệu theo ngày được ghi nhận thực tế từ{' '}
              <strong className="text-slate-200">{formattedTrackingSince}</strong> (múi giờ Việt Nam).
              Lượt xem cũ hơn nằm trong tổng tích lũy.
            </>
          ) : (
            'Bộ đếm theo ngày đã sẵn sàng — sẽ tự động tăng ngay khi có lượt xem phim mới.'
          )}
        </div>
      </Card>

      {/* Charts Row 1: Top Views + Movie Type Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Eye className="w-4 h-4 text-violet-400" />
              Top phim xem nhiều nhất
            </span>
          }
          extra={
            <Link to="/films" className="text-xs text-violet-300 hover:text-white">
              Xem tất cả &rarr;
            </Link>
          }
          className="glass-panel border-0 shadow-none xl:col-span-2"
        >
          <div className="h-72 w-full">
            {isTopViewLoading ? (
              <div className="h-full w-full rounded-xl bg-violet-500/10 animate-pulse" />
            ) : topViewChart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <Film className="w-8 h-8 mb-2 opacity-40" />
                <span>Chưa có dữ liệu phim trong hệ thống</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topViewChart} margin={{ top: 10, right: 12, left: -12, bottom: 20 }}>
                  <defs>
                    <linearGradient id="topViewsBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1} />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={11}
                    angle={-15}
                    textAnchor="end"
                    interval={0}
                    height={46}
                  />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(139,92,246,0.12)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as (typeof topViewChart)[number];
                      return (
                        <div className="rounded-xl bg-[#130d24] border border-violet-500/35 px-3 py-2 text-xs shadow-xl">
                          <div className="font-bold text-white max-w-[240px]">{row.fullName}</div>
                          <div className="text-violet-300/80 mt-0.5">
                            {row.typeLabel} • {row.year} • {row.quality}
                          </div>
                          <div className="text-cyan-300 font-semibold mt-1">
                            Lượt xem: {row.view.toLocaleString()}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="view" fill="url(#topViewsBar)" radius={[8, 8, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          {allTopViewsZero && (
            <div className="text-[11px] text-amber-300/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-1.5 mt-2">
              Các phim hiện tại chưa phát sinh lượt xem — biểu đồ sẽ tự động hiển thị cột khi người dùng xem phim.
            </div>
          )}
        </Card>

        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-pink-400" />
              Phân bố loại phim
            </span>
          }
          className="glass-panel border-0 shadow-none"
        >
          <div className="h-56 w-full relative flex items-center justify-center">
            {isTypeDistributionLoading ? (
              <div className="h-40 w-40 rounded-full border-[14px] border-violet-500/15 animate-pulse" />
            ) : typeDistribution.length === 0 ? (
              <div className="text-sm text-slate-400">Chưa có dữ liệu phân loại</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {typeDistribution.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#130d24',
                        border: '1px solid rgba(139,92,246,0.35)',
                        borderRadius: 10,
                        color: '#ffffff',
                      }}
                      itemStyle={{ color: '#e2e8f0' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-white">{typeTotalSum.toLocaleString()}</span>
                  <span className="text-[11px] text-slate-400">tổng phim</span>
                </div>
              </>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-3 pt-3 border-t border-violet-500/10">
            {Object.entries(MOVIE_TYPE_META).map(([key, meta]) => {
              const count =
                key === 'series'
                  ? seriesData?.total ?? 0
                  : key === 'single'
                    ? singleData?.total ?? 0
                    : key === 'hoathinh'
                      ? hoathinhData?.total ?? 0
                      : tvshowsData?.total ?? 0;
              const pct = typeTotalSum > 0 ? Math.round((count / typeTotalSum) * 100) : 0;
              return (
                <div key={key} className="flex items-center justify-between text-xs bg-white/[0.03] rounded-lg px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-slate-300 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    {meta.label}
                  </span>
                  <span className="font-bold text-white shrink-0 ml-1">
                    {count}{' '}
                    <span className="text-[10px] font-normal text-slate-400">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Charts Row 2: Crawler Pie + Recent Crawl Runs + System & Slider Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Bot className="w-4 h-4 text-emerald-400" />
              Tỷ lệ hoạt động Crawler
            </span>
          }
          className="glass-panel border-0 shadow-none"
        >
          <div className="h-52 w-full relative flex items-center justify-center">
            {isCrawlDashLoading ? (
              <div className="h-36 w-36 rounded-full border-[14px] border-violet-500/15 animate-pulse" />
            ) : crawlPieData.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-slate-400 text-xs text-center">
                <Bot className="w-8 h-8 mb-2 opacity-40" />
                <span>Chưa có lịch sử chạy Crawler</span>
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={crawlPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {crawlPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#130d24',
                        border: '1px solid rgba(139,92,246,0.35)',
                        borderRadius: 10,
                        color: '#ffffff',
                      }}
                      itemStyle={{ color: '#e2e8f0' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-emerald-400">{crawlSuccessRate}%</span>
                  <span className="text-[11px] text-slate-400">thành công</span>
                </div>
              </>
            )}
          </div>
          <div className="flex justify-center gap-5 text-xs text-slate-300 mt-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              OK ({crawlSuccess})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
              Lỗi ({crawlFailed})
            </span>
            <span className="text-slate-400">Tổng: {crawlTotalRuns}</span>
          </div>
          <div className="flex justify-center gap-4 text-[11px] text-violet-300/80 mt-3 pt-2.5 border-t border-violet-500/10">
            <span>
              TB:{' '}
              <strong className="text-white">
                {crawlDash?.avgDurationMs ? formatDuration(crawlDash.avgDurationMs) : '—'}
              </strong>
            </span>
            <span>
              Max:{' '}
              <strong className="text-white">
                {crawlDash?.maxDurationMs ? formatDuration(crawlDash.maxDurationMs) : '—'}
              </strong>
            </span>
          </div>
        </Card>

        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Kết quả các lượt Crawl gần đây
            </span>
          }
          className="glass-panel border-0 shadow-none"
        >
          <div className="h-64 w-full">
            {isCrawlHistoryLoading ? (
              <div className="h-full w-full rounded-xl bg-violet-500/10 animate-pulse" />
            ) : crawlRunsChart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <span>Chưa có dữ liệu đồng bộ gần đây</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={crawlRunsChart} margin={{ top: 10, right: 6, left: -18, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(139,92,246,0.12)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as (typeof crawlRunsChart)[number];
                      return (
                        <div className="rounded-xl bg-[#130d24] border border-violet-500/35 px-3 py-2 text-xs shadow-xl">
                          <div className="font-bold text-white">
                            {row.taskLabel} {row.page ? `• Trang ${row.page}` : ''}
                          </div>
                          <div className="text-slate-400 text-[11px]">{row.name} {row.duration ? `(${row.duration})` : ''}</div>
                          <div className="text-emerald-400 mt-1">Đồng bộ OK: {row.ok}</div>
                          {row.fail > 0 && <div className="text-rose-400">Thất bại: {row.fail}</div>}
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="ok" stackId="crawl" fill="#10b981" radius={[0, 0, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="fail" stackId="crawl" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex justify-between items-center text-[11px] text-slate-400 mt-2">
            <span>Hiển thị {crawlRunsChart.length} lượt gần nhất</span>
            <Link to="/crawler" className="text-cyan-300 hover:underline">
              Chi tiết Crawler &rarr;
            </Link>
          </div>
        </Card>

        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Database className="w-4 h-4 text-violet-400" />
              Sức khỏe hệ thống & Slider
            </span>
          }
          className="glass-panel border-0 shadow-none"
        >
          <div className="space-y-4">
            {/* Redis Panel */}
            <div className="rounded-xl bg-white/[0.03] border border-violet-500/15 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  Redis Cache
                </span>
                {isRedisLoading ? (
                  <PulseValue className="h-5 w-16 bg-emerald-500/15" />
                ) : (
                  <Tag color={redisInfo?.connected ? 'success' : 'error'} className="m-0 text-[10px]">
                    {redisInfo?.connected ? 'Connected' : 'Disconnected'}
                  </Tag>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-black/20 p-2">
                  <div className="text-[10px] text-slate-400">Keys</div>
                  <div className="text-sm font-bold text-white">
                    {isRedisLoading ? '—' : (redisInfo?.db_size ?? 0)}
                  </div>
                </div>
                <div className="rounded-lg bg-black/20 p-2">
                  <div className="text-[10px] text-slate-400">RAM</div>
                  <div className="text-sm font-bold text-cyan-300 truncate">
                    {isRedisLoading ? '—' : redisInfo?.used_memory_human || '0B'}
                  </div>
                </div>
                <div className="rounded-lg bg-black/20 p-2">
                  <div className="text-[10px] text-slate-400">Uptime</div>
                  <div className="text-sm font-bold text-emerald-300 truncate">
                    {isRedisLoading ? '—' : formatUptime(redisInfo?.uptime_seconds)}
                  </div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400">Tỷ lệ Hit Cache</span>
                  <span className="font-semibold text-cyan-300">
                    {isRedisLoading
                      ? '—'
                      : redisInfo?.hit_rate !== undefined
                        ? `${redisInfo.hit_rate}%`
                        : '—'}
                  </span>
                </div>
                <Progress
                  percent={Math.min(100, Math.max(0, Number(redisInfo?.hit_rate ?? 0)))}
                  showInfo={false}
                  size="small"
                  strokeColor={{ from: '#8b5cf6', to: '#06b6d4' }}
                  trailColor="rgba(148,163,184,0.15)"
                />
              </div>
            </div>

            {/* Hero Slider Panel */}
            <div className="rounded-xl bg-white/[0.03] border border-violet-500/15 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-violet-400" />
                  Hero Slider trang chủ
                </span>
                {isSliderLoading ? (
                  <PulseValue className="h-5 w-16 bg-violet-500/15" />
                ) : (
                  <Tag color={sliderData?.mode === 'manual' ? 'purple' : 'cyan'} className="m-0 text-[10px]">
                    {sliderData?.mode === 'manual' ? 'Thủ công' : 'Mới nhất'}
                  </Tag>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Phim hiển thị</span>
                <strong className="text-white">
                  {isSliderLoading ? '—' : `${sliderMovies.length} / ${sliderData?.limit ?? 0}`}
                </strong>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400">Ảnh nền HD (TMDB w1280)</span>
                  <span className="font-semibold text-violet-300">
                    {isSliderLoading ? '—' : `${sliderHdCount}/${sliderMovies.length} (${sliderHdPercent}%)`}
                  </span>
                </div>
                <Progress
                  percent={sliderHdPercent}
                  showInfo={false}
                  size="small"
                  strokeColor={{ from: '#ec4899', to: '#8b5cf6' }}
                  trailColor="rgba(148,163,184,0.15)"
                />
              </div>
              <div className="flex justify-between text-[11px] pt-1">
                <Link to="/redis" className="text-emerald-300 hover:underline">
                  Quản lý Redis &rarr;
                </Link>
                <Link to="/sliders" className="text-violet-300 hover:underline">
                  Cấu hình Slider &rarr;
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Live Feeds Grid (2x2) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Movies */}
        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Film className="w-4 h-4 text-violet-400" />
              Phim mới cập nhật
            </span>
          }
          extra={
            <Link to="/films" className="text-xs text-violet-300 hover:text-white">
              Quản lý phim &rarr;
            </Link>
          }
          className="glass-panel border-0 shadow-none"
        >
          {isRecentFilmsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-violet-500/10 animate-pulse" />
              ))}
            </div>
          ) : recentFilms.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">Chưa có phim nào</div>
          ) : (
            <div className="divide-y divide-violet-500/10">
              {recentFilms.map((movie) => (
                <Link
                  key={movie._id}
                  to={`/films/edit/${movie._id}`}
                  className="flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-xl hover:bg-violet-500/10 transition-colors"
                >
                  <div className="w-10 h-14 rounded-lg overflow-hidden bg-violet-950/60 border border-violet-500/20 shrink-0 flex items-center justify-center">
                    {movie.thumb_url || movie.poster_url ? (
                      <img
                        src={movie.thumb_url || movie.poster_url}
                        alt={movie.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Film className="w-4 h-4 text-violet-400/60" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white truncate">{movie.name}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[11px] text-slate-400">{movie.year || '—'}</span>
                      {movie.quality && (
                        <Tag color="purple" className="m-0 text-[10px] leading-4 px-1.5">
                          {movie.quality}
                        </Tag>
                      )}
                      {movie.chieurap && (
                        <Tag color="orange" className="m-0 text-[10px] leading-4 px-1.5">
                          Chiếu rạp
                        </Tag>
                      )}
                      {!movie.is_public && (
                        <Tag color="default" className="m-0 text-[10px] leading-4 px-1.5">
                          Đang ẩn
                        </Tag>
                      )}
                      {movie.episode_current && (
                        <span className="text-[10px] text-cyan-300/80 truncate">
                          {movie.episode_current}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-violet-200 flex items-center gap-1 justify-end">
                      <Eye className="w-3 h-3 text-violet-400" />
                      {(movie.view ?? 0).toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {formatRelativeTime(movie.createdAt)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Crawler History */}
        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Bot className="w-4 h-4 text-cyan-400" />
              Lịch sử Crawl gần nhất
            </span>
          }
          extra={
            <Link to="/crawler" className="text-xs text-cyan-300 hover:text-white">
              Mở Crawler &rarr;
            </Link>
          }
          className="glass-panel border-0 shadow-none"
        >
          {isCrawlHistoryLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 rounded-xl bg-violet-500/10 animate-pulse" />
              ))}
            </div>
          ) : crawlHistoryItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">Chưa có lịch sử chạy Crawler</div>
          ) : (
            <div className="divide-y divide-violet-500/10">
              {crawlHistoryItems.slice(0, 6).map((run) => {
                const taskMeta = getCrawlerTaskMeta(run.task_type || run.type);
                const isSuccess =
                  run.is_success !== undefined ? run.is_success : run.status === 'success';
                const totalCount = run.total ?? run.totalMovies ?? 0;
                const okCount = run.synced ?? run.successCount ?? 0;
                const failCount = run.failed ?? run.failedCount ?? 0;

                return (
                  <div
                    key={run._id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Tag color={taskMeta.color} className="m-0 text-[10px]">
                          {taskMeta.label}
                        </Tag>
                        {run.page && <span className="text-slate-300">Trang {run.page}</span>}
                        {run.slug && (
                          <span className="font-mono text-[11px] text-violet-300 truncate max-w-[160px]">
                            {run.slug}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                        <span>
                          OK: <strong className="text-emerald-400">{okCount}</strong>
                          {totalCount > 0 ? ` / ${totalCount}` : ''}
                        </span>
                        {failCount > 0 && (
                          <span>
                            Lỗi: <strong className="text-rose-400">{failCount}</strong>
                          </span>
                        )}
                        {run.duration_ms !== undefined && (
                          <span className="inline-flex items-center gap-0.5 text-violet-300/75">
                            <Clock className="w-3 h-3" />
                            {formatDuration(run.duration_ms)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex flex-col items-end gap-1">
                      {isSuccess ? (
                        <Tag icon={<CheckCircle2 className="w-3 h-3 inline mr-1" />} color="success" className="m-0 text-[10px] flex items-center">
                          Thành công
                        </Tag>
                      ) : (
                        <Tag icon={<XCircle className="w-3 h-3 inline mr-1" />} color="error" className="m-0 text-[10px] flex items-center">
                          Thất bại
                        </Tag>
                      )}
                      <span className="text-[10px] text-slate-500">
                        {formatRelativeTime(run.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent Comments & Ratings */}
        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              {feedbackTab === 'comments' ? (
                <MessageSquare className="w-4 h-4 text-indigo-400" />
              ) : (
                <Star className="w-4 h-4 text-amber-400" />
              )}
              Tương tác gần đây
            </span>
          }
          extra={
            <div className="flex items-center gap-2">
              <Segmented
                size="small"
                value={feedbackTab}
                onChange={(val) => setFeedbackTab(val as 'comments' | 'ratings')}
                options={[
                  { label: `Bình luận (${totalComments})`, value: 'comments' },
                  { label: `Đánh giá (${totalRatings})`, value: 'ratings' },
                ]}
              />
            </div>
          }
          className="glass-panel border-0 shadow-none"
        >
          {feedbackTab === 'comments' ? (
            isCommentsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-xl bg-violet-500/10 animate-pulse" />
                ))}
              </div>
            ) : recentComments.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">Chưa có bình luận nào</div>
            ) : (
              <div className="divide-y divide-violet-500/10">
                {recentComments.map((comment) => {
                  const authorName =
                    comment.user_id?.name || comment.user_id?.username || 'Người dùng';
                  const authorAvatar = comment.user_id?.avatar;
                  const movieSlug = getMovieSlug(comment.movie_id, comment.movie_slug);
                  return (
                    <div key={comment._id} className="flex items-start gap-3 py-2.5">
                      <Avatar
                        size={32}
                        src={authorAvatar}
                        className="bg-violet-600/40 text-violet-100 shrink-0"
                      >
                        {authorName.slice(0, 1).toUpperCase()}
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white truncate">
                            {authorName}{' '}
                            {movieSlug && (
                              <span className="font-normal text-violet-300/75">
                                • {movieSlug}
                              </span>
                            )}
                          </span>
                          <Tag
                            color={comment.is_approved ? 'success' : 'warning'}
                            className="m-0 text-[10px] shrink-0"
                          >
                            {comment.is_approved ? 'Hiển thị' : 'Đang ẩn'}
                          </Tag>
                        </div>
                        <p className="text-xs text-slate-300 mt-1 line-clamp-2 m-0">
                          {comment.content}
                        </p>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {formatRelativeTime(comment.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : isRatingsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-violet-500/10 animate-pulse" />
              ))}
            </div>
          ) : recentRatings.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">Chưa có đánh giá nào</div>
          ) : (
            <div className="divide-y divide-violet-500/10">
              {recentRatings.map((rating) => {
                const authorName =
                  rating.user_id?.name || rating.user_id?.username || 'Người dùng';
                const movieTitle = getMovieTitle(rating.movie_id);
                return (
                  <div key={rating._id} className="flex items-start gap-3 py-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                      <span className="text-sm font-black text-amber-300">
                        {rating.score}
                        <span className="text-[9px] text-amber-300/70">/10</span>
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {authorName}
                        </span>
                        <span className="text-[10px] text-slate-500 shrink-0">
                          {formatRelativeTime(rating.createdAt)}
                        </span>
                      </div>
                      <div className="text-[11px] text-violet-300/85 truncate">{movieTitle}</div>
                      {rating.content && (
                        <p className="text-xs text-slate-300 mt-1 line-clamp-2 m-0">
                          {rating.content}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-3 pt-2.5 border-t border-violet-500/10 text-right">
            <Link to="/comments" className="text-xs text-violet-300 hover:text-white">
              Quản lý toàn bộ bình luận & đánh giá &rarr;
            </Link>
          </div>
        </Card>

        {/* Pending Film Reports */}
        <Card
          title={
            <span className="text-base text-white font-bold flex items-center gap-2">
              <AlertCircle
                className={`w-4 h-4 ${pendingReports > 0 ? 'text-rose-400' : 'text-emerald-400'}`}
              />
              Báo cáo lỗi đang chờ
              {pendingReports > 0 && (
                <Tag color="error" className="m-0 text-[10px]">
                  {pendingReports}
                </Tag>
              )}
            </span>
          }
          extra={
            <Link to="/film-reports" className="text-xs text-rose-300 hover:text-white">
              Xử lý báo cáo &rarr;
            </Link>
          }
          className="glass-panel border-0 shadow-none"
        >
          {isReportsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-violet-500/10 animate-pulse" />
              ))}
            </div>
          ) : pendingReportItems.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-white">Không có báo cáo chờ xử lý</div>
              <p className="text-xs text-slate-400 mt-1 m-0">
                Tất cả báo cáo lỗi từ người dùng đã được xử lý sạch sẽ.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-violet-500/10">
              {pendingReportItems.map((report) => {
                const movieTitle = getMovieTitle(report.movie_id);
                const thumb = getMovieThumb(report.movie_id);
                const issue = ISSUE_LABELS[report.issue_type] || {
                  label: report.issue_type || 'Khác',
                  color: 'default',
                };
                return (
                  <div key={report._id} className="flex items-start gap-3 py-2.5">
                    <div className="w-9 h-12 rounded-lg overflow-hidden bg-rose-950/30 border border-rose-500/20 shrink-0 flex items-center justify-center">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={movieTitle}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-400/70" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {movieTitle}
                        </span>
                        <Tag color={issue.color} className="m-0 text-[10px] shrink-0">
                          {issue.label}
                        </Tag>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                        {report.episode_slug && (
                          <span className="font-mono text-violet-300/85">
                            Tập: {report.episode_slug}
                          </span>
                        )}
                        <span>{formatRelativeTime(report.createdAt)}</span>
                      </div>
                      {report.description && (
                        <AntTooltip title={report.description}>
                          <p className="text-xs text-slate-300 mt-1 line-clamp-1 m-0">
                            {report.description}
                          </p>
                        </AntTooltip>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link
          to="/films"
          className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10"
        >
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2">
              <Film className="w-4 h-4 text-violet-400" /> Quản lý danh sách phim
            </span>
            <ArrowRight className="w-4 h-4 text-violet-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1 m-0">
            Thêm tập phim, link m3u8, đồng bộ ảnh HD & gắn cờ chiếu rạp
          </p>
        </Link>
        <Link
          to="/sliders"
          className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10"
        >
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-pink-400" /> Quản lý Hero Slider
            </span>
            <ArrowRight className="w-4 h-4 text-pink-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1 m-0">
            Chọn phim nổi bật trang chủ và đồng bộ backdrop TMDB w1280
          </p>
        </Link>
        <Link
          to="/crawler"
          className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10"
        >
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-cyan-400" /> Hệ thống Crawler
            </span>
            <ArrowRight className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1 m-0">
            Crawl phim mới, phim chiếu rạp & đồng bộ thể loại, quốc gia
          </p>
        </Link>
        <Link
          to="/comments"
          className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10"
        >
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" /> Bình luận & Đánh giá
            </span>
            <ArrowRight className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1 m-0">
            Duyệt, ẩn, xóa bình luận & kiểm soát điểm đánh giá phim
          </p>
        </Link>
        <Link
          to="/users"
          className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10"
        >
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" /> Quản lý thành viên
            </span>
            <ArrowRight className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1 m-0">
            Phân quyền admin/user, khóa/mở tài khoản & xem nhà cung cấp OAuth
          </p>
        </Link>
        <Link
          to="/redis"
          className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10"
        >
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" /> Giám sát Redis Cache
            </span>
            <ArrowRight className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1 m-0">
            Theo dõi RAM, hit rate, xóa key hoặc flush cache toàn hệ thống
          </p>
        </Link>
      </div>
    </div>
  );
}
