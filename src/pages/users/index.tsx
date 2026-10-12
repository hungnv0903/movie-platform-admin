import React, { useState, useEffect } from 'react';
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
} from '@ant-design/icons';
import { ShieldCheck } from 'lucide-react';
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from '@hooks/useUsers';
import { useDebounce } from '@hooks/useDebounce';
import { User } from '@types';

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    setPage(1);
  }, [debouncedKeyword]);

  const { data, isLoading, refetch, isFetching } = useUsers(page, pageSize, debouncedKeyword);
  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();

  const users = data?.data || (data as any)?.items || [];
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
    } catch (err: any) {
      message.error(err?.message || 'Có lỗi xảy ra!');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      message.success('Đã xóa người dùng!');
    } catch (err: any) {
      message.error(err?.message || 'Không thể xóa');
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
        <Space>
          <Button icon={<ReloadOutlined className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />} onClick={() => refetch()}>
            Làm mới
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
                  onChange={(checked) =>
                    updateMutation.mutate({ id: record._id, data: { is_active: checked } })
                  }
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

