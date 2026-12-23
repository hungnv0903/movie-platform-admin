import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Space, Input, DatePicker, Modal, Form, Switch, Image, Popconfirm, message, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { UserOutlined, PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, ExportOutlined, CloudSyncOutlined } from '@ant-design/icons';
import { useActors, useCreateActor, useUpdateActor, useDeleteActor, useSyncActorAvatars, useSyncSingleActorAvatar } from '@hooks/useActors';
import { useDebounce } from '@hooks/useDebounce';
import { Actor, PaginatedResponse } from '@types';
import { getErrorMessage } from '@utils/error';
import { slugify } from '@utils/slugify';
import { exportActorsToExcel } from '@utils/exportExcel';
import { apiClient } from '@services/apiClient';

export default function ActorsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingActor, setEditingActor] = useState<Actor | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [syncingActorId, setSyncingActorId] = useState<string | null>(null);
  const [form] = Form.useForm();

  // Reset page to 1 when debounced search keyword changes
  useEffect(() => {
    setPage(1);
  }, [debouncedKeyword]);

  const { data, isLoading, refetch, isFetching } = useActors(page, pageSize, undefined, debouncedKeyword);
  const createMutation = useCreateActor();
  const updateMutation = useUpdateActor();
  const deleteMutation = useDeleteActor();
  const syncAvatarsMutation = useSyncActorAvatars();
  const syncSingleMutation = useSyncSingleActorAvatar();

  const actors = data?.items || [];
  const total = data?.total || 0;

  const handleSyncAvatars = async () => {
    try {
      message.loading({ content: 'Đang cào ảnh đại diện từ TMDB (batch 50)...', key: 'syncing-avatars' });
      const res = await syncAvatarsMutation.mutateAsync({ limit: 50, force: false }) as { updated?: number; totalChecked?: number } | undefined;
      if ((res?.updated ?? 0) > 0) {
        message.success({
          content: `Đã cào và cập nhật thành công ${res?.updated ?? 0}/${res?.totalChecked ?? 0} ảnh đại diện từ TMDB!`,
          key: 'syncing-avatars',
        });
      } else {
        message.info({
          content: `Đã quét ${res?.totalChecked || 0} diễn viên (đã đủ ảnh hoặc chưa tìm thấy trên TMDB).`,
          key: 'syncing-avatars',
        });
      }
      refetch();
    } catch (err: unknown) {
      message.error({
        content: getErrorMessage(err, 'Có lỗi xảy ra khi cào ảnh TMDB'),
        key: 'syncing-avatars',
      });
    }
  };

  const handleSyncSingle = async (actor: Actor) => {
    try {
      setSyncingActorId(actor._id);
      message.loading({ content: `Đang tìm ảnh cho "${actor.name}" trên TMDB...`, key: `sync-${actor._id}` });
      const res = await syncSingleMutation.mutateAsync(actor._id) as { success?: boolean; message?: string } | undefined;
      if (res?.success) {
        message.success({
          content: res?.message || `Đã cập nhật ảnh TMDB cho "${actor.name}"!`,
          key: `sync-${actor._id}`,
        });
      } else {
        message.warning({
          content: res?.message || `Không tìm thấy ảnh hoặc thông tin của "${actor.name}" trên TMDB.`,
          key: `sync-${actor._id}`,
        });
      }
      refetch();
    } catch (err: unknown) {
      message.error({
        content: getErrorMessage(err, 'Lỗi khi đồng bộ ảnh TMDB'),
        key: `sync-${actor._id}`,
      });
    } finally {
      setSyncingActorId(null);
    }
  };

  const handleOpenAdd = () => {
    setEditingActor(null);
    form.resetFields();
    form.setFieldsValue({ is_public: true });
    setAvatarPreview('');
    setModalOpen(true);
  };

  const handleOpenEdit = (actor: Actor) => {
    setEditingActor(actor);
    form.setFieldsValue({
      name: actor.name,
      slug: actor.slug || slugify(actor.name),
      avatar: actor.avatar || '',
      birth_date: actor.birth_date ? dayjs(String(actor.birth_date).slice(0, 10)) : null,
      nationality: actor.nationality || '',
      bio: actor.bio || '',
      is_public: actor.is_public !== false,
    });
    setAvatarPreview(actor.avatar || '');
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const rawValues = await form.validateFields();
      const values = {
        ...rawValues,
        birth_date: rawValues.birth_date
          ? dayjs.isDayjs(rawValues.birth_date)
            ? rawValues.birth_date.format('YYYY-MM-DD')
            : String(rawValues.birth_date)
          : undefined,
      };
      if (editingActor) {
        await updateMutation.mutateAsync({ id: editingActor._id, data: values });
        message.success('Cập nhật diễn viên thành công!');
      } else {
        await createMutation.mutateAsync(values);
        message.success('Tạo diễn viên mới thành công!');
      }
      setModalOpen(false);
      refetch();
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi xảy ra!'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      message.success('Đã xóa diễn viên!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa'));
    }
  };

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      message.loading({ content: 'Đang tải dữ liệu xuất Excel...', key: 'exporting' });
      const res = await apiClient.get<unknown, PaginatedResponse<Actor>>('/actors', {
        params: { page: 1, limit: 5000, keyword: keyword || undefined },
      });
      const exportList = res?.items || actors;
      if (exportList.length === 0) {
        message.warning({ content: 'Không có dữ liệu diễn viên để xuất!', key: 'exporting' });
        return;
      }
      exportActorsToExcel(exportList, `buphim_danh_sach_dien_vien_${Date.now()}.xlsx`);
      message.success({ content: `Đã xuất ${exportList.length} diễn viên ra file Excel!`, key: 'exporting' });
    } catch {
      if (actors.length > 0) {
        exportActorsToExcel(actors);
        message.success({ content: `Đã xuất ${actors.length} diễn viên ra file Excel!`, key: 'exporting' });
      } else {
        message.error({ content: 'Không thể xuất file Excel', key: 'exporting' });
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <UserOutlined className="text-violet-400" />
            <span>Quản lý Diễn viên</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">Tổng số {total.toLocaleString()} diễn viên trên toàn hệ thống</p>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined spin={isFetching} />} onClick={() => refetch()} className="border-violet-500/30 text-slate-300 hover:text-white">Làm mới</Button>
          <Button
            icon={<CloudSyncOutlined className="text-amber-400" />}
            loading={syncAvatarsMutation.isPending}
            onClick={handleSyncAvatars}
            className="border-amber-500/40 text-amber-300 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20"
          >
            Cào ảnh TMDB (50)
          </Button>
          <Button icon={<ExportOutlined />} loading={isExporting} onClick={handleExportExcel} className="border-violet-500/30 text-slate-300 hover:text-white">Xuất Excel</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAdd} className="bg-violet-600 hover:bg-violet-500">Thêm diễn viên</Button>
        </Space>
      </div>

      <Card className="glass-panel border-0 shadow-none">
        <Input
          placeholder="Tìm tên diễn viên, slug hoặc quốc tịch..."
          prefix={<SearchOutlined className="text-violet-400" />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          allowClear
          className="max-w-md"
        />
      </Card>

      <Card className="glass-panel border-0 shadow-none">
        <Table<Actor>
          rowKey="_id"
          dataSource={actors}
          loading={isLoading}
          tableLayout="fixed"
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (tot) => `Tổng số: ${tot.toLocaleString()} diễn viên`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          columns={[
            {
              title: 'Diễn viên',
              key: 'info',
              width: 250,
              render: (_, r) => (
                <div className="flex items-center gap-3 min-w-0">
                  <Image
                    src={r.avatar}
                    width={44}
                    height={44}
                    className="rounded-full object-cover shrink-0 border border-violet-500/30"
                    fallback="https://placehold.co/88x88/1a102f/a855f7?text=Actor"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-white text-sm truncate" title={r.name}>{r.name}</div>
                    <div className="text-xs font-mono text-violet-400/80 truncate mt-0.5" title={r.slug}>{r.slug}</div>
                  </div>
                </div>
              ),
            },
            {
              title: 'Quốc tịch',
              dataIndex: 'nationality',
              key: 'nationality',
              width: 140,
              render: (v) => (
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-violet-950/60 text-violet-300 border border-violet-500/20">
                  {v || 'Chưa rõ'}
                </span>
              ),
            },
            {
              title: 'Tiểu sử',
              dataIndex: 'bio',
              key: 'bio',
              render: (v) => (
                <span className="text-xs text-slate-300 line-clamp-2" title={v || ''}>
                  {v || 'Chưa có thông tin tiểu sử'}
                </span>
              ),
            },
            {
              title: 'Trạng thái',
              key: 'is_public',
              width: 120,
              render: (_, r) => (
                <Switch
                  size="small"
                  checked={r.is_public !== false}
                  onChange={(c) => updateMutation.mutate({ id: r._id, data: { is_public: c } })}
                  checkedChildren="Hiện"
                  unCheckedChildren="Ẩn"
                />
              ),
            },
            {
              title: 'Thao tác',
              key: 'act',
              width: 125,
              align: 'center',
              render: (_, r) => (
                <Space size="small">
                  <Tooltip title="Cào lại ảnh & thông tin từ TMDB">
                    <Button
                      type="text"
                      size="small"
                      icon={<CloudSyncOutlined className="text-amber-400" />}
                      loading={syncingActorId === r._id}
                      onClick={() => handleSyncSingle(r)}
                    />
                  </Tooltip>
                  <Button type="primary" size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(r)} className="bg-violet-600 hover:bg-violet-500" />
                  <Popconfirm title="Xóa diễn viên này?" onConfirm={() => handleDelete(r._id)} okButtonProps={{ danger: true }}>
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingActor ? `Sửa: ${editingActor.name}` : 'Thêm diễn viên mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        width={500}
      >
        <Form form={form} layout="vertical" className="pt-2">
          <Form.Item name="name" label="Tên diễn viên" rules={[{ required: true }]}>
            <Input placeholder="Tên nghệ sĩ..." onBlur={() => {
              const name = form.getFieldValue('name');
              if (name && !form.getFieldValue('slug')) form.setFieldsValue({ slug: slugify(name) });
            }} />
          </Form.Item>
          <Form.Item name="slug" label="Slug tĩnh" rules={[{ required: true }]}>
            <Input placeholder="slug-ten" />
          </Form.Item>
          <Form.Item name="avatar" label="Ảnh đại diện (URL)">
            <Input placeholder="https://.../avatar.jpg" onChange={(e) => setAvatarPreview(e.target.value)} />
          </Form.Item>
          {avatarPreview && (
            <div className="mb-3 flex justify-center">
              <Image src={avatarPreview} height={70} className="rounded-full object-cover" />
            </div>
          )}
          <Form.Item name="birth_date" label="Ngày sinh (tùy chọn)">
            <DatePicker
              format="DD/MM/YYYY"
              placeholder="Chọn ngày sinh"
              className="w-full"
              disabledDate={(current) => current && current.isAfter(dayjs(), 'day')}
            />
          </Form.Item>
          <Form.Item name="nationality" label="Quốc tịch">
            <Input placeholder="Việt Nam, Hàn Quốc, Mỹ..." />
          </Form.Item>
          <Form.Item name="bio" label="Tiểu sử">
            <Input.TextArea rows={3} placeholder="Tóm tắt tiểu sử..." />
          </Form.Item>
          <Form.Item name="is_public" valuePropName="checked" className="mb-0">
            <Switch checkedChildren="Công khai" unCheckedChildren="Ẩn" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
