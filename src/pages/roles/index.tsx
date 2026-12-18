import React, { useMemo, useState } from 'react';
import { getErrorMessage } from '@utils/error';
import {
  Card,
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Checkbox,
  Tag,
  Popconfirm,
  message,
  Tooltip,
  Divider,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
  SafetyOutlined,
} from '@ant-design/icons';
import { Shield } from 'lucide-react';
import {
  useRoles,
  useAvailablePermissions,
  useCreateRole,
  useUpdateRole,
  useDeleteRole,
} from '@hooks/useRoles';
import { Role } from '@types';

interface NormalizedPermission {
  key: string;
  label: string;
  description?: string;
}

interface PermissionGroup {
  module: string;
  items: NormalizedPermission[];
}

type RawPermissionObject = {
  key?: unknown;
  code?: unknown;
  permission?: unknown;
  name?: unknown;
  value?: unknown;
  label?: unknown;
  description?: unknown;
  module?: unknown;
  group?: unknown;
};

type RawPermissionEntry = string | RawPermissionObject;

function toNormalizedPermission(p: RawPermissionEntry): NormalizedPermission | null {
  if (typeof p === 'string') {
    return { key: p, label: p };
  }
  if (p && typeof p === 'object') {
    const key = String(p.key || p.code || p.permission || p.name || p.value || '');
    if (!key) return null;
    return {
      key,
      label: String(p.label || p.description || p.name || key),
      description: p.description && p.label ? String(p.description) : undefined,
    };
  }
  return null;
}

function normalizePermissions(raw: unknown): PermissionGroup[] {
  if (!raw || typeof raw !== 'object') {
    return Array.isArray(raw) ? [] : [];
  }

  const rawObj = raw as Record<string, unknown>;
  const source: unknown = Array.isArray(raw)
    ? raw
    : Array.isArray(rawObj.items)
      ? rawObj.items
      : Array.isArray(rawObj.data)
        ? rawObj.data
        : Array.isArray(rawObj.permissions)
          ? rawObj.permissions
          : raw;

  // Case 1: Array
  if (Array.isArray(source)) {
    // Subcase 1a: Array of grouped objects { module, permissions: [...] }
    const first = source[0] as { permissions?: unknown } | undefined;
    if (source.length > 0 && first && Array.isArray(first.permissions)) {
      return source.map((entry) => {
        const g = entry as {
          module?: unknown;
          group?: unknown;
          name?: unknown;
          permissions?: RawPermissionEntry[];
        };
        const items = (g.permissions || [])
          .map(toNormalizedPermission)
          .filter((item): item is NormalizedPermission => item !== null);
        return {
          module: String(g.module || g.group || g.name || 'Chung'),
          items,
        };
      });
    }

    // Subcase 1b: Flat array of strings or objects
    const map = new Map<string, NormalizedPermission[]>();
    source.forEach((entry) => {
      const p = entry as RawPermissionEntry;
      if (typeof p === 'string') {
        const mod = p.includes(':') ? p.split(':')[0] : p.includes('.') ? p.split('.')[0] : 'Chung';
        const list = map.get(mod) || [];
        list.push({ key: p, label: p });
        map.set(mod, list);
      } else if (p && typeof p === 'object') {
        const normalized = toNormalizedPermission(p);
        if (!normalized) return;
        const mod = String(
          p.module ||
            p.group ||
            (normalized.key.includes(':')
              ? normalized.key.split(':')[0]
              : normalized.key.includes('.')
                ? normalized.key.split('.')[0]
                : 'Chung')
        );
        const list = map.get(mod) || [];
        list.push(normalized);
        map.set(mod, list);
      }
    });
    return Array.from(map.entries()).map(([module, items]) => ({ module, items }));
  }

  // Case 2: Record<module, Array<string | obj>>
  if (source && typeof source === 'object') {
    return Object.entries(source as Record<string, unknown>)
      .filter((entry): entry is [string, RawPermissionEntry[]] => Array.isArray(entry[1]))
      .map(([module, list]) => ({
        module,
        items: list
          .map(toNormalizedPermission)
          .filter((item): item is NormalizedPermission => item !== null),
      }));
  }

  return [];
}

export default function RolesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [form] = Form.useForm();

  const { data: roles = [], isLoading, refetch, isFetching } = useRoles();
  const { data: availableRaw, isLoading: isPermsLoading } = useAvailablePermissions();

  const createMutation = useCreateRole();
  const updateMutation = useUpdateRole();
  const deleteMutation = useDeleteRole();

  const permissionGroups = useMemo(() => normalizePermissions(availableRaw), [availableRaw]);
  const allPermissionKeys = useMemo(
    () => permissionGroups.flatMap((g) => g.items.map((i) => i.key)),
    [permissionGroups]
  );

  const handleOpenAdd = () => {
    setEditingRole(null);
    form.resetFields();
    setSelectedPermissions([]);
    setModalOpen(true);
  };

  const handleOpenEdit = (role: Role) => {
    setEditingRole(role);
    form.setFieldsValue({
      name: role.name,
      description: role.description || '',
    });
    setSelectedPermissions(Array.isArray(role.permissions) ? role.permissions : []);
    setModalOpen(true);
  };

  const handleToggleGroup = (group: PermissionGroup, checked: boolean) => {
    const groupKeys = group.items.map((i) => i.key);
    if (checked) {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...groupKeys])));
    } else {
      setSelectedPermissions((prev) => prev.filter((k) => !groupKeys.includes(k)));
    }
  };

  const handleTogglePermission = (key: string, checked: boolean) => {
    if (checked) {
      setSelectedPermissions((prev) => (prev.includes(key) ? prev : [...prev, key]));
    } else {
      setSelectedPermissions((prev) => prev.filter((k) => k !== key));
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name,
        description: values.description || '',
        permissions: selectedPermissions,
      };
      if (editingRole) {
        await updateMutation.mutateAsync({ id: editingRole._id, data: payload });
        message.success('Cập nhật vai trò thành công!');
      } else {
        await createMutation.mutateAsync(payload);
        message.success('Tạo vai trò mới thành công!');
      }
      setModalOpen(false);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return;
      message.error(getErrorMessage(err, 'Có lỗi xảy ra khi lưu vai trò!'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      message.success('Đã xóa vai trò!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa vai trò'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <Shield className="w-7 h-7 text-violet-400" />
            <span>Phân quyền & Vai trò (RBAC)</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">
            Quản lý vai trò và quyền hạn chi tiết trong hệ thống ({roles.length} vai trò)
          </p>
        </div>
        <Space>
          <Button
            icon={<ReloadOutlined spin={isFetching} />}
            onClick={() => refetch()}
            className="border-violet-500/30 text-slate-300 hover:text-white"
          >
            Làm mới
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleOpenAdd}
            className="bg-violet-600 hover:bg-violet-500"
          >
            Thêm vai trò
          </Button>
        </Space>
      </div>

      <Card className="glass-panel border-0 shadow-none">
        <Table<Role>
          rowKey="_id"
          dataSource={roles}
          loading={isLoading}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          columns={[
            {
              title: 'Tên vai trò',
              dataIndex: 'name',
              key: 'name',
              width: 220,
              render: (name: string, record: Role) => (
                <div className="flex items-center gap-2">
                  <SafetyOutlined className="text-violet-400" />
                  <span className="font-semibold text-white">{name}</span>
                  {record.is_system && (
                    <Tag color="gold" className="text-[10px] mr-0">
                      Hệ thống
                    </Tag>
                  )}
                </div>
              ),
            },
            {
              title: 'Mô tả',
              dataIndex: 'description',
              key: 'description',
              render: (desc?: string) => (
                <span className="text-xs text-slate-300">{desc || 'Không có mô tả'}</span>
              ),
            },
            {
              title: 'Quyền hạn',
              key: 'permissions',
              render: (_: unknown, record: Role) => {
                const perms = Array.isArray(record.permissions) ? record.permissions : [];
                if (perms.length === 0) {
                  return <Tag color="default">Chưa gán quyền</Tag>;
                }
                return (
                  <div className="flex flex-wrap gap-1">
                    {perms.slice(0, 5).map((p) => (
                      <Tag
                        key={p}
                        color="purple"
                        className="text-[10px] font-mono mr-0"
                      >
                        {p}
                      </Tag>
                    ))}
                    {perms.length > 5 && (
                      <Tooltip title={perms.slice(5).join(', ')}>
                        <Tag className="text-[10px] mr-0">+{perms.length - 5} quyền</Tag>
                      </Tooltip>
                    )}
                  </div>
                );
              },
            },
            {
              title: 'Thao tác',
              key: 'actions',
              width: 120,
              align: 'center',
              render: (_: unknown, record: Role) => (
                <Space>
                  <Tooltip title="Chỉnh sửa vai trò & quyền">
                    <Button
                      type="primary"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => handleOpenEdit(record)}
                      className="bg-violet-600 hover:bg-violet-500"
                    />
                  </Tooltip>
                  {!record.is_system && (
                    <Popconfirm
                      title={`Xóa vai trò "${record.name}"?`}
                      description="Người dùng đang thuộc vai trò này có thể bị ảnh hưởng."
                      onConfirm={() => handleDelete(record._id)}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true }}
                    >
                      <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingRole ? `Chỉnh sửa vai trò: ${editingRole.name}` : 'Thêm vai trò mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        width={760}
      >
        <Form form={form} layout="vertical" className="pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Form.Item
              name="name"
              label="Tên vai trò"
              rules={[{ required: true, message: 'Vui lòng nhập tên vai trò!' }]}
            >
              <Input
                placeholder="VD: moderator, editor, support..."
                disabled={Boolean(editingRole?.is_system)}
              />
            </Form.Item>
            <Form.Item name="description" label="Mô tả">
              <Input placeholder="Mô tả ngắn gọn trách nhiệm của vai trò..." />
            </Form.Item>
          </div>

          <Divider orientation="left" className="border-violet-500/20 text-violet-300 text-xs">
            Danh sách quyền hạn ({selectedPermissions.length}/{allPermissionKeys.length})
          </Divider>

          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400">
              Chọn các quyền theo từng module chức năng:
            </span>
            <Space size="small">
              <Button
                size="small"
                onClick={() => setSelectedPermissions(allPermissionKeys)}
                disabled={allPermissionKeys.length === 0}
              >
                Chọn tất cả
              </Button>
              <Button size="small" onClick={() => setSelectedPermissions([])}>
                Bỏ chọn hết
              </Button>
            </Space>
          </div>

          {isPermsLoading ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Đang tải danh sách quyền hạn...
            </div>
          ) : permissionGroups.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400 bg-violet-950/20 rounded-xl border border-violet-500/15">
              Chưa có danh sách quyền hạn khả dụng từ máy chủ.
            </div>
          ) : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {permissionGroups.map((group) => {
                const groupKeys = group.items.map((i) => i.key);
                const selectedInGroup = groupKeys.filter((k) => selectedPermissions.includes(k));
                const allChecked =
                  groupKeys.length > 0 && selectedInGroup.length === groupKeys.length;
                const indeterminate =
                  selectedInGroup.length > 0 && selectedInGroup.length < groupKeys.length;

                return (
                  <div
                    key={group.module}
                    className="p-3 rounded-xl bg-violet-950/25 border border-violet-500/20"
                  >
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-violet-500/10">
                      <Checkbox
                        checked={allChecked}
                        indeterminate={indeterminate}
                        onChange={(e) => handleToggleGroup(group, e.target.checked)}
                      >
                        <span className="font-bold text-violet-200 uppercase text-xs tracking-wide">
                          {group.module}
                        </span>
                      </Checkbox>
                      <span className="text-[11px] text-slate-400">
                        {selectedInGroup.length}/{groupKeys.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.items.map((perm) => (
                        <Checkbox
                          key={perm.key}
                          checked={selectedPermissions.includes(perm.key)}
                          onChange={(e) => handleTogglePermission(perm.key, e.target.checked)}
                        >
                          <div className="leading-tight">
                            <div className="text-xs text-slate-200">{perm.label}</div>
                            {perm.label !== perm.key && (
                              <div className="text-[10px] font-mono text-violet-400/70">
                                {perm.key}
                              </div>
                            )}
                          </div>
                        </Checkbox>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Form>
      </Modal>
    </div>
  );
}
