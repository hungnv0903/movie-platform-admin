import React, { useState, useEffect } from 'react';
import { getErrorMessage } from '@utils/error';
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Modal,
  Form,
  Select,
  Switch,
  Tag,
  Popconfirm,
  message,
  Tooltip,
} from 'antd';
import {
  UserOutlined,
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
  ExportOutlined,
} from '@ant-design/icons';
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from '@hooks/useUsers';
import { useDebounce } from '@hooks/useDebounce';
import { exportUsersToExcel } from '@utils/exportExcel';
import { apiClient } from '@services/apiClient';
import { User } from '@types';

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    setPage(1);
  }, [debouncedKeyword]);

  const { data, isLoading, refetch, isFetching } = useUsers(page, pageSize, debouncedKeyword);
  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();

  const users: User[] = data?.data || (data as { items?: User[] } | undefined)?.items || [];
  const total = data?.total || 0;

  const handleOpenAdd = () => {
    setEditingUser(null);
    form.resetFields();
    form.setFieldsValue({ role: 'user', is_active: true });
    setModalOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue({
      name: user.name || '',
      username: user.username,
      email: user.email,
      role: user.role || 'user',
      is_active: user.is_active !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      if (editingUser) {
        await updateMutation.mutateAsync({ id: editingUser._id, data: values });
        message.success('Cập nhật người dùng thành công!');
      } else {
        await createMutation.mutateAsync(values);
        message.success('Tạo người dùng mới thành công!');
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
      message.success('Đã xóa người dùng!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa'));
    }
  };

  const handleToggleActive = async (user: User, isActive: boolean) => {
    try {
      await updateMutation.mutateAsync({ id: user._id, data: { is_active: isActive } });
      message.success(isActive ? `Đã mở khóa tài khoản ${user.username}` : `Đã khóa tài khoản ${user.username}`);
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể cập nhật trạng thái tài khoản'));
    }
  };

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      message.loading({ content: 'Đang tải danh sách người dùng để xuất Excel...', key: 'export-users' });
      const res = await apiClient.get<unknown, { data?: User[]; items?: User[] }>('/users', {
        params: { page: 1, limit: 2000, search: debouncedKeyword || undefined },
      });
      const list: User[] = res?.data || res?.items || users;
      if (list.length === 0) {
        message.warning({ content: 'Không có dữ liệu người dùng để xuất!', key: 'export-users' });
        return;
      }
      exportUsersToExcel(list, `techfilm_nguoi_dung_${Date.now()}.xlsx`);
      message.success({ content: `Đã xuất ${list.length} người dùng ra file Excel!`, key: 'export-users' });
    } catch {
      if (users.length > 0) {
        exportUsersToExcel(users, `techfilm_nguoi_dung_${Date.now()}.xlsx`);
        message.success({ content: `Đã xuất ${users.length} người dùng ra file Excel!`, key: 'export-users' });
      } else {
        message.error({ content: 'Không thể xuất file Excel', key: 'export-users' });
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
            <span>Quản lý Người dùng</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">Tổng số {total} tài khoản hệ thống</p>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined spin={isFetching} />} onClick={() => refetch()}>
            Làm mới
          </Button>
          <Button
            icon={<ExportOutlined />}
            loading={isExporting}
            onClick={handleExportExcel}
            className="border-violet-500/30 text-slate-300 hover:text-white"
          >
            Xuất Excel
          </Button>
          <Button type="primary" icon={<PlusOutlined className="w-4 h-4" />} onClick={handleOpenAdd} className="bg-violet-600">
            Thêm người dùng
          </Button>
        </Space>
      </div>

      <Card className="glass-panel border-0 shadow-none">
        <Input
          placeholder="Tìm theo username, email, tên..."
          prefix={<SearchOutlined className="w-4 h-4 text-violet-400" />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          allowClear
          className="max-w-md"
        />
      </Card>

      <Card className="glass-panel border-0 shadow-none">
        <Table<User>
          rowKey="_id"
          dataSource={users}
          loading={isLoading}
          pagination={{
            current: page,
            pageSize,
            total,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
          columns={[
            {
              title: 'Tài khoản',
              key: 'user_info',
              render: (_: unknown, record: User) => (
                <div>
                  <span className="font-semibold text-white">{record.username}</span>
                  {record.name && <div className="text-xs text-slate-400">{record.name}</div>}
                </div>
              ),
            },
            {
              title: 'Email',
              dataIndex: 'email',
              key: 'email',
            },
            {
              title: 'Đăng nhập',
              key: 'auth_providers',
              render: (_: unknown, record: User) => {
                const providers = record.auth_providers || [];
                if (providers.length === 0) {
                  return <Tag>Local</Tag>;
                }
                const colorMap: Record<string, string> = {
                  google: 'volcano',
                  facebook: 'blue',
                  github: 'default',
                };
                return (
                  <Space size={[4, 4]} wrap>
                    {providers.map((p) => (
                      <Tag
                        key={`${p.provider}-${p.provider_id}`}
                        color={colorMap[p.provider] || 'purple'}
                        className="capitalize mr-0"
                      >
                        {p.provider}
                      </Tag>
                    ))}
                  </Space>
                );
              },
            },
            {
              title: 'Vai trò',
              dataIndex: 'role',
              key: 'role',
              render: (role: string) => (
                <Tag color={role === 'admin' ? 'purple' : 'blue'} className="font-semibold">
                  {role === 'admin' ? 'Quản trị viên' : 'Người dùng'}
                </Tag>
              ),
            },
            {
              title: 'Trạng thái',
              key: 'is_active',
              render: (_: unknown, record: User) => (
                <Switch
                  size="small"
                  checked={record.is_active !== false}
                  onChange={(checked) => handleToggleActive(record, checked)}
                  checkedChildren="Hoạt động"
                  unCheckedChildren="Khóa"
                />
              ),
            },
            {
              title: 'Ngày tạo',
              dataIndex: 'createdAt',
              key: 'createdAt',
              render: (val: string) => val ? new Date(val).toLocaleDateString('vi-VN') : '-',
            },
            {
              title: 'Thao tác',
              key: 'actions',
              width: 100,
              render: (_: unknown, record: User) => (
                <Space>
                  <Tooltip title="Chỉnh sửa">
                    <Button
                      type="primary"
                      size="small"
                      icon={<EditOutlined className="w-3.5 h-3.5" />}
                      onClick={() => handleOpenEdit(record)}
                      className="bg-violet-600"
                    />
                  </Tooltip>
                  <Popconfirm
                    title="Xóa người dùng này?"
                    onConfirm={() => handleDelete(record._id)}
                    okText="Xóa"
                    cancelText="Hủy"
                  >
                    <Button type="text" size="small" danger icon={<DeleteOutlined className="w-3.5 h-3.5" />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingUser ? `Sửa tài khoản: ${editingUser.username}` : 'Thêm tài khoản mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        width={450}
      >
        <Form form={form} layout="vertical" className="pt-2">
          <Form.Item name="username" label="Tên đăng nhập (Username)" rules={[{ required: true }]}>
            <Input placeholder="admin_super" disabled={!!editingUser} />
          </Form.Item>
          <Form.Item name="email" label="Địa chỉ Email" rules={[{ required: true, type: 'email' }]}>
            <Input placeholder="admin@domain.com" />
          </Form.Item>
          <Form.Item name="name" label="Họ và tên">
            <Input placeholder="Nguyễn Văn A" />
          </Form.Item>
          {!editingUser && (
            <Form.Item name="password" label="Mật khẩu khởi tạo" rules={[{ required: true }]}>
              <Input.Password placeholder="••••••••" />
            </Form.Item>
          )}
          <Form.Item name="role" label="Phân quyền (Role)" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'user', label: 'Người dùng thường (User)' },
                { value: 'admin', label: 'Quản trị viên (Admin)' },
              ]}
            />
          </Form.Item>
          <Form.Item name="is_active" valuePropName="checked" className="mb-0">
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Khóa tài khoản" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

