import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Empty,
  Image,
  Input,
  InputNumber,
  Radio,
  Select,
  Space,
  Spin,
  Tag,
  Tooltip,
  message,
} from 'antd';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
  SearchOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { SlidersHorizontal } from 'lucide-react';
import {
  useAdminSlider,
  useUpdateAdminSlider,
  useRefreshHomeSlider,
  useSyncSliderBackdrops,
  SliderMode,
} from '@hooks/useSliders';
import { useFilms } from '@hooks/useFilms';
import { useDebounce } from '@hooks/useDebounce';
import { Movie } from '@types';
import { getErrorMessage } from '@utils/error';
import { SlidersSkeleton } from '@components/common/PageSkeleton';

const FALLBACK_POSTER = 'https://placehold.co/120x68/1a102f/a855f7?text=No+Image';

const REFRESH_INTERVAL_OPTIONS = [
  { value: 0, label: 'Luôn mới nhất (mỗi lần crawl)' },
  { value: 24, label: 'Mỗi 1 ngày (24 giờ)' },
  { value: 48, label: 'Mỗi 2 ngày (48 giờ)' },
  { value: 72, label: 'Mỗi 3 ngày (72 giờ)' },
  { value: 168, label: 'Mỗi 7 ngày (1 tuần)' },
];

function formatDateTime(iso?: string | null): string {
  if (!iso) return 'Chưa có';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Chưa có';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCountdown(iso?: string | null): string {
  if (!iso) return '—';
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return '—';
  const diffMs = target - Date.now();
  if (diffMs <= 0) return 'đã đến hạn cập nhật';
  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 1) return 'còn dưới 1 phút';
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `còn ${days} ngày ${hours} giờ`;
  if (hours > 0) return `còn ${hours} giờ ${minutes} phút`;
  return `còn ${minutes} phút`;
}

export default function SlidersPage() {
  const { data: sliderData, isLoading, isFetching, refetch } = useAdminSlider();
  const updateMutation = useUpdateAdminSlider();
  const refreshMutation = useRefreshHomeSlider();
  const syncBackdropsMutation = useSyncSliderBackdrops();

  const [mode, setMode] = useState<SliderMode>('latest');
  const [limit, setLimit] = useState<number>(6);
  const [refreshIntervalHours, setRefreshIntervalHours] = useState<number>(48);
  const [selectedMovies, setSelectedMovies] = useState<Movie[]>([]);
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 350);

  useEffect(() => {
    if (!sliderData) return;
    setMode(sliderData.mode === 'manual' ? 'manual' : 'latest');
    setLimit(sliderData.limit || 6);
    setRefreshIntervalHours(
      typeof sliderData.refresh_interval_hours === 'number'
        ? sliderData.refresh_interval_hours
        : 48
    );
    setSelectedMovies(sliderData.selected_movies || []);
  }, [sliderData]);

  const { data: searchResult, isFetching: isSearching } = useFilms({
    page: 1,
    limit: 12,
    keyword: debouncedSearch.trim() || undefined,
    is_public: 'true',
    sort: '-year',
  });

  const selectedIdSet = useMemo(
    () => new Set(selectedMovies.map((m) => m._id)),
    [selectedMovies]
  );

  const candidateMovies = searchResult?.items || [];

  const handleAddMovie = (movie: Movie) => {
    if (selectedIdSet.has(movie._id)) {
      message.info('Phim này đã có trong danh sách slider');
      return;
    }
    if (selectedMovies.length >= 12) {
      message.warning('Tối đa 12 phim trong danh sách slider');
      return;
    }
    setSelectedMovies((prev) => [...prev, movie]);
  };

  const handleRemoveMovie = (id: string) => {
    setSelectedMovies((prev) => prev.filter((m) => m._id !== id));
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    setSelectedMovies((prev) => {
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync({
        mode,
        limit,
        movie_ids: selectedMovies.map((m) => m._id),
        ...(mode === 'latest' ? { refresh_interval_hours: refreshIntervalHours } : {}),
      });
      message.success('Đã lưu cấu hình slider trang chủ!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể lưu cấu hình slider'));
    }
  };

  const handleRefreshSnapshot = async () => {
    try {
      await refreshMutation.mutateAsync();
      message.success('Đã chốt lại danh sách phim mới nhất cho slider!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể chốt lại slider lúc này'));
    }
  };

  const handleSyncBackdrops = async () => {
    try {
      const res = await syncBackdropsMutation.mutateAsync({ force: false });
      message.success(
        `Đã quét ${res.totalChecked} phim: cập nhật ${res.updated} ảnh HD, bỏ qua ${res.skipped}, không tìm thấy ${res.notFound}.`
      );
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể đồng bộ ảnh nền HD từ TMDB'));
    }
  };

  const previewMovies =
    mode === 'manual' && selectedMovies.length > 0
      ? selectedMovies.filter((m) => m.is_public !== false).slice(0, limit)
      : sliderData?.movies || [];

  if (isLoading) {
    return <SlidersSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <SlidersHorizontal className="w-6 h-6 text-violet-400" />
            <span>Quản lý Slider Trang Chủ</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-1">
            Mặc định hiển thị các phim mới nhất hoặc chọn thủ công danh sách phim nổi bật
          </p>
        </div>

        <Space wrap>
          <Button
            icon={<ReloadOutlined spin={isFetching} />}
            onClick={() => refetch()}
            disabled={isLoading}
          >
            Làm mới
          </Button>
          <Tooltip title="Tìm và lưu ảnh nền w1280 từ TMDB cho các phim chưa có backdrop HD">
            <Button
              icon={<PictureOutlined />}
              loading={syncBackdropsMutation.isPending}
              onClick={handleSyncBackdrops}
              disabled={isLoading}
            >
              Đồng bộ ảnh HD (TMDB)
            </Button>
          </Tooltip>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={updateMutation.isPending}
            onClick={handleSave}
            className="bg-violet-600 hover:bg-violet-500"
          >
            Lưu cấu hình
          </Button>
        </Space>
      </div>

      {/* Mode & Limit Settings */}
      <Card className="glass-panel border-0" loading={isLoading}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-violet-300/70">
              Chế độ hiển thị Slider
            </div>
            <Radio.Group
              value={mode}
              onChange={(e) => setMode(e.target.value as SliderMode)}
              optionType="button"
              buttonStyle="solid"
            >
              <Radio.Button value="latest">Mặc định (Phim mới nhất)</Radio.Button>
              <Radio.Button value="manual">Chọn phim thủ công</Radio.Button>
            </Radio.Group>
            <p className="text-xs text-slate-400">
              {mode === 'latest'
                ? 'Hệ thống tự động chọn các phim công khai mới nhất và giữ ổn định theo chu kỳ đã chọn (mặc định 2 ngày đổi một lần).'
                : 'Hiển thị cố định đúng các phim bạn đã chọn bên dưới theo thứ tự ưu tiên — không áp dụng chu kỳ tự động đổi (nếu trống sẽ tự fallback về phim mới nhất).'}
            </p>
          </div>

          <div className="flex flex-wrap items-start gap-6 shrink-0">
            {mode === 'latest' && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-violet-300/70">
                  Chu kỳ đổi slider
                </div>
                <Select
                  value={refreshIntervalHours}
                  onChange={(val) => setRefreshIntervalHours(val)}
                  options={REFRESH_INTERVAL_OPTIONS}
                  className="w-60"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-violet-300/70">
                Số lượng slide tối đa
              </div>
              <div className="flex items-center gap-2">
                <InputNumber
                  min={1}
                  max={12}
                  value={limit}
                  onChange={(val) => setLimit(typeof val === 'number' ? val : 6)}
                  className="w-28"
                />
                <span className="text-xs text-slate-400">phim (1 – 12)</span>
              </div>
            </div>
          </div>
        </div>

        {mode === 'latest' && (
          <div className="mt-5 pt-4 border-t border-violet-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ClockCircleOutlined className="text-violet-400" />
                <span className="text-slate-400">Cập nhật gần nhất:</span>
                <span className="font-semibold text-white">
                  {sliderData?.refresh_interval_hours === 0
                    ? 'Tự động theo thời gian thực'
                    : formatDateTime(sliderData?.last_refreshed_at)}
                </span>
              </span>
              {sliderData?.refresh_interval_hours !== 0 && sliderData?.next_refresh_at && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-slate-400">Đổi tiếp theo:</span>
                  <Tag color="geekblue" className="mr-0">
                    {formatDateTime(sliderData.next_refresh_at)} (
                    {formatCountdown(sliderData.next_refresh_at)})
                  </Tag>
                </span>
              )}
            </div>

            <Tooltip title="Bỏ qua chu kỳ chờ và chốt ngay các phim mới nhất hiện có làm slider">
              <Button
                icon={<SyncOutlined spin={refreshMutation.isPending} />}
                loading={refreshMutation.isPending}
                onClick={handleRefreshSnapshot}
                disabled={isLoading}
                className="shrink-0"
              >
                Chốt phim mới ngay
              </Button>
            </Tooltip>
          </div>
        )}
      </Card>

      {/* Manual Selection Workspace */}
      {mode === 'manual' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Selected Slider Movies */}
          <Card
            className="glass-panel border-0 xl:col-span-6"
            title={
              <div className="flex items-center justify-between">
                <span className="text-white font-bold">
                  Phim đang chọn cho Slider ({selectedMovies.length}/{limit})
                </span>
                {selectedMovies.length > 0 && (
                  <Button
                    type="text"
                    size="small"
                    danger
                    onClick={() => setSelectedMovies([])}
                  >
                    Xóa tất cả
                  </Button>
                )}
              </div>
            }
          >
            {selectedMovies.length === 0 ? (
              <Empty
                description={
                  <span className="text-slate-400 text-xs">
                    Chưa chọn phim nào. Tìm phim ở khung bên phải rồi bấm Thêm.
                  </span>
                }
              />
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {selectedMovies.map((movie, idx) => (
                  <div
                    key={movie._id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-violet-950/30 border border-violet-500/20"
                  >
                    <span className="w-6 text-center text-sm font-black text-violet-300 shrink-0">
                      {idx + 1}
                    </span>
                    <Image
                      src={movie.thumb_url || movie.poster_url || FALLBACK_POSTER}
                      width={76}
                      height={44}
                      className="object-cover rounded-md shrink-0 border border-violet-500/20"
                      fallback={FALLBACK_POSTER}
                      preview={false}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate">
                        {movie.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-400">
                        <span>{movie.year || 'N/A'}</span>
                        <span>•</span>
                        <span>{movie.quality || 'HD'}</span>
                        {movie.is_public === false && (
                          <Tag color="red" className="mr-0 text-[10px] px-1 py-0">
                            Đang ẩn
                          </Tag>
                        )}
                        {idx >= limit && (
                          <Tag color="gold" className="mr-0 text-[10px] px-1 py-0">
                            Ngoài giới hạn ({limit})
                          </Tag>
                        )}
                      </div>
                    </div>
                    <Space size={4}>
                      <Tooltip title="Đưa lên">
                        <Button
                          size="small"
                          type="text"
                          icon={<ArrowUpOutlined />}
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, 'up')}
                        />
                      </Tooltip>
                      <Tooltip title="Đưa xuống">
                        <Button
                          size="small"
                          type="text"
                          icon={<ArrowDownOutlined />}
                          disabled={idx === selectedMovies.length - 1}
                          onClick={() => handleMove(idx, 'down')}
                        />
                      </Tooltip>
                      <Tooltip title="Bỏ khỏi slider">
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => handleRemoveMovie(movie._id)}
                        />
                      </Tooltip>
                    </Space>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Right: Search & Pick Movies */}
          <Card
            className="glass-panel border-0 xl:col-span-6"
            title={<span className="text-white font-bold">Tìm và thêm phim</span>}
          >
            <div className="space-y-4">
              <Input
                allowClear
                prefix={<SearchOutlined className="text-violet-400" />}
                placeholder="Nhập tên phim để tìm kiếm..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />

              <Spin spinning={isSearching} tip="Đang tìm phim...">
                {candidateMovies.length === 0 ? (
                  <Empty
                    description={
                      <span className="text-slate-400 text-xs">
                        {isSearching ? 'Đang tìm phim...' : 'Không tìm thấy phim phù hợp'}
                      </span>
                    }
                  />
                ) : (
                  <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                    {candidateMovies.map((movie) => {
                      const alreadyAdded = selectedIdSet.has(movie._id);
                      return (
                        <div
                          key={movie._id}
                          className="flex items-center gap-3 p-2 rounded-xl bg-black/20 border border-violet-500/10 hover:border-violet-500/30 transition-colors"
                        >
                          <Image
                            src={movie.thumb_url || movie.poster_url || FALLBACK_POSTER}
                            width={72}
                            height={42}
                            className="object-cover rounded-md shrink-0"
                            fallback={FALLBACK_POSTER}
                            preview={false}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-white truncate">
                              {movie.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {movie.origin_name ? `${movie.origin_name} • ` : ''}
                              {movie.year || 'N/A'} • {movie.quality || 'HD'}
                            </div>
                          </div>
                          <Button
                            size="small"
                            type={alreadyAdded ? 'default' : 'primary'}
                            icon={<PlusOutlined />}
                            disabled={alreadyAdded}
                            onClick={() => handleAddMovie(movie)}
                            className={alreadyAdded ? '' : 'bg-violet-600 hover:bg-violet-500'}
                          >
                            {alreadyAdded ? 'Đã chọn' : 'Thêm'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Spin>
            </div>
          </Card>
        </div>
      )}

      {/* Preview Active Slides */}
      <Card
        className="glass-panel border-0"
        title={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-white font-bold">Xem trước Slider đang áp dụng</span>
            <Tag color={mode === 'manual' ? 'purple' : 'cyan'}>
              {mode === 'manual' ? 'Thủ công' : 'Mặc định: Phim mới nhất'}
            </Tag>
            <Tag>{previewMovies.length} phim</Tag>
          </div>
        }
      >
        {previewMovies.length === 0 ? (
          <Empty description={<span className="text-slate-400 text-xs">Chưa có phim hiển thị</span>} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {previewMovies.map((movie, idx) => (
              <div
                key={movie._id}
                className="rounded-xl overflow-hidden border border-violet-500/20 bg-violet-950/30"
              >
                <div className="relative aspect-video bg-black/40">
                  <img
                    src={movie.backdrop_url || movie.thumb_url || movie.poster_url || FALLBACK_POSTER}
                    alt={movie.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-bold text-violet-300">
                    #{idx + 1}
                  </span>
                  {movie.backdrop_url && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-emerald-600/90 text-[10px] font-bold text-white">
                      HD
                    </span>
                  )}
                </div>
                <div className="p-2">
                  <div className="text-xs font-semibold text-white truncate">{movie.name}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {movie.year || 'N/A'} • {movie.quality || 'HD'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
