import React, { useState } from 'react';
import { getErrorMessage } from '@utils/error';
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Select,
  Tag,
  Popconfirm,
  message,
  Tabs,
  Image,
  Modal,
  Form,
  Switch,
} from 'antd';
import {
  PictureOutlined,
  AppstoreOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Image as ImageIcon, Sparkles } from 'lucide-react';
import {
  useAvatarTypes,
  useCreateAvatarType,
  useUpdateAvatarType,
  useDeleteAvatarType,
  useAvatarImages,
  useCreateAvatarImage,
  useUpdateAvatarImage,
  useDeleteAvatarImage,
} from '@hooks/useAvatars';
import { TypeAvatar, ImgAvatar } from '@types';

export default function AvatarsPage() {
  const [activeTab, setActiveTab] = useState<'images' | 'types'>('images');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');

  // Query hooks
  const {
    data: types = [],
    isLoading: isTypesLoading,
    refetch: refetchTypes,
    isFetching: isTypesFetching,
  } = useAvatarTypes();

  const typeFilterParam = selectedTypeFilter === 'all' ? undefined : selectedTypeFilter;
  const {
    data: images = [],
    isLoading: isImagesLoading,
    refetch: refetchImages,
    isFetching: isImagesFetching,
  } = useAvatarImages(typeFilterParam);

  // Mutations
  const createTypeMutation = useCreateAvatarType();
  const updateTypeMutation = useUpdateAvatarType();
  const deleteTypeMutation = useDeleteAvatarType();

  const createImageMutation = useCreateAvatarImage();
  const updateImageMutation = useUpdateAvatarImage();
  const deleteImageMutation = useDeleteAvatarImage();

  // Type Modal state
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<TypeAvatar | null>(null);
  const [typeForm] = Form.useForm();

  // Image Modal state
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<ImgAvatar | null>(null);
  const [imageForm] = Form.useForm();
  const [previewImageUrl, setPreviewImageUrl] = useState('');

  // Handlers for Type
  const handleOpenAddType = () => {
    setEditingType(null);
    typeForm.resetFields();
    typeForm.setFieldsValue({ is_public: true });
    setTypeModalOpen(true);
  };

  const handleOpenEditType = (typeItem: TypeAvatar) => {
    setEditingType(typeItem);
    typeForm.setFieldsValue({
      name: typeItem.name,
      description: typeItem.description || '',
      is_public: typeItem.is_public !== false,
    });
    setTypeModalOpen(true);
  };

  const handleSubmitType = async () => {
    try {
      const values = await typeForm.validateFields();
      if (editingType) {
        await updateTypeMutation.mutateAsync({ id: editingType._id, dto: values });
        message.success('Đã cập nhật loại avatar!');
      } else {
        await createTypeMutation.mutateAsync(values);
        message.success('Đã thêm loại avatar mới!');
      }
      setTypeModalOpen(false);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return;
      message.error(getErrorMessage(err, 'Có lỗi xảy ra'));
    }
  };

  const handleDeleteType = async (id: string) => {
    try {
      await deleteTypeMutation.mutateAsync(id);
      message.success('Đã xóa loại avatar và ảnh liên quan!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa'));
    }
  };

  // Handlers for Image
  const handleOpenAddImage = () => {
    setEditingImage(null);
    imageForm.resetFields();
    imageForm.setFieldsValue({
      type_avatar_id: types[0]?._id,
      is_public: true,
      image_url: '',
    });
    setPreviewImageUrl('');
    setImageModalOpen(true);
  };

  const handleOpenEditImage = (imgItem: ImgAvatar) => {
    setEditingImage(imgItem);
    const typeId =
      typeof imgItem.type_avatar_id === 'object'
        ? (imgItem.type_avatar_id as TypeAvatar)?._id
        : imgItem.type_avatar_id;
    imageForm.setFieldsValue({
      type_avatar_id: typeId,
      image_url: imgItem.image_url,
      is_public: imgItem.is_public !== false,
    });
    setPreviewImageUrl(imgItem.image_url);
    setImageModalOpen(true);
  };

  const handleSubmitImage = async () => {
    try {
      const values = await imageForm.validateFields();
      if (editingImage) {
        await updateImageMutation.mutateAsync({ id: editingImage._id, dto: values });
        message.success('Đã cập nhật avatar!');
      } else {
        await createImageMutation.mutateAsync(values);
        message.success('Đã thêm avatar mới vào kho!');
      }
      setImageModalOpen(false);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return;
      message.error(getErrorMessage(err, 'Có lỗi xảy ra'));
    }
  };

  const handleDeleteImage = async (id: string) => {
    try {
      await deleteImageMutation.mutateAsync(id);
      message.success('Đã xóa avatar khỏi kho!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa'));
    }
  };

  const isFetchingCurrent = activeTab === 'images' ? isImagesFetching : isTypesFetching;
  const refetchCurrent = () => {
    refetchTypes();
    refetchImages();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <ImageIcon className="w-7 h-7 text-fuchsia-400" />
            <span>Kho Avatar Hệ thống</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">
            Quản lý các bộ sưu tập avatar và ảnh đại diện có sẵn cho người dùng
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            icon={<ReloadOutlined spin={isFetchingCurrent} />}
            onClick={refetchCurrent}
            className="border-violet-500/30 text-slate-300 hover:text-white"
          >
            Làm mới
          </Button>
          {activeTab === 'images' ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenAddImage}
              className="bg-gradient-to-r from-violet-600 to-fuchsia-600 border-0 hover:from-violet-500 hover:to-fuchsia-500 text-white font-medium"
            >
              Thêm Avatar Mới
            </Button>
          ) : (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenAddType}
              className="bg-gradient-to-r from-violet-600 to-fuchsia-600 border-0 hover:from-violet-500 hover:to-fuchsia-500 text-white font-medium"
            >
              Thêm Loại Avatar
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Card className="glass-panel border-0 shadow-none">
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'images' | 'types')}
          items={[
            {
              key: 'images',
              label: (
                <span className="flex items-center gap-2">
                  <PictureOutlined />
                  <span>Danh sách Avatar ({images.length})</span>
                </span>
              ),
              children: (
                <div className="space-y-4 pt-2">
                  {/* Filter bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-violet-950/20 p-3 rounded-xl border border-violet-500/10">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-300 font-medium">Lọc theo nhóm:</span>
                      <Select
                        value={selectedTypeFilter}
                        onChange={(v) => setSelectedTypeFilter(v)}
                        className="w-56"
                        options={[
                          { value: 'all', label: 'Tất cả loại avatar' },
                          ...types.map((t) => ({ value: t._id, label: t.name })),
                        ]}
                      />
                    </div>
                    <span className="text-xs text-violet-300/70">
                      Tổng số: {images.length} avatar có sẵn
                    </span>
                  </div>

                  {/* Table */}
                  <Table<ImgAvatar>
                    rowKey="_id"
                    dataSource={images}
                    loading={isImagesLoading}
                    pagination={{ pageSize: 12, showSizeChanger: true }}
                    scroll={{ x: 750 }}
                    columns={[
                      {
                        title: 'Ảnh Preview',
                        key: 'preview',
                        width: 100,
                        render: (_: unknown, record: ImgAvatar) => (
                          <div className="w-14 h-14 rounded-2xl overflow-hidden border border-violet-500/30 bg-violet-900/20 flex items-center justify-center p-1 shadow-glow-violet">
                            <Image
                              src={record.image_url}
                              width={48}
                              height={48}
                              className="rounded-xl object-cover"
                              fallback="https://api.dicebear.com/7.x/bottts/svg?seed=fallback"
                            />
                          </div>
                        ),
                      },
                      {
                        title: 'Loại Avatar',
                        key: 'type',
                        width: 180,
                        render: (_: unknown, record: ImgAvatar) => {
                          const type = typeof record.type_avatar_id === 'object' ? record.type_avatar_id : null;
                          const typeName = type?.name || types.find(t => t._id === record.type_avatar_id)?.name || 'Mặc định';
                          return (
                            <Tag color="purple" className="font-semibold text-xs py-0.5 px-2.5 rounded-full border-0">
                              {typeName}
                            </Tag>
                          );
                        },
                      },
                      {
                        title: 'Đường dẫn ảnh (URL)',
                        dataIndex: 'image_url',
                        key: 'image_url',
                        render: (url: string) => (
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-violet-400 hover:text-violet-200 truncate max-w-sm block font-mono"
                          >
                            {url}
                          </a>
                        ),
                      },
                      {
                        title: 'Trạng thái',
                        key: 'is_public',
                        width: 120,
                        render: (_: unknown, record: ImgAvatar) => (
                          <Tag color={record.is_public !== false ? 'green' : 'default'}>
                            {record.is_public !== false ? 'Công khai' : 'Ẩn'}
                          </Tag>
                        ),
                      },
                      {
                        title: 'Thao tác',
                        key: 'actions',
                        width: 120,
                        render: (_: unknown, record: ImgAvatar) => (
                          <Space>
                            <Button
                              type="text"
                              size="small"
                              icon={<EditOutlined className="text-violet-400" />}
                              onClick={() => handleOpenEditImage(record)}
                            />
                            <Popconfirm
                              title="Xóa avatar này khỏi kho?"
                              onConfirm={() => handleDeleteImage(record._id)}
                              okText="Xóa"
                              cancelText="Hủy"
                              okButtonProps={{ danger: true }}
                            >
                              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                          </Space>
                        ),
                      },
                    ]}
                  />
                </div>
              ),
            },
            {
              key: 'types',
              label: (
                <span className="flex items-center gap-2">
                  <AppstoreOutlined />
                  <span>Loại Avatar ({types.length})</span>
                </span>
              ),
              children: (
                <div className="space-y-4 pt-2">
                  <Table<TypeAvatar>
                    rowKey="_id"
                    dataSource={types}
                    loading={isTypesLoading}
                    pagination={false}
                    columns={[
                      {
                        title: 'Tên loại',
                        dataIndex: 'name',
                        key: 'name',
                        render: (name: string) => (
                          <span className="font-bold text-white text-sm flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-fuchsia-400" />
                            <span>{name}</span>
                          </span>
                        ),
                      },
                      {
                        title: 'Mô tả',
                        dataIndex: 'description',
                        key: 'description',
                        render: (desc: string) => (
                          <span className="text-xs text-slate-300">
                            {desc || 'Không có mô tả'}
                          </span>
                        ),
                      },
                      {
                        title: 'Trạng thái',
                        key: 'is_public',
                        width: 130,
                        render: (_: unknown, record: TypeAvatar) => (
                          <Tag color={record.is_public !== false ? 'green' : 'default'}>
                            {record.is_public !== false ? 'Công khai' : 'Ẩn'}
                          </Tag>
                        ),
                      },
                      {
                        title: 'Thao tác',
                        key: 'actions',
                        width: 120,
                        render: (_: unknown, record: TypeAvatar) => (
                          <Space>
                            <Button
                              type="text"
                              size="small"
                              icon={<EditOutlined className="text-violet-400" />}
                              onClick={() => handleOpenEditType(record)}
                            />
                            <Popconfirm
                              title="Xóa loại avatar này?"
                              description="Các avatar thuộc loại này cũng sẽ bị xóa."
                              onConfirm={() => handleDeleteType(record._id)}
                              okText="Xóa"
                              cancelText="Hủy"
                              okButtonProps={{ danger: true }}
                            >
                              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                          </Space>
                        ),
                      },
                    ]}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Modal Add/Edit Type */}
      <Modal
        title={editingType ? 'Chỉnh sửa Loại Avatar' : 'Thêm Loại Avatar Mới'}
        open={typeModalOpen}
        onCancel={() => setTypeModalOpen(false)}
        onOk={handleSubmitType}
        confirmLoading={createTypeMutation.isPending || updateTypeMutation.isPending}
        okText={editingType ? 'Cập nhật' : 'Tạo mới'}
        cancelText="Hủy"
      >
        <Form form={typeForm} layout="vertical" className="pt-2">
          <Form.Item
            name="name"
            label="Tên loại avatar"
            rules={[{ required: true, message: 'Vui lòng nhập tên loại' }]}
          >
            <Input placeholder="VD: Anime, Cyberpunk, 3D Cute, Siêu anh hùng..." />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} placeholder="Mô tả ngắn về chủ đề bộ sưu tập avatar này..." />
          </Form.Item>
          <Form.Item name="is_public" label="Công khai cho người dùng" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Add/Edit Image */}
      <Modal
        title={editingImage ? 'Chỉnh sửa Avatar' : 'Thêm Avatar Mới Vào Kho'}
        open={imageModalOpen}
        onCancel={() => setImageModalOpen(false)}
        onOk={handleSubmitImage}
        confirmLoading={createImageMutation.isPending || updateImageMutation.isPending}
        okText={editingImage ? 'Cập nhật' : 'Thêm vào kho'}
        cancelText="Hủy"
      >
        <Form form={imageForm} layout="vertical" className="pt-2">
          <Form.Item
            name="type_avatar_id"
            label="Chọn loại avatar"
            rules={[{ required: true, message: 'Vui lòng chọn loại avatar' }]}
          >
            <Select
              placeholder="Chọn nhóm avatar..."
              options={types.map((t) => ({ value: t._id, label: t.name }))}
            />
          </Form.Item>

          <Form.Item
            name="image_url"
            label="Đường dẫn ảnh Avatar (URL)"
            rules={[{ required: true, message: 'Vui lòng nhập URL ảnh avatar' }]}
          >
            <Input
              placeholder="https://... hoặc link SVG / PNG / Dicebear"
              onChange={(e) => setPreviewImageUrl(e.target.value)}
            />
          </Form.Item>

          {/* Live Preview */}
          <div className="mb-4 p-3 bg-violet-950/20 border border-violet-500/20 rounded-xl flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-violet-500/40 bg-violet-900/30 flex items-center justify-center shadow-glow-violet">
              {previewImageUrl ? (
                <Image
                  src={previewImageUrl}
                  width={56}
                  height={56}
                  className="rounded-xl object-cover"
                  fallback="https://api.dicebear.com/7.x/bottts/svg?seed=placeholder"
                />
              ) : (
                <PictureOutlined className="text-2xl text-violet-400/40" />
              )}
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Xem trước hiển thị</div>
              <p className="text-[11px] text-violet-300/60 mt-0.5">
                Avatar sẽ được hiển thị cho người dùng khi chọn ảnh đại diện hồ sơ
              </p>
            </div>
          </div>

          <Form.Item name="is_public" label="Công khai trong danh sách" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
