import React, { useEffect, useState } from 'react';
import { getErrorMessage } from '@utils/error';
import {
  Drawer,
  Form,
  Input,
  Select,
  InputNumber,
  Switch,
  Button,
  Tabs,
  Tag,
  Space,
  message,
  Row,
  Col,
  Image,
} from 'antd';
import {
  SaveOutlined,
  CloseOutlined,
  EyeOutlined,
  PictureOutlined,
  WifiOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import { Movie, ServerEpisode } from '@types';
import {
  useCreateFilm,
  useUpdateFilm,
  useSyncFilmBackdrop,
  useCheckFilmStreams,
  MovieStreamCheckResponse,
} from '@hooks/useFilms';
import { useCategories } from '@hooks/useCategories';
import { useCountries } from '@hooks/useCountries';
import { slugify } from '@utils/slugify';
import EpisodeManager from './EpisodeManager';

interface MovieDrawerProps {
  open: boolean;
  movie?: Movie | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function MovieDrawer({
  open,
  movie,
  onClose,
  onSuccess,
}: MovieDrawerProps) {
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState('basic');
  const [episodes, setEpisodes] = useState<ServerEpisode[]>([]);
  const [thumbPreview, setThumbPreview] = useState<string>('');
  const [posterPreview, setPosterPreview] = useState<string>('');
  const [backdropPreview, setBackdropPreview] = useState<string>('');
  const [streamCheckResult, setStreamCheckResult] = useState<MovieStreamCheckResponse | null>(null);

  const { data: categories = [] } = useCategories();
  const { data: countries = [] } = useCountries();

  const createMutation = useCreateFilm();
  const updateMutation = useUpdateFilm();
  const syncBackdropMutation = useSyncFilmBackdrop();
  const checkStreamsMutation = useCheckFilmStreams();

  useEffect(() => {
    if (open) {
      if (movie) {
        form.setFieldsValue({
          name: movie.name,
          slug: movie.slug,
          origin_name: movie.origin_name || '',
          type: movie.type || 'phim-bo',
          status: movie.status || 'completed',
          category: movie.category?.map((c) => (typeof c === 'string' ? c : c._id)) || [],
          country: movie.country?.map((c) => (typeof c === 'string' ? c : c._id)) || [],
          year: movie.year || new Date().getFullYear(),
          time: movie.time || '',
          quality: movie.quality || 'HD',
          lang: movie.lang || 'Vietsub',
          episode_current: movie.episode_current || '',
          episode_total: movie.episode_total || '',
          thumb_url: movie.thumb_url || '',
          poster_url: movie.poster_url || '',
          backdrop_url: movie.backdrop_url || '',
          trailer_url: movie.trailer_url || '',
          content: movie.content || movie.description || '',
          actor: movie.actor || [],
          director: movie.director || [],
          is_public: movie.is_public !== undefined ? movie.is_public : true,
          chieurap: !!movie.chieurap,
          sub_docquyen: !!movie.sub_docquyen,
          is_copyright: !!movie.is_copyright,
        });
        setEpisodes(movie.episodes || []);
        setThumbPreview(movie.thumb_url || '');
        setPosterPreview(movie.poster_url || '');
        setBackdropPreview(movie.backdrop_url || '');
      } else {
        form.resetFields();
        form.setFieldsValue({
          type: 'phim-bo',
          status: 'completed',
          year: new Date().getFullYear(),
          quality: 'HD',
          lang: 'Vietsub',
          is_public: true,
          chieurap: false,
          sub_docquyen: false,
          is_copyright: false,
        });
        setEpisodes([{ server_name: 'Vietsub #1', server_data: [] }]);
        setThumbPreview('');
        setPosterPreview('');
        setBackdropPreview('');
      }
      setActiveTab('basic');
      setStreamCheckResult(null);
    }
  }, [open, movie, form]);

  const handleNameBlur = () => {
    const name = form.getFieldValue('name');
    const slug = form.getFieldValue('slug');
    if (name && !slug) {
      form.setFieldsValue({ slug: slugify(name) });
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const payload: Partial<Movie> = {
        ...values,
        episodes,
      };

      if (movie && movie._id) {
        await updateMutation.mutateAsync({ id: movie._id, data: payload });
        message.success('Cập nhật thông tin phim thành công!');
      } else {
        await createMutation.mutateAsync(payload);
        message.success('Tạo phim mới thành công!');
      }

      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi xảy ra khi lưu phim!'));
    }
  };

  const handleSyncBackdrop = async () => {
    if (!movie?._id) return;
    try {
      const res = await syncBackdropMutation.mutateAsync({ id: movie._id, force: true });
      if (res.backdrop_url) {
        form.setFieldsValue({ backdrop_url: res.backdrop_url });
        setBackdropPreview(res.backdrop_url);
      }
      if (res.status === 'updated') {
        message.success(res.message);
      } else {
        message.info(res.message);
      }
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể đồng bộ ảnh nền HD từ TMDB'));
    }
  };

  const handleCheckStreams = async () => {
    if (!movie?._id) return;
    try {
      const res = await checkStreamsMutation.mutateAsync({ id: movie._id, limit: 6 });
      setStreamCheckResult(res);
      if (res.checked === 0) {
        message.info('Phim chưa có link m3u8 để kiểm tra');
      } else if (res.broken === 0) {
        message.success(`Tất cả ${res.ok}/${res.checked} tập mẫu hoạt động tốt!`);
      } else {
        message.warning(`Phát hiện ${res.broken}/${res.checked} tập mẫu có vấn đề!`);
      }
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể kiểm tra link stream'));
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const basicInfoTab = (
    <div className="space-y-4 pt-2">
      <Row gutter={16}>
        <Col span={14}>
          <Form.Item
            name="name"
            label={<span className="text-xs font-semibold text-slate-200">Tên phim</span>}
            rules={[{ required: true, message: 'Vui lòng nhập tên phim!' }]}
          >
            <Input placeholder="Ví dụ: Đấu La Đại Lục" onBlur={handleNameBlur} />
          </Form.Item>
        </Col>
        <Col span={10}>
          <Form.Item
            name="origin_name"
            label={<span className="text-xs font-semibold text-slate-200">Tên gốc</span>}
          >
            <Input placeholder="Ví dụ: Soul Land" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="slug"
            label={<span className="text-xs font-semibold text-slate-200">Slug</span>}
            rules={[{ required: true, message: 'Vui lòng nhập slug phim!' }]}
          >
            <Input placeholder="dau-la-dai-luc" />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item
            name="type"
            label={<span className="text-xs font-semibold text-slate-200">Loại phim</span>}
          >
            <Select
              options={[
                { value: 'phim-bo', label: 'Phim bộ' },
                { value: 'phim-le', label: 'Phim lẻ' },
                { value: 'hoat-hinh', label: 'Hoạt hình' },
                { value: 'tv-shows', label: 'TV Shows' },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item
            name="status"
            label={<span className="text-xs font-semibold text-slate-200">Trạng thái</span>}
          >
            <Select
              options={[
                { value: 'completed', label: 'Hoàn thành' },
                { value: 'ongoing', label: 'Đang chiếu' },
                { value: 'trailer', label: 'Sắp chiếu' },
              ]}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="category"
            label={<span className="text-xs font-semibold text-slate-200">Thể loại</span>}
          >
            <Select
              mode="multiple"
              placeholder="Chọn thể loại..."
              options={categories.map((c) => ({
                value: c._id,
                label: c.is_public === false ? `${c.name} (Đang ẩn)` : c.name,
              }))}
            />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="country"
            label={<span className="text-xs font-semibold text-slate-200">Quốc gia</span>}
          >
            <Select
              mode="multiple"
              placeholder="Chọn quốc gia..."
              options={countries.map((c) => ({
                value: c._id,
                label: c.is_public === false ? `${c.name} (Đang ẩn)` : c.name,
              }))}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={6}>
          <Form.Item
            name="year"
            label={<span className="text-xs font-semibold text-slate-200">Năm</span>}
          >
            <InputNumber className="w-full" min={1900} max={2100} />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item
            name="time"
            label={<span className="text-xs font-semibold text-slate-200">Thời lượng</span>}
          >
            <Input placeholder="45 phút / tập" />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item
            name="episode_current"
            label={<span className="text-xs font-semibold text-slate-200">Tập hiện tại</span>}
          >
            <Input placeholder="Tập 12" />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item
            name="episode_total"
            label={<span className="text-xs font-semibold text-slate-200">Tổng số tập</span>}
          >
            <Input placeholder="24 Tập" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={6}>
          <Form.Item
            name="quality"
            label={<span className="text-xs font-semibold text-slate-200">Chất lượng</span>}
          >
            <Select
              options={[
                { value: 'FHD', label: 'Full HD' },
                { value: 'HD', label: 'HD' },
                { value: '4K', label: '4K' },
                { value: 'CAM', label: 'Bản CAM' },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={6}>
          <Form.Item
            name="lang"
            label={<span className="text-xs font-semibold text-slate-200">Ngôn ngữ</span>}
          >
            <Select
              options={[
                { value: 'Vietsub', label: 'Vietsub' },
                { value: 'Thuyết Minh', label: 'Thuyết Minh' },
                { value: 'Lồng Tiếng', label: 'Lồng Tiếng' },
              ]}
            />
          </Form.Item>
        </Col>
        <Col span={12}>
          <div className="pt-6 flex flex-wrap gap-3">
            <Form.Item name="is_public" valuePropName="checked" className="mb-0">
              <Switch checkedChildren="Công khai" unCheckedChildren="Ẩn" />
            </Form.Item>
            <Form.Item name="chieurap" valuePropName="checked" className="mb-0">
              <Switch checkedChildren="Chiếu rạp" unCheckedChildren="Thường" />
            </Form.Item>
            <Form.Item name="sub_docquyen" valuePropName="checked" className="mb-0">
              <Switch checkedChildren="Sub độc quyền" unCheckedChildren="Sub thường" />
            </Form.Item>
            <Form.Item name="is_copyright" valuePropName="checked" className="mb-0">
              <Switch checkedChildren="Bản quyền" unCheckedChildren="Chưa bản quyền" />
            </Form.Item>
          </div>
        </Col>
      </Row>
    </div>
  );

  const mediaTab = (
    <div className="space-y-4 pt-2">
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="thumb_url"
            label={<span className="text-xs font-semibold text-slate-200">Ảnh Thumbnail</span>}
          >
            <Input
              placeholder="https://.../thumb.jpg"
              onChange={(e) => setThumbPreview(e.target.value)}
            />
          </Form.Item>
          {thumbPreview && (
            <div className="mb-4 p-2 bg-violet-950/20 border border-violet-500/20 rounded-xl flex items-center justify-center">
              <Image
                src={thumbPreview}
                height={120}
                className="object-cover rounded-lg"
                fallback="https://placehold.co/300x180/1a102f/a855f7?text=No+Image"
              />
            </div>
          )}
        </Col>
        <Col span={12}>
          <Form.Item
            name="poster_url"
            label={<span className="text-xs font-semibold text-slate-200">Ảnh Poster</span>}
          >
            <Input
              placeholder="https://.../poster.jpg"
              onChange={(e) => setPosterPreview(e.target.value)}
            />
          </Form.Item>
          {posterPreview && (
            <div className="mb-4 p-2 bg-violet-950/20 border border-violet-500/20 rounded-xl flex items-center justify-center">
              <Image
                src={posterPreview}
                height={120}
                className="object-cover rounded-lg"
                fallback="https://placehold.co/200x300/1a102f/a855f7?text=No+Image"
              />
            </div>
          )}
        </Col>
      </Row>

      <div className="space-y-2">
        <div className="flex flex-wrap items-end gap-2">
          <Form.Item
            name="backdrop_url"
            label={<span className="text-xs font-semibold text-slate-200">Ảnh nền HD Backdrop (w1280)</span>}
            className="flex-1 mb-0 min-w-[240px]"
          >
            <Input
              placeholder="https://image.tmdb.org/t/p/w1280/..."
              onChange={(e) => setBackdropPreview(e.target.value)}
            />
          </Form.Item>
          {movie?._id && (
            <Button
              icon={<PictureOutlined />}
              loading={syncBackdropMutation.isPending}
              onClick={handleSyncBackdrop}
            >
              Đồng bộ TMDB HD
            </Button>
          )}
        </div>
        {backdropPreview && (
          <div className="p-2 bg-violet-950/20 border border-violet-500/20 rounded-xl flex items-center justify-center">
            <Image
              src={backdropPreview}
              height={140}
              className="object-cover rounded-lg"
              fallback="https://placehold.co/480x270/1a102f/a855f7?text=No+Backdrop"
            />
          </div>
        )}
      </div>

      <Form.Item
        name="trailer_url"
        label={<span className="text-xs font-semibold text-slate-200">Trailer URL</span>}
      >
        <Input placeholder="https://www.youtube.com/watch?v=..." />
      </Form.Item>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="actor"
            label={<span className="text-xs font-semibold text-slate-200">Diễn viên</span>}
          >
            <Select mode="tags" placeholder="Nhập tên diễn viên..." tokenSeparators={[',']} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="director"
            label={<span className="text-xs font-semibold text-slate-200">Đạo diễn</span>}
          >
            <Select mode="tags" placeholder="Nhập tên đạo diễn..." tokenSeparators={[',']} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="content"
        label={<span className="text-xs font-semibold text-slate-200">Nội dung tóm tắt</span>}
      >
        <Input.TextArea rows={6} placeholder="Nhập mô tả tóm tắt nội dung..." />
      </Form.Item>
    </div>
  );

  return (
    <Drawer
      title={
        <div className="flex items-center gap-2 text-white">
          <EyeOutlined className="text-violet-400" />
          <span>{movie ? `Chỉnh sửa phim: ${movie.name}` : 'Thêm phim mới'}</span>
        </div>
      }
      placement="right"
      width={900}
      open={open}
      onClose={onClose}
      destroyOnClose
      extra={
        <Space>
          <Button icon={<CloseOutlined />} onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={isSubmitting}
            onClick={handleSubmit}
            className="bg-violet-600 hover:bg-violet-500 shadow-glow-violet"
          >
            Lưu phim
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" className="pb-12">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'basic',
              label: 'Thông tin cơ bản',
              children: basicInfoTab,
            },
            {
              key: 'media',
              label: 'Hình ảnh & Nội dung',
              children: mediaTab,
            },
            {
              key: 'episodes',
              label: (
                <div className="flex items-center gap-1.5">
                  <span>Tập phim & Máy chủ</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-violet-600/30 text-violet-300">
                    {episodes.reduce((acc, s) => acc + (s.server_data?.length || 0), 0)}
                  </span>
                </div>
              ),
              children: (
                <div className="pt-2 space-y-4">
                  {movie?._id && (
                    <div className="rounded-xl bg-violet-950/30 border border-violet-500/20 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-300">
                          Kiểm tra nhanh tối đa 6 tập mẫu (<code>link_m3u8</code>) qua máy chủ
                        </div>
                        <Button
                          size="small"
                          icon={<WifiOutlined />}
                          loading={checkStreamsMutation.isPending}
                          onClick={handleCheckStreams}
                          className="border-cyan-500/40 text-cyan-200 hover:text-white"
                        >
                          Kiểm tra link m3u8
                        </Button>
                      </div>
                      {streamCheckResult && (
                        <div className="space-y-2 pt-2 border-t border-violet-500/15">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <Tag color="success" className="m-0">
                              OK: {streamCheckResult.ok}
                            </Tag>
                            <Tag color={streamCheckResult.broken > 0 ? 'error' : 'default'} className="m-0">
                              Lỗi: {streamCheckResult.broken}
                            </Tag>
                            <span className="text-slate-400">
                              (Đã kiểm tra {streamCheckResult.checked}/{streamCheckResult.totalEpisodes} tập)
                            </span>
                          </div>
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {streamCheckResult.items.map((item, idx) => (
                              <div
                                key={`${item.serverName}-${item.episodeSlug}-${idx}`}
                                className="flex items-center justify-between gap-2 text-xs bg-black/20 rounded-lg px-2.5 py-1.5"
                              >
                                <span className="truncate text-slate-200">
                                  <strong>{item.episodeName}</strong>{' '}
                                  <span className="text-slate-400">({item.serverName})</span>
                                </span>
                                <span className="shrink-0 flex items-center gap-2">
                                  <span className="text-[11px] text-slate-400 font-mono">
                                    {item.latencyMs}ms
                                  </span>
                                  {item.ok ? (
                                    <Tag icon={<CheckCircleOutlined />} color="success" className="m-0 text-[10px]">
                                      {item.status ?? 'OK'}
                                    </Tag>
                                  ) : (
                                    <Tag icon={<CloseCircleOutlined />} color="error" className="m-0 text-[10px]">
                                      {item.error || `HTTP ${item.status ?? '?'}`}
                                    </Tag>
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <EpisodeManager value={episodes} onChange={setEpisodes} />
                </div>
              ),
            },
          ]}
        />
      </Form>
    </Drawer>
  );
}

