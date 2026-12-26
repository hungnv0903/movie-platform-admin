import React, { useState, useMemo } from 'react';
import { Card, Table, Button, Space, Input, Modal, Form, Switch, Popconfirm, Select, Tag, message } from 'antd';
import { GlobalOutlined, PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useCountries, useCreateCountry, useUpdateCountry, useDeleteCountry } from '@hooks/useCountries';
import { useDebounce } from '@hooks/useDebounce';
import { Country } from '@types';
import { getErrorMessage } from '@utils/error';
import { slugify } from '@utils/slugify';

export default function CountriesPage() {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'public' | 'hidden'>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const debouncedKeyword = useDebounce(keyword, 300);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCountry, setEditingCountry] = useState<Country | null>(null);
  const [form] = Form.useForm();

  const { data: countries = [], isLoading, refetch, isFetching } = useCountries({ is_public: 'all' });
  const createMutation = useCreateCountry();
  const updateMutation = useUpdateCountry();
  const deleteMutation = useDeleteCountry();

  const hiddenCount = useMemo(
    () => countries.filter((c) => c.is_public === false).length,
    [countries]
  );

  const filteredCountries = useMemo(() => {
    const q = debouncedKeyword.toLowerCase().trim();
    return countries.filter((c: Country) => {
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
  }, [countries, debouncedKeyword, statusFilter]);

  const handleOpenAdd = () => {
    setEditingCountry(null);
    form.resetFields();
    form.setFieldsValue({ is_public: true });
    setModalOpen(true);
  };

  const handleOpenEdit = (country: Country) => {
    setEditingCountry(country);
    form.setFieldsValue({
      name: country.name,
      slug: country.slug,
      description: country.description || '',
      is_public: country.is_public !== false,
    });
    setModalOpen(true);
  };

  const handleTogglePublic = async (record: Country, checked: boolean) => {
    setTogglingId(record._id);
    try {
      await updateMutation.mutateAsync({ id: record._id, data: { is_public: checked } });
      message.success(
        checked
          ? `Đã bật hiển thị quốc gia "${record.name}"`
          : `Đã ẩn quốc gia "${record.name}" khỏi web phim`
      );
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể cập nhật trạng thái quốc gia'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      if (editingCountry) {
        await updateMutation.mutateAsync({ id: editingCountry._id, data: values });
        message.success('Cập nhật quốc gia thành công!');
      } else {
        await createMutation.mutateAsync(values);
        message.success('Tạo quốc gia mới thành công!');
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
      message.success('Đã xóa quốc gia!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <GlobalOutlined className="text-violet-400" />
            <span>Quản lý Quốc gia</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">
            Tổng số {countries.length} quốc gia • Đang hiện: {countries.length - hiddenCount} • Đang ẩn: {hiddenCount}
          </p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined spin={isFetching} />} onClick={() => refetch()} className="border-violet-500/30 text-slate-300 hover:text-white">Làm mới</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAdd} className="bg-violet-600">Thêm quốc gia</Button>
        </Space>
      </div>

      <Card className="glass-panel border-0 shadow-none">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            placeholder="Tìm tên hoặc slug quốc gia..."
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
        <Table<Country>
          rowKey="_id"
          dataSource={filteredCountries}
          loading={isLoading}
          pagination={{ pageSize: 20 }}
          rowClassName={(record) => (record.is_public === false ? 'opacity-65' : '')}
          columns={[
            {
              title: 'Tên quốc gia',
              dataIndex: 'name',
              key: 'name',
              render: (name: string, record: Country) => (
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
              render: (_: unknown, record: Country) => (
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
              render: (_: unknown, record: Country) => (
                <Space>
                  <Button type="primary" size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)} className="bg-violet-600" />
                  <Popconfirm title="Xóa quốc gia này?" onConfirm={() => handleDelete(record._id)} okText="Xóa" cancelText="Hủy">
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingCountry ? `Sửa quốc gia: ${editingCountry.name}` : 'Thêm quốc gia mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        width={480}
      >
        <Form form={form} layout="vertical" className="pt-2">
          <Form.Item name="name" label="Tên quốc gia" rules={[{ required: true, message: 'Nhập tên quốc gia' }]}>
            <Input
              placeholder="Việt Nam, Hàn Quốc, Mỹ..."
              onBlur={() => {
                const name = form.getFieldValue('name');
                if (name && !form.getFieldValue('slug')) form.setFieldsValue({ slug: slugify(name) });
              }}
            />
          </Form.Item>
          <Form.Item name="slug" label="Slug tĩnh" rules={[{ required: true, message: 'Nhập slug' }]}>
            <Input placeholder="viet-nam, han-quoc..." />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} placeholder="Mô tả tóm tắt quốc gia..." />
          </Form.Item>
          <Form.Item name="is_public" valuePropName="checked" className="mb-0">
            <Switch checkedChildren="Công khai" unCheckedChildren="Ẩn" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
