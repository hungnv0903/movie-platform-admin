import React, { useState, useMemo } from 'react';
import { Card, Table, Button, Space, Input, Modal, Form, Switch, Popconfirm, Select, Tag, message } from 'antd';
import { TagsOutlined, PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from '@hooks/useCategories';
import { useDebounce } from '@hooks/useDebounce';
import { Category } from '@types';
import { getErrorMessage } from '@utils/error';
import { slugify } from '@utils/slugify';

export default function CategoriesPage() {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'public' | 'hidden'>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const debouncedKeyword = useDebounce(keyword, 300);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form] = Form.useForm();

  const { data: categories = [], isLoading, refetch, isFetching } = useCategories({ is_public: 'all' });
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const hiddenCount = useMemo(
    () => categories.filter((c) => c.is_public === false).length,
    [categories]
  );

  const filteredCategories = useMemo(() => {
    const q = debouncedKeyword.toLowerCase().trim();
    return categories.filter((c: Category) => {
      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'hidden'
            ? c.is_public === false
            : c.is_public !== false;
      if (!matchesStatus) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q);
    });
  }, [categories, debouncedKeyword, statusFilter]);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    form.resetFields();
    form.setFieldsValue({ is_public: true });
    setModalOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat);
    form.setFieldsValue({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      is_public: cat.is_public !== false,
    });
    setModalOpen(true);
  };

  const handleTogglePublic = async (record: Category, checked: boolean) => {
    setTogglingId(record._id);
    try {
      await updateMutation.mutateAsync({ id: record._id, data: { is_public: checked } });
      message.success(
        checked
          ? `Đã bật hiển thị thể loại "${record.name}"`
          : `Đã ẩn thể loại "${record.name}" khỏi web phim`
      );
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể cập nhật trạng thái thể loại'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      if (editingCategory) {
        await updateMutation.mutateAsync({ id: editingCategory._id, data: values });
        message.success('Cập nhật thể loại thành công!');
      } else {
        await createMutation.mutateAsync(values);
        message.success('Tạo thể loại mới thành công!');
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
      message.success('Đã xóa thể loại!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <TagsOutlined className="text-violet-400" />
            <span>Quản lý Thể loại</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">
            Tổng số {categories.length} thể loại • Đang hiện: {categories.length - hiddenCount} • Đang ẩn: {hiddenCount}
          </p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined spin={isFetching} />} onClick={() => refetch()} className="border-violet-500/30 text-slate-300 hover:text-white">Làm mới</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAdd} className="bg-violet-600">Thêm thể loại</Button>
        </Space>
      </div>

      <Card className="glass-panel border-0 shadow-none">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            placeholder="Tìm tên hoặc slug thể loại..."
            prefix={<SearchOutlined className="text-violet-400" />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
            className="max-w-md"
          />
          <Select
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            className="w-40"
            options={[
              { value: 'all', label: 'Tất cả trạng thái' },
              { value: 'public', label: 'Đang hiện' },
              { value: 'hidden', label: 'Đang ẩn' },
            ]}
          />
        </div>
      </Card>

      <Card className="glass-panel border-0 shadow-none">
        <Table<Category>
          rowKey="_id"
          dataSource={filteredCategories}
          loading={isLoading}
          pagination={{ pageSize: 20 }}
          rowClassName={(record) => (record.is_public === false ? 'opacity-65' : '')}
          columns={[
            {
              title: 'Tên thể loại',
              dataIndex: 'name',
              key: 'name',
              render: (name: string, record: Category) => (
                <div>
                  <div className="font-semibold text-white flex items-center gap-2">
                    <span>{name}</span>
                    {record.is_public === false && (
                      <Tag color="red" className="m-0 text-[10px] leading-4 px-1.5 py-0">
                        Đang ẩn
                      </Tag>
                    )}
                  </div>
                  <div className="text-xs font-mono text-violet-400/80">{record.slug}</div>
                </div>
              ),
            },
            {
              title: 'Mô tả',
              dataIndex: 'description',
              key: 'description',
              render: (v: string) => <span className="text-xs text-slate-300 line-clamp-1">{v || '-'}</span>,
            },
            {
              title: 'Trạng thái',
              key: 'is_public',
              render: (_: unknown, record: Category) => (
                <Switch
                  size="small"
                  checked={record.is_public !== false}
                  loading={togglingId === record._id}
                  onChange={(c) => void handleTogglePublic(record, c)}
                  checkedChildren="Hiện"
                  unCheckedChildren="Ẩn"
                />
              ),
            },
            {
              title: 'Ngày cập nhật',
              dataIndex: 'updatedAt',
              key: 'updatedAt',
              render: (v: string) => (v ? new Date(v).toLocaleDateString('vi-VN') : '-'),
            },
            {
              title: 'Thao tác',
              key: 'actions',
              width: 100,
              render: (_: unknown, record: Category) => (
                <Space>
                  <Button type="primary" size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)} className="bg-violet-600" />
                  <Popconfirm title="Xóa thể loại này?" onConfirm={() => handleDelete(record._id)} okText="Xóa" cancelText="Hủy">
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingCategory ? `Sửa thể loại: ${editingCategory.name}` : 'Thêm thể loại mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        width={480}
      >
        <Form form={form} layout="vertical" className="pt-2">
          <Form.Item name="name" label="Tên thể loại" rules={[{ required: true, message: 'Nhập tên thể loại' }]}>
            <Input
              placeholder="Hành Động, Tình Cảm..."
              onBlur={() => {
                const name = form.getFieldValue('name');
                if (name && !form.getFieldValue('slug')) form.setFieldsValue({ slug: slugify(name) });
              }}
            />
          </Form.Item>
          <Form.Item name="slug" label="Slug tĩnh" rules={[{ required: true, message: 'Nhập slug' }]}>
            <Input placeholder="hanh-dong, tinh-cam..." />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} placeholder="Mô tả tóm tắt thể loại..." />
          </Form.Item>
          <Form.Item name="is_public" valuePropName="checked" className="mb-0">
            <Switch checkedChildren="Công khai" unCheckedChildren="Ẩn" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
