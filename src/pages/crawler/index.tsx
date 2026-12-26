import React, { useRef, useState } from 'react';
import { getErrorMessage } from '@utils/error';
import {
  Button,
  Card,
  Table,
  Input,
  InputNumber,
  Select,
  Tag,
  Modal,
  message,
  Progress,
} from 'antd';
import {
  RobotOutlined,
  ReloadOutlined,
  CloudDownloadOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SyncOutlined,
  EyeOutlined,
  ThunderboltOutlined,
  StopOutlined,
} from '@ant-design/icons';
import {
  useCrawlerHistory,
  useCrawlerDashboard,
  useSyncRecentMovies,
  useSyncCinemaMovies,
  useSyncCategoryMovies,
  useSyncCountryMovies,
  useSyncMovieDetail,
  useSyncTaxonomies,
} from '@hooks/useCrawler';
import { useCategories } from '@hooks/useCategories';
import { useCountries } from '@hooks/useCountries';
import { CrawlerHistory } from '@types';

export default function CrawlPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [recentPageFrom, setRecentPageFrom] = useState<number>(1);
  const [recentPageTo, setRecentPageTo] = useState<number>(1);
  const [isRangeCrawling, setIsRangeCrawling] = useState(false);
  const [rangeProgress, setRangeProgress] = useState<{ current: number; total: number; currentPage: number }>({
    current: 0,
    total: 0,
    currentPage: 1,
  });
  const stopRangeRef = useRef(false);
  const [cinemaPage, setCinemaPage] = useState<number>(1);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | undefined>(undefined);
  const [catPageFrom, setCatPageFrom] = useState<number>(1);
  const [catPageTo, setCatPageTo] = useState<number>(1);
  const [isCategoryCrawling, setIsCategoryCrawling] = useState(false);
  const [catProgress, setCatProgress] = useState<{ current: number; total: number; currentPage: number }>({
    current: 0,
    total: 0,
    currentPage: 1,
  });
  const [catMeta, setCatMeta] = useState<{ slug: string; totalItems?: number; totalPages?: number } | null>(null);
  const stopCategoryRef = useRef(false);
  const [selectedCountrySlug, setSelectedCountrySlug] = useState<string | undefined>(undefined);
  const [countryPageFrom, setCountryPageFrom] = useState<number>(1);
  const [countryPageTo, setCountryPageTo] = useState<number>(1);
  const [isCountryCrawling, setIsCountryCrawling] = useState(false);
  const [countryProgress, setCountryProgress] = useState<{ current: number; total: number; currentPage: number }>({
    current: 0,
    total: 0,
    currentPage: 1,
  });
  const [countryMeta, setCountryMeta] = useState<{ slug: string; totalItems?: number; totalPages?: number } | null>(null);
  const stopCountryRef = useRef(false);
  const [singleMovieSlug, setSingleMovieSlug] = useState('');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<CrawlerHistory | null>(null);

  const { data, isLoading, refetch, isFetching } = useCrawlerHistory(page, pageSize);
  const { data: dash, isLoading: isDashLoading } = useCrawlerDashboard();
  const { data: categories = [], isLoading: isCategoriesLoading } = useCategories();
  const { data: countries = [], isLoading: isCountriesLoading } = useCountries();

  const syncRecentMutation = useSyncRecentMovies();
  const syncCinemaMutation = useSyncCinemaMovies();
  const syncCategoryMutation = useSyncCategoryMovies();
  const syncCountryMutation = useSyncCountryMovies();
  const syncMovieMutation = useSyncMovieDetail();
  const syncTaxonomiesMutation = useSyncTaxonomies();

  const historyItems: CrawlerHistory[] =
    data?.data || (data as { items?: CrawlerHistory[] } | undefined)?.items || [];
  const total = data?.total || 0;

  const handleSyncRecentRange = async () => {
    const start = Math.max(1, recentPageFrom);
    const end = Math.max(start, recentPageTo);
    const totalPages = end - start + 1;

    stopRangeRef.current = false;
    setIsRangeCrawling(true);
    setRangeProgress({ current: 0, total: totalPages, currentPage: start });

    let successPages = 0;
    let failedPages = 0;

    try {
      for (let p = start; p <= end; p++) {
        if (stopRangeRef.current) {
          message.warning(`Đã dừng crawl ở trang ${p}. Hoàn thành ${successPages}/${totalPages} trang.`);
          break;
        }
        setRangeProgress({ current: p - start, total: totalPages, currentPage: p });
        try {
          await syncRecentMutation.mutateAsync(p);
          successPages++;
        } catch {
          failedPages++;
        }
        setRangeProgress({ current: p - start + 1, total: totalPages, currentPage: p });
      }
      if (!stopRangeRef.current) {
        if (failedPages === 0) {
          message.success(`Đã crawl xong ${successPages} trang (${start} → ${end})!`);
        } else {
          message.warning(`Hoàn tất: ${successPages} trang thành công, ${failedPages} trang lỗi.`);
        }
      }
    } finally {
      setIsRangeCrawling(false);
      stopRangeRef.current = false;
    }
  };

  const handleStopRangeCrawl = () => {
    stopRangeRef.current = true;
  };

  const handleSyncSingleMovie = async () => {
    if (!singleMovieSlug.trim()) {
      message.warning('Vui lòng nhập slug phim cần crawl!');
      return;
    }
    try {
      await syncMovieMutation.mutateAsync(singleMovieSlug.trim());
      message.success(`Đã kích hoạt crawl phim ${singleMovieSlug}!`);
      setSingleMovieSlug('');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi khi crawl phim'));
    }
  };

  const handleSyncCinemaMovies = async () => {
    try {
      const res = await syncCinemaMutation.mutateAsync({ page: cinemaPage, limit: 24 });
      message.success(
        `Đã đồng bộ phim chiếu rạp trang ${cinemaPage}: ${res?.synced ?? 0}/${res?.total ?? 0} phim!`,
      );
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi khi crawl phim chiếu rạp'));
    }
  };

  const handleSyncCategoryRange = async () => {
    if (!selectedCategorySlug) {
      message.warning('Vui lòng chọn thể loại phim cần crawl!');
      return;
    }
    const start = Math.max(1, catPageFrom);
    const end = Math.max(start, catPageTo);
    const totalPages = end - start + 1;

    stopCategoryRef.current = false;
    setIsCategoryCrawling(true);
    setCatProgress({ current: 0, total: totalPages, currentPage: start });

    let successPages = 0;
    let failedPages = 0;
    let totalSyncedMovies = 0;

    try {
      for (let p = start; p <= end; p++) {
        if (stopCategoryRef.current) {
          message.warning(
            `Đã dừng crawl thể loại "${selectedCategorySlug}" ở trang ${p}. Hoàn thành ${successPages}/${totalPages} trang (${totalSyncedMovies} phim).`,
          );
          break;
        }
        setCatProgress({ current: p - start, total: totalPages, currentPage: p });
        try {
          const res = await syncCategoryMutation.mutateAsync({
            slug: selectedCategorySlug,
            page: p,
            limit: 24,
          });
          if (res?.totalItems !== undefined || res?.totalPages !== undefined) {
            setCatMeta({
              slug: selectedCategorySlug,
              totalItems: res.totalItems,
              totalPages: res.totalPages,
            });
          }
          if (res?.is_success === false) {
            failedPages++;
          } else {
            successPages++;
            totalSyncedMovies += res?.synced ?? 0;
          }
        } catch {
          failedPages++;
        }
        setCatProgress({ current: p - start + 1, total: totalPages, currentPage: p });
      }
      if (!stopCategoryRef.current) {
        if (failedPages === 0) {
          message.success(
            `Đã crawl thể loại "${selectedCategorySlug}" (${successPages} trang, ${totalSyncedMovies} phim)!`,
          );
        } else {
          message.warning(
            `Hoàn tất thể loại "${selectedCategorySlug}": ${successPages} trang OK (${totalSyncedMovies} phim), ${failedPages} trang lỗi.`,
          );
        }
      }
    } finally {
      setIsCategoryCrawling(false);
      stopCategoryRef.current = false;
    }
  };

  const handleStopCategoryCrawl = () => {
    stopCategoryRef.current = true;
  };

  const handleSyncCountryRange = async () => {
    if (!selectedCountrySlug) {
      message.warning('Vui lòng chọn quốc gia cần crawl!');
      return;
    }
    const start = Math.max(1, countryPageFrom);
    const end = Math.max(start, countryPageTo);
    const totalPages = end - start + 1;

    stopCountryRef.current = false;
    setIsCountryCrawling(true);
    setCountryProgress({ current: 0, total: totalPages, currentPage: start });

    let successPages = 0;
    let failedPages = 0;
    let totalSyncedMovies = 0;

    try {
      for (let p = start; p <= end; p++) {
        if (stopCountryRef.current) {
          message.warning(
            `Đã dừng crawl quốc gia "${selectedCountrySlug}" ở trang ${p}. Hoàn thành ${successPages}/${totalPages} trang (${totalSyncedMovies} phim).`,
          );
          break;
        }
        setCountryProgress({ current: p - start, total: totalPages, currentPage: p });
        try {
          const res = await syncCountryMutation.mutateAsync({
            slug: selectedCountrySlug,
            page: p,
            limit: 24,
          });
          if (res?.totalItems !== undefined || res?.totalPages !== undefined) {
            setCountryMeta({
              slug: selectedCountrySlug,
              totalItems: res.totalItems,
              totalPages: res.totalPages,
            });
          }
          if (res?.is_success === false) {
            failedPages++;
          } else {
            successPages++;
            totalSyncedMovies += res?.synced ?? 0;
          }
        } catch {
          failedPages++;
        }
        setCountryProgress({ current: p - start + 1, total: totalPages, currentPage: p });
      }
      if (!stopCountryRef.current) {
        if (failedPages === 0) {
          message.success(
            `Đã crawl quốc gia "${selectedCountrySlug}" (${successPages} trang, ${totalSyncedMovies} phim)!`,
          );
        } else {
          message.warning(
            `Hoàn tất quốc gia "${selectedCountrySlug}": ${successPages} trang OK (${totalSyncedMovies} phim), ${failedPages} trang lỗi.`,
          );
        }
      }
    } finally {
      setIsCountryCrawling(false);
      stopCountryRef.current = false;
    }
  };

  const handleStopCountryCrawl = () => {
    stopCountryRef.current = true;
  };

  const handleSyncTaxonomies = async () => {
    try {
      await syncTaxonomiesMutation.mutateAsync();
      message.success('Đã đồng bộ thể loại và quốc gia thành công!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi khi đồng bộ danh mục'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <RobotOutlined className="text-violet-400" />
            <span>Hệ thống Crawl Phim Tự Động</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">
            Thu thập & đồng bộ hóa dữ liệu phim từ KKPhim / Ophim
          </p>
        </div>
        <Button icon={<ReloadOutlined spin={isFetching} />} onClick={() => refetch()}>
          Làm mới
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-panel border-0">
          <div className="text-xs text-violet-300/70 font-medium">Tổng số lần Crawl</div>
          <div className="text-2xl font-black text-white mt-1">
            {isDashLoading ? (
              <div className="h-8 w-16 rounded-lg bg-violet-500/15 animate-pulse" />
            ) : (
              dash?.totalHistory ?? dash?.totalRuns ?? total ?? 0
            )}
          </div>
        </Card>
        <Card className="glass-panel border-0">
          <div className="text-xs text-emerald-400/80 font-medium">Thành công</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {isDashLoading ? (
              <div className="h-8 w-16 rounded-lg bg-emerald-500/15 animate-pulse" />
            ) : (
              dash?.successCount ?? dash?.successful ?? 0
            )}
          </div>
        </Card>
        <Card className="glass-panel border-0">
          <div className="text-xs text-rose-400/80 font-medium">Thất bại</div>
          <div className="text-2xl font-black text-rose-400 mt-1">
            {isDashLoading ? (
              <div className="h-8 w-16 rounded-lg bg-rose-500/15 animate-pulse" />
            ) : (
              dash?.failedCount ?? dash?.failed ?? 0
            )}
          </div>
        </Card>
        <Card className="glass-panel border-0">
          <div className="text-xs text-fuchsia-400/80 font-medium">Tổng phim đã đồng bộ</div>
          <div className="text-2xl font-black text-fuchsia-400 mt-1">
            {isDashLoading ? (
              <div className="h-8 w-20 rounded-lg bg-fuchsia-500/15 animate-pulse" />
            ) : (
              dash?.totalMovies ?? 0
            )}
          </div>
          {!isDashLoading && (dash?.avgDurationMs !== undefined || dash?.maxDurationMs !== undefined) && (
            <div className="text-[11px] text-slate-400 mt-1">
              {dash?.avgDurationMs !== undefined && `TB: ${(dash.avgDurationMs / 1000).toFixed(2)}s`}
              {dash?.avgDurationMs !== undefined && dash?.maxDurationMs !== undefined && ' | '}
              {dash?.maxDurationMs !== undefined && `Max: ${(dash.maxDurationMs / 1000).toFixed(2)}s`}
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card title={<span className="text-sm text-white font-semibold flex items-center gap-2"><ThunderboltOutlined className="text-violet-400" />Crawl phim mới theo dải trang</span>} className="glass-panel border-0">
            <div className="space-y-3">
              <p className="text-xs text-slate-300">Crawl tuần tự từ trang bắt đầu đến trang kết thúc:</p>
              <div className="flex items-center gap-2">
                <InputNumber
                  min={1}
                  max={200}
                  value={recentPageFrom}
                  disabled={isRangeCrawling}
                  onChange={(v) => setRecentPageFrom(v || 1)}
                  className="w-20"
                  placeholder="Từ"
                />
                <span className="text-xs text-slate-400">→</span>
                <InputNumber
                  min={recentPageFrom}
                  max={200}
                  value={recentPageTo}
                  disabled={isRangeCrawling}
                  onChange={(v) => setRecentPageTo(v || recentPageFrom)}
                  className="w-20"
                  placeholder="Đến"
                />
                {isRangeCrawling ? (
                  <Button danger icon={<StopOutlined />} onClick={handleStopRangeCrawl} className="flex-1">
                    Dừng
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    icon={<CloudDownloadOutlined />}
                    loading={syncRecentMutation.isPending}
                    onClick={handleSyncRecentRange}
                    className="bg-violet-600 flex-1"
                  >
                    Bắt đầu
                  </Button>
                )}
              </div>
              {isRangeCrawling && rangeProgress.total > 0 && (
                <div className="pt-1">
                  <div className="flex justify-between text-[11px] text-violet-300 mb-1">
                    <span>Đang crawl trang {rangeProgress.currentPage}...</span>
                    <span>{rangeProgress.current}/{rangeProgress.total}</span>
                  </div>
                  <Progress
                    percent={Math.round((rangeProgress.current / rangeProgress.total) * 100)}
                    size="small"
                    strokeColor="#8b5cf6"
                  />
                </div>
              )}
            </div>
          </Card>

          <Card title={<span className="text-sm text-white font-semibold flex items-center gap-2"><CloudDownloadOutlined className="text-cyan-400" />Crawl phim theo thể loại</span>} className="glass-panel border-0">
            <div className="space-y-3">
              <Select
                showSearch
                allowClear
                placeholder="Chọn thể loại phim..."
                loading={isCategoriesLoading}
                disabled={isCategoryCrawling}
                value={selectedCategorySlug}
                optionFilterProp="label"
                className="w-full"
                onChange={(val) => {
                  setSelectedCategorySlug(val);
                  setCatMeta(null);
                }}
                options={categories.map((cat) => ({
                  value: cat.slug,
                  label: `${cat.name} (${cat.slug})${cat.is_public === false ? ' [Đang ẩn]' : ''}`,
                }))}
              />
              <div className="flex items-center gap-2">
                <InputNumber
                  min={1}
                  max={500}
                  value={catPageFrom}
                  disabled={isCategoryCrawling}
                  onChange={(v) => {
                    const next = v || 1;
                    setCatPageFrom(next);
                    if (catPageTo < next) setCatPageTo(next);
                  }}
                  className="w-20"
                  placeholder="Từ"
                />
                <span className="text-xs text-slate-400">→</span>
                <InputNumber
                  min={catPageFrom}
                  max={500}
                  value={catPageTo}
                  disabled={isCategoryCrawling}
                  onChange={(v) => setCatPageTo(v || catPageFrom)}
                  className="w-20"
                  placeholder="Đến"
                />
                {isCategoryCrawling ? (
                  <Button danger icon={<StopOutlined />} onClick={handleStopCategoryCrawl} className="flex-1">
                    Dừng
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    icon={<CloudDownloadOutlined />}
                    loading={syncCategoryMutation.isPending}
                    onClick={handleSyncCategoryRange}
                    className="bg-cyan-600 hover:bg-cyan-500 flex-1"
                  >
                    Crawl ngay
                  </Button>
                )}
              </div>
              {selectedCategorySlug === 'chieu-rap' && (
                <div className="text-[11px] text-amber-300/85">
                  Tự động dùng endpoint phim chiếu rạp (<code>chieurap: true</code>).
                </div>
              )}
              {catMeta && catMeta.slug === selectedCategorySlug && catMeta.totalItems !== undefined && (
                <div className="text-[11px] text-cyan-300/85">
                  Nguồn API có khoảng <strong>{catMeta.totalItems.toLocaleString()}</strong> phim
                  {catMeta.totalPages ? ` (${catMeta.totalPages.toLocaleString()} trang)` : ''}.
                </div>
              )}
              {isCategoryCrawling && catProgress.total > 0 && (
                <div className="pt-1">
                  <div className="flex justify-between text-[11px] text-cyan-300 mb-1">
                    <span>Đang crawl {selectedCategorySlug} — trang {catProgress.currentPage}...</span>
                    <span>{catProgress.current}/{catProgress.total}</span>
                  </div>
                  <Progress
                    percent={Math.round((catProgress.current / catProgress.total) * 100)}
                    size="small"
                    strokeColor="#06b6d4"
                  />
                </div>
              )}
            </div>
          </Card>

          <Card title={<span className="text-sm text-white font-semibold flex items-center gap-2"><CloudDownloadOutlined className="text-indigo-400" />Crawl phim theo quốc gia</span>} className="glass-panel border-0">
            <div className="space-y-3">
              <Select
                showSearch
                allowClear
                placeholder="Chọn quốc gia..."
                loading={isCountriesLoading}
                disabled={isCountryCrawling}
                value={selectedCountrySlug}
                optionFilterProp="label"
                className="w-full"
                onChange={(val) => {
                  setSelectedCountrySlug(val);
                  setCountryMeta(null);
                }}
                options={countries.map((cnt) => ({
                  value: cnt.slug,
                  label: `${cnt.name} (${cnt.slug})${cnt.is_public === false ? ' [Đang ẩn]' : ''}`,
                }))}
              />
              <div className="flex items-center gap-2">
                <InputNumber
                  min={1}
                  max={600}
                  value={countryPageFrom}
                  disabled={isCountryCrawling}
                  onChange={(v) => {
                    const next = v || 1;
                    setCountryPageFrom(next);
                    if (countryPageTo < next) setCountryPageTo(next);
                  }}
                  className="w-20"
                  placeholder="Từ"
                />
                <span className="text-xs text-slate-400">→</span>
                <InputNumber
                  min={countryPageFrom}
                  max={600}
                  value={countryPageTo}
                  disabled={isCountryCrawling}
                  onChange={(v) => setCountryPageTo(v || countryPageFrom)}
                  className="w-20"
                  placeholder="Đến"
                />
                {isCountryCrawling ? (
                  <Button danger icon={<StopOutlined />} onClick={handleStopCountryCrawl} className="flex-1">
                    Dừng
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    icon={<CloudDownloadOutlined />}
                    loading={syncCountryMutation.isPending}
                    onClick={handleSyncCountryRange}
                    className="bg-indigo-600 hover:bg-indigo-500 flex-1"
                  >
                    Crawl ngay
                  </Button>
                )}
              </div>
              {countryMeta && countryMeta.slug === selectedCountrySlug && countryMeta.totalItems !== undefined && (
                <div className="text-[11px] text-indigo-300/90">
                  Nguồn API có khoảng <strong>{countryMeta.totalItems.toLocaleString()}</strong> phim
                  {countryMeta.totalPages ? ` (${countryMeta.totalPages.toLocaleString()} trang)` : ''}.
                </div>
              )}
              {isCountryCrawling && countryProgress.total > 0 && (
                <div className="pt-1">
                  <div className="flex justify-between text-[11px] text-indigo-300 mb-1">
                    <span>Đang crawl {selectedCountrySlug} — trang {countryProgress.currentPage}...</span>
                    <span>{countryProgress.current}/{countryProgress.total}</span>
                  </div>
                  <Progress
                    percent={Math.round((countryProgress.current / countryProgress.total) * 100)}
                    size="small"
                    strokeColor="#6366f1"
                  />
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card title={<span className="text-sm text-white font-semibold flex items-center gap-2"><CloudDownloadOutlined className="text-amber-400" />Crawl phim chiếu rạp</span>} className="glass-panel border-0">
            <div className="space-y-3">
              <p className="text-xs text-slate-300">Đồng bộ phim chiếu rạp (tự gắn cờ <code>chieurap: true</code>):</p>
              <div className="flex items-center gap-2">
                <InputNumber
                  min={1}
                  max={50}
                  value={cinemaPage}
                  onChange={(v) => setCinemaPage(v || 1)}
                  className="w-20"
                  placeholder="Trang"
                />
                <Button
                  type="primary"
                  icon={<CloudDownloadOutlined />}
                  loading={syncCinemaMutation.isPending}
                  onClick={handleSyncCinemaMovies}
                  className="bg-amber-600 hover:bg-amber-500 flex-1"
                >
                  Crawl ngay
                </Button>
              </div>
            </div>
          </Card>

          <Card title={<span className="text-sm text-white font-semibold flex items-center gap-2"><ThunderboltOutlined className="text-violet-400" />Crawl 1 phim cụ thể</span>} className="glass-panel border-0">
            <div className="space-y-3">
              <p className="text-xs text-slate-300">Crawl thông tin & link stream theo slug:</p>
              <div className="flex gap-2">
                <Input placeholder="dau-la-dai-luc" value={singleMovieSlug} onChange={(e) => setSingleMovieSlug(e.target.value)} />
                <Button type="primary" loading={syncMovieMutation.isPending} onClick={handleSyncSingleMovie} className="bg-fuchsia-600">
                  Crawl
                </Button>
              </div>
            </div>
          </Card>

          <Card title={<span className="text-sm text-white font-semibold flex items-center gap-2"><SyncOutlined className="text-violet-400" />Đồng bộ Thể loại & Quốc gia</span>} className="glass-panel border-0">
            <div className="space-y-3">
              <p className="text-xs text-slate-300">Tự động đồng bộ thể loại và quốc gia mới nhất:</p>
              <Button block type="dashed" icon={<SyncOutlined />} loading={syncTaxonomiesMutation.isPending} onClick={handleSyncTaxonomies} className="text-violet-300 border-violet-500/30">
                Đồng bộ ngay
              </Button>
            </div>
          </Card>
        </div>
      </div>
      <Card title={<span className="text-base text-white font-bold">Lịch sử thực thi Crawl</span>} className="glass-panel border-0 shadow-none">
        <Table<CrawlerHistory>
          rowKey="_id"
          dataSource={historyItems}
          loading={isLoading}
          pagination={{
            current: page,
            pageSize,
            total,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
          columns={[
            {
              title: 'Loại Crawl',
              key: 'type',
              render: (_: unknown, record: CrawlerHistory) => {
                const taskType = record.task_type || record.type || 'recent_movies';
                const typeLabel =
                  taskType === 'recent_movies'
                    ? 'Phim mới'
                    : taskType === 'cinema_movies'
                    ? 'Chiếu rạp'
                    : taskType === 'category_movies'
                    ? 'Theo thể loại'
                    : taskType === 'country_movies'
                    ? 'Theo quốc gia'
                    : taskType === 'movie_detail'
                    ? 'Chi tiết phim'
                    : taskType === 'taxonomies'
                    ? 'Thể loại & QG'
                    : taskType;
                const typeColor =
                  taskType === 'recent_movies'
                    ? 'blue'
                    : taskType === 'cinema_movies'
                    ? 'orange'
                    : taskType === 'category_movies'
                    ? 'cyan'
                    : taskType === 'country_movies'
                    ? 'geekblue'
                    : taskType === 'movie_detail'
                    ? 'purple'
                    : taskType === 'taxonomies'
                    ? 'gold'
                    : 'default';

                return (
                  <div className="space-x-1 flex items-center flex-wrap gap-1">
                    <Tag color={typeColor}>{typeLabel}</Tag>
                    {record.slug && <span className="font-mono text-xs text-violet-300">{record.slug}</span>}
                    {record.page && <span className="text-xs text-slate-400">Trang {record.page}</span>}
                  </div>
                );
              },
            },
            {
              title: 'Trạng thái',
              key: 'status',
              render: (_: unknown, record: CrawlerHistory) => {
                const isSuccess = record.is_success !== undefined ? record.is_success : record.status === 'success';
                const isFailed = record.is_success === false || record.status === 'failed';
                if (isSuccess && record.is_success !== false) return <Tag icon={<CheckCircleOutlined />} color="success">Thành công</Tag>;
                if (isFailed) return <Tag icon={<CloseCircleOutlined />} color="error">Thất bại</Tag>;
                return <Tag icon={<SyncOutlined spin />} color="processing">Đang chạy</Tag>;
              },
            },
            {
              title: 'Kết quả',
              key: 'result',
              render: (_: unknown, r: CrawlerHistory) => {
                const totalCount = r.total ?? r.totalMovies ?? 0;
                const okCount = r.synced ?? r.successCount ?? 0;
                const errCount = r.failed ?? r.failedCount ?? 0;
                return (
                  <div className="text-xs space-x-2">
                    <span className="text-slate-300">Tổng: <strong>{totalCount}</strong></span>
                    <span className="text-emerald-400">OK: <strong>{okCount}</strong></span>
                    {errCount > 0 && <span className="text-rose-400">Lỗi: <strong>{errCount}</strong></span>}
                  </div>
                );
              },
            },
            {
              title: 'Thời gian',
              dataIndex: 'createdAt',
              key: 'createdAt',
              render: (val: string, record: CrawlerHistory) => {
                const dateStr = val ? new Date(val).toLocaleString('vi-VN') : '-';
                const duration = record.duration_ms !== undefined
                  ? record.duration_ms > 1000
                    ? ` (${(record.duration_ms / 1000).toFixed(1)}s)`
                    : ` (${record.duration_ms}ms)`
                  : '';
                return (
                  <div className="text-xs text-slate-300">
                    <span>{dateStr}</span>
                    {duration && <span className="text-violet-300/80 font-mono text-[11px] ml-1">{duration}</span>}
                  </div>
                );
              },
            },
            {
              title: 'Chi tiết',
              key: 'actions',
              render: (_: unknown, record: CrawlerHistory) => (
                <Button
                  size="small"
                  type="link"
                  icon={<EyeOutlined />}
                  onClick={() => {
                    setSelectedHistory(record);
                    setDetailModalOpen(true);
                  }}
                >
                  Log
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={`Chi tiết Lần Crawl: ${selectedHistory?.task_type || selectedHistory?.type || ''}`}
        open={detailModalOpen}
        onCancel={() => {
          setDetailModalOpen(false);
          setSelectedHistory(null);
        }}
        footer={[<Button key="close" onClick={() => setDetailModalOpen(false)}>Đóng</Button>]}
        width={650}
      >
        <div className="space-y-3 py-2">
          {selectedHistory?.message && (
            <div className="p-3 bg-slate-900/80 border border-violet-500/30 rounded-lg text-violet-200 text-xs">
              <strong>Thông báo:</strong> {selectedHistory.message}
            </div>
          )}
          {selectedHistory?.error && (
            <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-lg text-rose-300 text-xs font-mono">
              <strong>Lỗi:</strong> {selectedHistory.error}
            </div>
          )}
          <div className="p-3 bg-violet-950/20 border border-violet-500/20 rounded-lg max-h-80 overflow-y-auto font-mono text-xs text-slate-300">
            <pre>{JSON.stringify(selectedHistory?.details || selectedHistory, null, 2)}</pre>
          </div>
        </div>
      </Modal>
    </div>
  );
}


