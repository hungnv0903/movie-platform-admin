import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from '@hooks/useDebounce';
import {
  Button,
  Card,
  Table,
  Space,
  Input,
  Select,
  Tag,
  Switch,
  Popconfirm,
  message,
  Tooltip,
  Image,
  Dropdown,
} from 'antd';
import {
  PlusOutlined,
  ExportOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
  ReloadOutlined,
  VideoCameraOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useFilms, useDeleteFilm, useUpdateFilm } from '@hooks/useFilms';
import { useCategories } from '@hooks/useCategories';
import { useCountries } from '@hooks/useCountries';
import { Movie, PaginatedResponse } from '@types';
import { exportMoviesToExcel } from '@utils/exportExcel';
import { apiClient } from '@services/apiClient';
import { getErrorMessage } from '@utils/error';
import type { ColumnsType } from 'antd/es/table';
import MovieDrawer from './MovieDrawer';

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  'phim-bo': { label: 'Phim bộ', color: 'blue' },
  'phim-le': { label: 'Phim lẻ', color: 'purple' },
  'hoat-hinh': { label: 'Hoạt hình', color: 'magenta' },
  'tv-shows': { label: 'TV Shows', color: 'gold' },
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  completed: { label: 'Hoàn thành', color: 'green' },
  ongoing: { label: 'Đang chiếu', color: 'cyan' },
  trailer: { label: 'Sắp chiếu', color: 'orange' },
};

export default function FilmsPage() {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchKeyword, setSearchKeyword] = useState(() => searchParams.get('keyword') || '');
  const [actorKeyword, setActorKeyword] = useState('');
  const debouncedSearchKeyword = useDebounce(searchKeyword, 400);
  const debouncedActorKeyword = useDebounce(actorKeyword, 400);

  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
  const [selectedCountry, setSelectedCountry] = useState<string | undefined>();
  const [selectedType, setSelectedType] = useState<string | undefined>();
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>();
  const [selectedPublic, setSelectedPublic] = useState<'all' | 'true' | 'false'>('all');
  const [isExportingAll, setIsExportingAll] = useState(false);

  // Sync keyword if navigated with ?keyword=...
  useEffect(() => {
    const kw = searchParams.get('keyword');
    if (kw !== null) {
      setSearchKeyword((prev) => (prev === kw ? prev : kw));
      setPage(1);
    }
  }, [searchParams]);

  // Reset to page 1 whenever debounced search filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearchKeyword, debouncedActorKeyword]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  const { data: categories = [] } = useCategories();
  const { data: countries = [] } = useCountries();

  const queryParams = useMemo(
    () => ({
      page,
      limit: pageSize,
      keyword: debouncedSearchKeyword || undefined,
      actor: debouncedActorKeyword || undefined,
      category: selectedCategory || undefined,
      country: selectedCountry || undefined,
      type: selectedType || undefined,
      status: selectedStatus || undefined,
      is_public: selectedPublic,
    }),
    [page, pageSize, debouncedSearchKeyword, debouncedActorKeyword, selectedCategory, selectedCountry, selectedType, selectedStatus, selectedPublic]
  );

  const { data, isLoading, refetch, isFetching } = useFilms(queryParams);
  const deleteMutation = useDeleteFilm();
  const updateMutation = useUpdateFilm();

  const movies = data?.items || [];
  const total = data?.total || 0;

  const handleCopySlug = (slug: string) => {
    navigator.clipboard.writeText(slug);
    message.success(`Đã sao chép: ${slug}`);
  };

  const handleEdit = (movie: Movie) => {
    setSelectedMovie(movie);
    setDrawerOpen(true);
  };

  const handleAddNew = () => {
    setSelectedMovie(null);
    setDrawerOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      message.success('Đã xóa phim thành công!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa phim'));
    }
  };

  const handleTogglePublic = async (movie: Movie, isPublic: boolean) => {
    try {
      await updateMutation.mutateAsync({
        id: movie._id,
        data: { is_public: isPublic },
      });
      message.success(`Đã cập nhật: ${isPublic ? 'Công khai' : 'Ẩn'}`);
    } catch (_err: unknown) {
      message.error('Không thể cập nhật trạng thái');
    }
  };

  const handleExportExcel = () => {
    if (movies.length === 0) {
      message.warning('Không có dữ liệu phim để xuất!');
      return;
    }
    exportMoviesToExcel(movies, `buphim_movies_page_${page}.xlsx`);
    message.success('Đã xuất file Excel!');
  };

  const handleExportAllExcel = async () => {
    try {
      setIsExportingAll(true);
      message.loading({ content: 'Đang tải tối đa 500 phim để xuất Excel...', key: 'export-films-all' });
      const res = await apiClient.get<unknown, PaginatedResponse<Movie>>('/movies', {
        params: {
          page: 1,
          limit: 500,
          keyword: debouncedSearchKeyword || undefined,
          actor: debouncedActorKeyword || undefined,
          category: selectedCategory || undefined,
          country: selectedCountry || undefined,
          type: selectedType || undefined,
          status: selectedStatus || undefined,
          is_public: selectedPublic,
        },
      });
      const list = res?.items || movies;
      if (list.length === 0) {
        message.warning({ content: 'Không có dữ liệu phim để xuất!', key: 'export-films-all' });
        return;
      }
      exportMoviesToExcel(list, `buphim_movies_all_${Date.now()}.xlsx`);
      message.success({ content: `Đã xuất ${list.length} phim ra file Excel!`, key: 'export-films-all' });
    } catch (err: unknown) {
      message.error({ content: getErrorMessage(err, 'Không thể xuất file Excel'), key: 'export-films-all' });
    } finally {
      setIsExportingAll(false);
    }
  };

  const handleResetFilters = () => {
    setSearchKeyword('');
    setActorKeyword('');
    setSelectedCategory(undefined);
    setSelectedCountry(undefined);
    setSelectedType(undefined);
    setSelectedStatus(undefined);
    setSelectedPublic('all');
    setPage(1);
  };

  const columns: ColumnsType<Movie> = [
    {
      title: 'Phim',
      key: 'movie_info',
      width: 320,
      render: (_: unknown, record: Movie) => (
        <div className="flex items-center gap-3 min-w-0">
          <Image
            src={record.thumb_url || record.poster_url}
            width={48}
            height={68}
            className="object-cover rounded-lg shrink-0 border border-violet-500/20"
            fallback="https://placehold.co/100x140/1a102f/a855f7?text=No+Thumb"
          />
          <div className="min-w-0 flex-1 overflow-hidden">
            <h4 className="font-semibold text-white text-sm truncate leading-tight" title={record.name}>
              {record.name}
            </h4>
            {record.origin_name && (
              <p className="text-xs text-violet-300/70 truncate mt-0.5 font-medium" title={record.origin_name}>
                {record.origin_name}
              </p>
            )}
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[11px] font-mono text-violet-400/80 bg-violet-950/40 px-1.5 py-0.5 rounded border border-violet-500/20 truncate max-w-[130px]">
                {record.slug}
              </span>
              <Tooltip title="Sao chép slug">
                <Button
                  type="text"
                  size="small"
                  icon={<CopyOutlined className="text-xs text-violet-400 hover:text-white" />}
                  onClick={() => handleCopySlug(record.slug)}
                  className="h-5 w-5 p-0"
                />
              </Tooltip>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Phân loại',
      key: 'taxonomy',
      width: 170,
      render: (_: unknown, record: Movie) => {
        const typeInfo = TYPE_LABELS[record.type || ''] || {
          label: record.type || 'N/A',
          color: 'default',
        };
        return (
          <div className="space-y-1">
            <div className="flex flex-wrap gap-1">
              <Tag color={typeInfo.color} className="font-semibold text-xs">
                {typeInfo.label}
              </Tag>
              {record.chieurap && <Tag color="red" className="text-xs">Chiếu rạp</Tag>}
            </div>
            <div className="flex flex-wrap gap-1">
              {record.category?.slice(0, 2).map((c) => {
                const key = typeof c === 'string' ? c : c._id;
                const label = typeof c === 'string' ? c : c.name;
                return (
                  <Tag key={key} className="text-[10px] bg-violet-950/50 border-violet-500/20 text-violet-300 mr-0">
                    {label}
                  </Tag>
                );
              })}
              {(record.category?.length || 0) > 2 && (
                <Tag className="text-[10px] text-slate-400 mr-0">
                  +{record.category!.length - 2}
                </Tag>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Tập & Năm',
      key: 'episodes_info',
      width: 150,
      render: (_: unknown, record: Movie) => (
        <div className="space-y-1 text-xs">
          <div className="text-slate-200 font-medium truncate">
            {record.episode_current || 'Tập ?'} / {record.episode_total || '?'}
          </div>
          <div className="flex flex-wrap items-center gap-1 text-violet-400">
            <span>{record.year || 'N/A'}</span>
            <span>•</span>
            <Tag color="purple" className="text-[10px] px-1 py-0 mr-0">
              {record.quality || 'HD'}
            </Tag>
            <Tag color="geekblue" className="text-[10px] px-1 py-0 mr-0">
              {record.lang || 'Vietsub'}
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 130,
      render: (_: unknown, record: Movie) => {
        const statusInfo = STATUS_LABELS[record.status || ''] || {
          label: record.status || 'Chưa rõ',
          color: 'default',
        };
        return (
          <div className="space-y-1.5">
            <div>
              <Tag color={statusInfo.color}>{statusInfo.label}</Tag>
            </div>
            <div>
              <Switch
                size="small"
                checked={record.is_public !== false}
                onChange={(checked) => handleTogglePublic(record, checked)}
                checkedChildren="Hiện"
                unCheckedChildren="Ẩn"
              />
            </div>
          </div>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 90,
      align: 'center',
      fixed: 'right',
      render: (_: unknown, record: Movie) => (
        <Space size="small">
          <Tooltip title="Chỉnh sửa chi tiết & tập phim">
            <Button
              type="primary"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              className="bg-violet-600 hover:bg-violet-500"
            />
          </Tooltip>
          <Popconfirm
            title="Xóa phim này?"
            description="Dữ liệu phim và toàn bộ tập phim sẽ bị xóa."
            onConfirm={() => handleDelete(record._id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];
  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
            <VideoCameraOutlined className="text-violet-400" />
            <span>Quản lý danh sách phim</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">
            Quản trị {total.toLocaleString()} bộ phim trên toàn hệ thống
          </p>
        </div>
        <Space wrap>
          <Button
            icon={<ReloadOutlined spin={isFetching} />}
            onClick={() => refetch()}
            className="border-violet-500/30 text-slate-300 hover:text-white"
          >
            Làm mới
          </Button>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'page',
                  label: `Xuất trang hiện tại (${movies.length} phim)`,
                  onClick: handleExportExcel,
                },
                {
                  key: 'all',
                  label: 'Xuất tất cả (tối đa 500 phim)',
                  onClick: handleExportAllExcel,
                },
              ],
            }}
          >
            <Button
              icon={<ExportOutlined />}
              loading={isExportingAll}
              className="border-violet-500/30 text-slate-300 hover:text-white"
            >
              Xuất Excel
            </Button>
          </Dropdown>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAddNew}
            className="bg-violet-600 hover:bg-violet-500 shadow-glow-violet font-semibold"
          >
            Thêm phim mới
          </Button>
        </Space>
      </div>

      {/* Filter Bar */}
      <Card className="glass-panel border-0 shadow-none">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          <Input
            placeholder="Tìm theo tên / slug..."
            prefix={<SearchOutlined className="text-violet-400" />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            allowClear
          />

          <Input
            placeholder="Diễn viên..."
            prefix={<UserOutlined className="text-violet-400" />}
            value={actorKeyword}
            onChange={(e) => setActorKeyword(e.target.value)}
            allowClear
          />

          <Select
            placeholder="Loại phim"
            allowClear
            value={selectedType}
            onChange={(v) => {
              setSelectedType(v);
              setPage(1);
            }}
            options={[
              { value: 'phim-bo', label: 'Phim bộ' },
              { value: 'phim-le', label: 'Phim lẻ' },
              { value: 'hoat-hinh', label: 'Hoạt hình' },
              { value: 'tv-shows', label: 'TV Shows' },
            ]}
          />

          <Select
            placeholder="Thể loại"
            allowClear
            value={selectedCategory}
            onChange={(v) => {
              setSelectedCategory(v);
              setPage(1);
            }}
            options={categories.map((c) => ({
              value: c._id,
              label: c.is_public === false ? `${c.name} (Đang ẩn)` : c.name,
            }))}
            showSearch
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
          />

          <Select
            placeholder="Quốc gia"
            allowClear
            value={selectedCountry}
            onChange={(v) => {
              setSelectedCountry(v);
              setPage(1);
            }}
            options={countries.map((c) => ({
              value: c._id,
              label: c.is_public === false ? `${c.name} (Đang ẩn)` : c.name,
            }))}
            showSearch
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
          />

          <Select
            placeholder="Trạng thái"
            allowClear
            value={selectedStatus}
            onChange={(v) => {
              setSelectedStatus(v);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'Tất cả trạng thái' },
              { value: 'completed', label: 'Hoàn thành' },
              { value: 'ongoing', label: 'Đang chiếu' },
              { value: 'trailer', label: 'Sắp chiếu' },
            ]}
          />

          <Select
            placeholder="Hiển thị"
            value={selectedPublic}
            onChange={(v) => {
              setSelectedPublic(v);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'Tất cả hiển thị' },
              { value: 'true', label: 'Công khai' },
              { value: 'false', label: 'Ẩn' },
            ]}
          />

          <Button onClick={handleResetFilters} type="dashed">
            Đặt lại bộ lọc
          </Button>
        </div>
      </Card>

      {/* Table */}
      <Card className="glass-panel border-0 shadow-none">
        <Table<Movie>
          rowKey="_id"
          dataSource={movies}
          columns={columns}
          loading={isLoading}
          tableLayout="fixed"
          scroll={{ x: 860 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (tot) => `Tổng số: ${tot} phim`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
        />
      </Card>

      {/* Drawer */}
      <MovieDrawer
        open={drawerOpen}
        movie={selectedMovie}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedMovie(null);
        }}
        onSuccess={() => refetch()}
      />
    </div>
  );
}


