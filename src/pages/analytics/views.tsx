import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DatePicker, Empty, Modal, Radio, Space, Tag, message } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import {
  ArrowLeft,
  Calendar,
  Eye,
  Film,
  Flame,
  RefreshCw,
  TrendingUp,
  Award,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useMovieViewStats, ViewStatsPoint, ViewStatsRange } from '@hooks/useFilms';

type PresetRange = Exclude<ViewStatsRange, 'custom'>;

const PRIMARY_TABS: Array<{ key: PresetRange; label: string }> = [
  { key: '24h', label: '24 giờ' },
  { key: '7d', label: '7 ngày' },
  { key: '28d', label: '28 ngày' },
  { key: '90d', label: '3 tháng' },
];

const RANGE_LABELS: Record<ViewStatsRange, string> = {
  '24h': '24 giờ (Hôm nay)',
  '7d': '7 ngày gần nhất',
  '28d': '28 ngày gần nhất',
  '90d': '3 tháng gần nhất (90 ngày)',
  '180d': '6 tháng gần nhất (180 ngày)',
  '365d': '12 tháng gần nhất (365 ngày)',
  custom: 'Khoảng ngày tùy chỉnh',
};

function formatDateVN(dateKey?: string | null): string {
  if (!dateKey) return '—';
  const [y, m, d] = dateKey.split('-');
  if (!y || !m || !d) return dateKey;
  return `${d}/${m}/${y}`;
}

function getTodayDateInput(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function shiftInputDate(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export default function ViewAnalyticsPage() {
  const todayStr = useMemo(() => getTodayDateInput(), []);
  const [activeRange, setActiveRange] = useState<ViewStatsRange>('7d');
  const [moreModalOpen, setMoreModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'180d' | '365d' | 'custom'>('180d');
  const [draftRange, setDraftRange] = useState<[Dayjs | null, Dayjs | null] | null>(() => [
    dayjs(shiftInputDate(todayStr, -29)),
    dayjs(todayStr),
  ]);
  const [appliedCustom, setAppliedCustom] = useState<{ from: string; to: string } | null>(null);

  const queryParams =
    activeRange === 'custom' && appliedCustom
      ? { from: appliedCustom.from, to: appliedCustom.to }
      : { range: (activeRange === 'custom' ? '7d' : activeRange) as PresetRange };

  const { data: stats, isLoading, isFetching, refetch } = useMovieViewStats(queryParams);

  const isMoreActive =
    activeRange === '180d' || activeRange === '365d' || activeRange === 'custom';

  const moreButtonLabel =
    activeRange === '180d'
      ? '6 tháng trước'
      : activeRange === '365d'
        ? '12 tháng trước'
        : activeRange === 'custom'
          ? 'Tùy chỉnh'
          : 'Thêm';

  const handleOpenMoreModal = () => {
    if (activeRange === '180d' || activeRange === '365d' || activeRange === 'custom') {
      setModalMode(activeRange);
    } else {
      setModalMode('180d');
    }
    if (appliedCustom) {
      setDraftRange([dayjs(appliedCustom.from), dayjs(appliedCustom.to)]);
    }
    setMoreModalOpen(true);
  };

  const handleApplyMoreModal = () => {
    if (modalMode === '180d' || modalMode === '365d') {
      setActiveRange(modalMode);
      setMoreModalOpen(false);
      return;
    }
    const start = draftRange?.[0];
    const end = draftRange?.[1];
    if (!start || !end) {
      message.warning('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc');
      return;
    }
    if (start.isAfter(end, 'day')) {
      message.warning('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc');
      return;
    }
    setAppliedCustom({ from: start.format('YYYY-MM-DD'), to: end.format('YYYY-MM-DD') });
    setActiveRange('custom');
    setMoreModalOpen(false);
  };

  const granularityLabel =
    activeRange === '24h'
      ? 'So sánh Hôm qua & Hôm nay'
      : stats?.granularity === 'month'
        ? 'Gom theo tháng'
        : stats?.granularity === 'week'
          ? 'Gom theo tuần'
          : 'Theo ngày';

  const series = stats?.series ?? [];
  const showAllDots = series.length <= 32;
  const topMovies = stats?.topMovies ?? [];
  const maxTopViews = topMovies.length > 0 ? Math.max(1, topMovies[0].views) : 1;

  const activeRangeBadgeLabel =
    activeRange === 'custom' && appliedCustom
      ? `${formatDateVN(appliedCustom.from)} → ${formatDateVN(appliedCustom.to)}`
      : RANGE_LABELS[activeRange];

  const getRankStyle = (rank: number) => {
    if (rank === 1) return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
    if (rank === 2) return 'bg-slate-300/15 text-slate-200 border-slate-300/35';
    if (rank === 3) return 'bg-orange-500/20 text-orange-300 border-orange-400/40';
    return 'bg-violet-500/15 text-violet-300 border-violet-500/25';
  };

  const getMovieTypeLabel = (type?: string) => {
    if (type === 'series' || type === 'phim-bo') return 'Phim bộ';
    if (type === 'single' || type === 'phim-le') return 'Phim lẻ';
    if (type === 'hoathinh' || type === 'hoat-hinh') return 'Hoạt hình';
    if (type === 'tvshows' || type === 'tv-shows') return 'TV Shows';
    return '';
  };

  const FALLBACK_POSTER = 'https://placehold.co/96x128/1a102f/a855f7?text=No+Img';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-2xl border-0 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-violet-300/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay về Dashboard
          </Link>
          <h1 className="text-2xl font-black text-white flex flex-wrap items-center gap-3 m-0">
            <TrendingUp className="w-6 h-6 text-cyan-400" />
            <span>Báo cáo lượt xem</span>
            {stats && (
              <Tag color="cyan" className="m-0 text-xs font-semibold">
                {formatDateVN(stats.from)} → {formatDateVN(stats.to)}
              </Tag>
            )}
          </h1>
          <p className="text-xs text-violet-300/70 m-0">
            {activeRange === 'custom' && appliedCustom
              ? `Phạm vi tùy chỉnh từ ${formatDateVN(appliedCustom.from)} đến ${formatDateVN(appliedCustom.to)}`
              : RANGE_LABELS[activeRange]}
            {stats?.trackingSince && (
              <>
                {' '}
                • Ghi nhận theo ngày từ <strong className="text-slate-200">{formatDateVN(stats.trackingSince)}</strong>
              </>
            )}
          </p>
        </div>

        <Button
          icon={<RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />}
          onClick={() => void refetch()}
          className="border-violet-500/30 text-slate-200 hover:text-white hover:bg-violet-900/30 flex items-center gap-1.5"
        >
          Làm mới
        </Button>
      </div>

      {/* Tabs + More Modal */}
      <Card className="glass-panel border-0 shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Space wrap size={8}>
            {PRIMARY_TABS.map((tab) => {
              const active = activeRange === tab.key;
              return (
                <Button
                  key={tab.key}
                  type={active ? 'primary' : 'default'}
                  onClick={() => setActiveRange(tab.key)}
                  className={
                    active
                      ? 'bg-violet-600 border-violet-500 text-white font-semibold'
                      : 'border-violet-500/25 text-slate-300 hover:text-white hover:bg-violet-900/25'
                  }
                >
                  {tab.label}
                </Button>
              );
            })}

            <Button
              type={isMoreActive ? 'primary' : 'default'}
              icon={<Calendar className="w-3.5 h-3.5" />}
              onClick={handleOpenMoreModal}
              className={
                isMoreActive
                  ? 'bg-cyan-600 border-cyan-500 text-white font-semibold flex items-center gap-1.5'
                  : 'border-violet-500/25 text-slate-300 hover:text-white hover:bg-violet-900/25 flex items-center gap-1.5'
              }
            >
              {moreButtonLabel}
            </Button>
          </Space>

          <Tag color="purple" className="m-0 text-[11px]">
            {granularityLabel}
          </Tag>
        </div>
      </Card>

      <Modal
        title={
          <span className="flex items-center gap-2 text-white font-bold">
            <Calendar className="w-4 h-4 text-cyan-400" />
            Phạm vi ngày
          </span>
        }
        open={moreModalOpen}
        onCancel={() => setMoreModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setMoreModalOpen(false)}>
            Hủy
          </Button>,
          <Button
            key="apply"
            type="primary"
            onClick={handleApplyMoreModal}
            className="bg-cyan-600 hover:bg-cyan-500"
          >
            Áp dụng
          </Button>,
        ]}
        width={480}
      >
        <div className="space-y-4 py-2">
          <Radio.Group
            value={modalMode}
            onChange={(e) => setModalMode(e.target.value as '180d' | '365d' | 'custom')}
            className="w-full flex flex-col gap-2.5"
          >
            {[
              {
                value: '180d' as const,
                title: '6 tháng trước',
                desc: 'Tổng hợp lượt xem trong 180 ngày gần nhất',
              },
              {
                value: '365d' as const,
                title: '12 tháng trước',
                desc: 'Tổng hợp lượt xem trong 365 ngày gần nhất',
              },
              {
                value: 'custom' as const,
                title: 'Tùy chỉnh',
                desc: 'Tự chọn khoảng thời gian (Từ ngày → Đến ngày)',
              },
            ].map((opt) => {
              const selected = modalMode === opt.value;
              return (
                <div
                  key={opt.value}
                  onClick={() => setModalMode(opt.value)}
                  className={`rounded-xl border p-3.5 cursor-pointer transition-colors ${
                    selected
                      ? 'border-cyan-500/60 bg-cyan-500/10'
                      : 'border-violet-500/20 bg-white/[0.02] hover:bg-violet-500/10'
                  }`}
                >
                  <Radio value={opt.value} className="w-full">
                    <div className="ml-1">
                      <div className="text-sm font-semibold text-white">{opt.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{opt.desc}</div>
                    </div>
                  </Radio>
                </div>
              );
            })}
          </Radio.Group>

          {modalMode === 'custom' && (
            <div className="pt-2 border-t border-violet-500/15">
              <label className="block text-xs font-semibold text-violet-300/85 mb-2">
                Chọn khoảng ngày
              </label>
              <DatePicker.RangePicker
                format="DD/MM/YYYY"
                placeholder={['Từ ngày', 'Đến ngày']}
                value={draftRange}
                onChange={(vals) => setDraftRange(vals)}
                disabledDate={(current) => current && current.isAfter(dayjs(), 'day')}
                className="w-full h-10"
              />
            </div>
          )}
        </div>
      </Modal>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="glass-panel border-0 shadow-none">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300/80">
              Tổng lượt xem
            </span>
            <div className="w-9 h-9 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isLoading ? (
              <div className="h-9 w-24 rounded-lg bg-cyan-500/15 animate-pulse" />
            ) : (
              (stats?.total ?? 0).toLocaleString()
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5">
            {activeRange === '24h'
              ? `Hôm qua: ${(stats?.yesterday ?? 0).toLocaleString()} lượt`
              : `Trong ${stats?.dayCount ?? 0} ngày đang chọn`}
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-violet-300/80">
              Trung bình / ngày
            </span>
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-violet-200 mt-3">
            {isLoading ? (
              <div className="h-9 w-20 rounded-lg bg-violet-500/15 animate-pulse" />
            ) : (
              (stats?.average ?? 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 })
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5">
            Ước tính đều theo từng ngày
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-pink-300/80">
              Cao nhất trong kỳ
            </span>
            <div className="w-9 h-9 rounded-xl bg-pink-600/20 text-pink-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-pink-300 mt-3">
            {isLoading ? (
              <div className="h-9 w-20 rounded-lg bg-pink-500/15 animate-pulse" />
            ) : (
              (stats?.peak?.views ?? 0).toLocaleString()
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5 truncate">
            {stats?.peak ? `${stats.peak.label}` : 'Chưa có dữ liệu'}
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300/80">
              Tích lũy toàn thời gian
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-300 mt-3">
            {isLoading ? (
              <div className="h-9 w-24 rounded-lg bg-emerald-500/15 animate-pulse" />
            ) : (
              (stats?.totalAllTime ?? 0).toLocaleString()
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5">
            Tổng từ bộ đếm tất cả phim
          </div>
        </Card>
      </div>

      {/* Line Chart Card */}
      <Card
        title={
          <span className="text-base text-white font-bold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            Biểu đồ xu hướng lượt xem
          </span>
        }
        className="glass-panel border-0 shadow-none"
      >
        <div className="h-80 w-full">
          {isLoading ? (
            <div className="h-full w-full rounded-xl bg-violet-500/10 animate-pulse" />
          ) : series.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              Không có dữ liệu trong khoảng thời gian đã chọn
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 14, right: 18, left: -10, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94a3b8"
                  fontSize={11}
                  minTickGap={series.length > 40 ? 20 : 8}
                />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as ViewStatsPoint;
                    const title =
                      activeRange === '24h'
                        ? row.label
                        : stats?.granularity === 'month'
                          ? `Tháng ${row.label.replace(/^T/, '')}`
                          : stats?.granularity === 'week'
                            ? `Tuần từ ${formatDateVN(row.date)}`
                            : `Ngày ${formatDateVN(row.date)}`;
                    return (
                      <div className="rounded-xl bg-[#130d24] border border-cyan-500/35 px-3.5 py-2.5 text-xs shadow-xl">
                        <div className="font-bold text-white">{title}</div>
                        <div className="text-cyan-300 font-semibold mt-1">
                          {row.views.toLocaleString()} lượt xem
                        </div>
                      </div>
                    );
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="views"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  dot={showAllDots ? { r: 3.5, fill: '#22d3ee', stroke: '#0c0817', strokeWidth: 1.5 } : false}
                  activeDot={{ r: 6, fill: '#a855f7', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="text-[11px] text-slate-400 mt-3 pt-2.5 border-t border-violet-500/10">
          {stats?.trackingSince ? (
            <>
              Dữ liệu theo ngày được ghi nhận thực tế từ{' '}
              <strong className="text-slate-200">{formatDateVN(stats.trackingSince)}</strong> (múi giờ Việt Nam).
              Các lượt xem cũ trước thời điểm này nằm trong chỉ số{' '}
              <strong className="text-emerald-300">Tích lũy toàn thời gian</strong>.
            </>
          ) : (
            'Bộ đếm theo ngày đã sẵn sàng — biểu đồ sẽ tự cập nhật ngay khi có lượt xem phim mới.'
          )}
        </div>
      </Card>

      {/* Top Most-Viewed Movies by Selected Period */}
      <Card
        title={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-base text-white font-bold flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              Top phim có lượt xem nhiều nhất
            </span>
            <Tag color="cyan" className="m-0 text-[11px] font-medium">
              {activeRangeBadgeLabel}
            </Tag>
            {topMovies.length > 0 && (
              <Tag color="purple" className="m-0 text-[11px]">
                Top {topMovies.length}
              </Tag>
            )}
          </div>
        }
        className="glass-panel border-0 shadow-none"
      >
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-16 w-full rounded-xl bg-violet-500/10 animate-pulse" />
            ))}
          </div>
        ) : topMovies.length === 0 ? (
          <Empty
            image={<Film className="w-10 h-10 text-violet-400/50 mx-auto mb-2" />}
            description={
              <div className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                {stats?.topMoviesTrackingSince ? (
                  <>
                    Chưa có lượt xem theo phim nào được ghi nhận trong khoảng thời gian này.
                    <br />
                    Dữ liệu xếp hạng theo phim bắt đầu từ{' '}
                    <strong className="text-slate-200">{formatDateVN(stats.topMoviesTrackingSince)}</strong>.
                  </>
                ) : (
                  'Bộ đếm lượt xem chi tiết theo từng phim theo ngày đã sẵn sàng. Bảng xếp hạng sẽ tự cập nhật ngay khi có lượt xem phim mới.'
                )}
              </div>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {topMovies.map((movie, idx) => {
              const rank = idx + 1;
              const pct = Math.max(4, Math.round((movie.views / maxTopViews) * 100));
              const typeLabel = getMovieTypeLabel(movie.type);
              return (
                <div
                  key={movie._id}
                  className="flex items-center gap-3.5 p-3 rounded-xl bg-white/[0.025] border border-violet-500/15 hover:border-cyan-500/30 transition-colors"
                >
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${getRankStyle(rank)}`}
                  >
                    #{rank}
                  </div>

                  <img
                    src={movie.poster_url || movie.thumb_url || FALLBACK_POSTER}
                    alt={movie.name}
                    className="w-10 h-14 object-cover rounded-lg shrink-0 border border-violet-500/20 bg-black/40"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_POSTER;
                    }}
                  />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-bold text-white truncate max-w-full">
                        {movie.name}
                      </span>
                      {movie.origin_name && (
                        <span className="text-xs text-slate-400 truncate max-w-[260px]">
                          {movie.origin_name}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      {movie.year && <span>{movie.year}</span>}
                      {movie.quality && (
                        <Tag color="geekblue" className="m-0 text-[10px] px-1.5 py-0 leading-4">
                          {movie.quality}
                        </Tag>
                      )}
                      {typeLabel && (
                        <Tag className="m-0 text-[10px] px-1.5 py-0 leading-4 border-violet-500/30 text-violet-300 bg-violet-500/10">
                          {typeLabel}
                        </Tag>
                      )}
                    </div>

                    <div className="h-1.5 w-full max-w-md rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-2">
                    <div className="text-base font-black text-cyan-300 tabular-nums leading-tight">
                      {movie.views.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">lượt trong kỳ</div>
                    <div className="text-[10px] text-emerald-300/80 mt-0.5 tabular-nums">
                      Tổng: {(movie.totalViews ?? 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="text-[11px] text-slate-400 mt-4 pt-2.5 border-t border-violet-500/10">
          {stats?.topMoviesTrackingSince ? (
            <>
              Xếp hạng theo kỳ được tính từ bảng thống kê lượt xem phim theo ngày (ghi nhận từ{' '}
              <strong className="text-slate-200">{formatDateVN(stats.topMoviesTrackingSince)}</strong>).
              Số <strong className="text-emerald-300">Tổng</strong> bên dưới là lượt xem tích lũy toàn thời gian của phim.
            </>
          ) : (
            'Ghi chú: lượt xem cũ trước bản cập nhật chỉ lưu tổng tích lũy của từng phim (chưa tách theo ngày), nên bảng xếp hạng theo từng kỳ sẽ tích lũy dữ liệu thực kể từ hôm nay.'
          )}
        </div>
      </Card>
    </div>
  );
}
