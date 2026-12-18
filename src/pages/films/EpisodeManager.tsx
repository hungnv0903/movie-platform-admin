import React, { useState } from 'react';
import { getErrorMessage } from '@utils/error';
import {
  Button,
  Input,
  Space,
  Tabs,
  Table,
  Modal,
  Popconfirm,
  message,
  Typography,
  Tag,
  Tooltip,
  Radio,
} from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
  ImportOutlined,
  FolderAddOutlined,
} from '@ant-design/icons';
import { ServerEpisode, EpisodeData } from '@types';
import { slugify } from '@utils/slugify';

interface EpisodeManagerProps {
  value?: ServerEpisode[];
  onChange?: (servers: ServerEpisode[]) => void;
}

export default function EpisodeManager({ value = [], onChange }: EpisodeManagerProps) {
  const [servers, setServers] = useState<ServerEpisode[]>(
    value.length > 0 ? value : [{ server_name: 'Vietsub #1', server_data: [] }]
  );
  const [activeServerKey, setActiveServerKey] = useState<string>('0');
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchText, setBatchText] = useState('');
  const [batchMode, setBatchMode] = useState<'append' | 'replace'>('append');
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewEpisode, setPreviewEpisode] = useState<EpisodeData | null>(null);

  const updateServers = (newServers: ServerEpisode[]) => {
    setServers(newServers);
    onChange?.(newServers);
  };

  const handleAddServer = () => {
    const serverIndex = servers.length + 1;
    const newServer: ServerEpisode = {
      server_name: `Server #${serverIndex}`,
      server_data: [],
    };
    const updated = [...servers, newServer];
    updateServers(updated);
    setActiveServerKey(String(updated.length - 1));
    message.success(`Đã thêm máy chủ ${newServer.server_name}`);
  };

  const handleRemoveServer = (index: number) => {
    if (servers.length <= 1) {
      message.warning('Phải giữ lại ít nhất 1 máy chủ phát!');
      return;
    }
    const updated = servers.filter((_, i) => i !== index);
    updateServers(updated);
    setActiveServerKey('0');
    message.success('Đã xóa máy chủ');
  };

  const handleRenameServer = (index: number, newName: string) => {
    const updated = [...servers];
    updated[index] = { ...updated[index], server_name: newName };
    updateServers(updated);
  };

  const currentServerIndex = parseInt(activeServerKey, 10) || 0;
  const currentServer = servers[currentServerIndex] || servers[0];

  const handleAddEpisode = () => {
    if (!currentServer) return;
    const epCount = currentServer.server_data.length + 1;
    const epName = epCount < 10 ? `Tập 0${epCount}` : `Tập ${epCount}`;
    const epSlug = slugify(epName);

    const newEp: EpisodeData = {
      name: epName,
      slug: epSlug,
      link_m3u8: '',
      link_embed: '',
    };

    const updated = [...servers];
    updated[currentServerIndex] = {
      ...currentServer,
      server_data: [...currentServer.server_data, newEp],
    };
    updateServers(updated);
  };

  const handleEpisodeChange = (
    epIndex: number,
    field: keyof EpisodeData,
    val: string
  ) => {
    if (!currentServer) return;
    const updatedEpisodes = [...currentServer.server_data];
    updatedEpisodes[epIndex] = {
      ...updatedEpisodes[epIndex],
      [field]: val,
    };
    if (field === 'name' && (!updatedEpisodes[epIndex].slug || updatedEpisodes[epIndex].slug.startsWith('tap-'))) {
      updatedEpisodes[epIndex].slug = slugify(val);
    }
    const updated = [...servers];
    updated[currentServerIndex] = {
      ...currentServer,
      server_data: updatedEpisodes,
    };
    updateServers(updated);
  };

  const handleRemoveEpisode = (epIndex: number) => {
    if (!currentServer) return;
    const updatedEpisodes = currentServer.server_data.filter((_, i) => i !== epIndex);
    const updated = [...servers];
    updated[currentServerIndex] = {
      ...currentServer,
      server_data: updatedEpisodes,
    };
    updateServers(updated);
  };
  const handleBatchImport = () => {
    if (!batchText.trim()) {
      message.error('Vui lòng nhập dữ liệu tập phim!');
      return;
    }

    try {
      if (batchText.trim().startsWith('[') && batchText.trim().endsWith(']')) {
        const parsed = JSON.parse(batchText);
        if (Array.isArray(parsed)) {
          const formatted: EpisodeData[] = parsed.map((item, i) => ({
            name: item.name || `Tập ${i + 1}`,
            slug: item.slug || slugify(item.name || `tap-${i + 1}`),
            filename: item.filename || '',
            link_m3u8: item.link_m3u8 || item.m3u8 || '',
            link_embed: item.link_embed || item.embed || '',
          }));

          const existing = currentServer?.server_data || [];
          const nextEpisodes =
            batchMode === 'append' ? [...existing, ...formatted] : formatted;

          const updated = [...servers];
          updated[currentServerIndex] = {
            ...currentServer,
            server_data: nextEpisodes,
          };
          updateServers(updated);
          setBatchModalOpen(false);
          setBatchText('');
          message.success(
            batchMode === 'append'
              ? `Đã nối thêm ${formatted.length} tập phim (tổng ${nextEpisodes.length} tập)!`
              : `Đã thay thế bằng ${formatted.length} tập phim!`
          );
          return;
        }
      }

      const lines = batchText.split('\n').map((l) => l.trim()).filter(Boolean);
      const existing = currentServer?.server_data || [];
      const offset = batchMode === 'append' ? existing.length : 0;
      const generated: EpisodeData[] = lines.map((line, idx) => {
        const parts = line.split('|').map((p) => p.trim());
        if (parts.length >= 3) {
          return {
            name: parts[0],
            slug: slugify(parts[0]),
            link_m3u8: parts[1],
            link_embed: parts[2],
          };
        } else if (parts.length === 2) {
          return {
            name: parts[0],
            slug: slugify(parts[0]),
            link_m3u8: parts[1],
            link_embed: '',
          };
        } else {
          const num = offset + idx + 1;
          const name = num < 10 ? `Tập 0${num}` : `Tập ${num}`;
          return {
            name,
            slug: slugify(name),
            link_m3u8: line,
            link_embed: '',
          };
        }
      });

      const nextEpisodes =
        batchMode === 'append' ? [...existing, ...generated] : generated;

      const updated = [...servers];
      updated[currentServerIndex] = {
        ...currentServer,
        server_data: nextEpisodes,
      };
      updateServers(updated);
      setBatchModalOpen(false);
      setBatchText('');
      message.success(
        batchMode === 'append'
          ? `Đã nối thêm ${generated.length} tập phim (tổng ${nextEpisodes.length} tập)!`
          : `Đã thay thế bằng ${generated.length} tập phim!`
      );
    } catch (err: unknown) {
      message.error('Lỗi khi phân tích dữ liệu: ' + getErrorMessage(err));
    }
  };

  const handleTestPlay = (record: EpisodeData) => {
    if (!record.link_m3u8 && !record.link_embed) {
      message.warning('Tập này chưa có link m3u8 hoặc embed');
      return;
    }
    setPreviewEpisode(record);
    setPreviewModalOpen(true);
  };

  const columns = [
    {
      title: 'Tên tập',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (val: string, _: EpisodeData, idx: number) => (
        <Input
          value={val}
          placeholder="Tập 01"
          onChange={(e) => handleEpisodeChange(idx, 'name', e.target.value)}
        />
      ),
    },
    {
      title: 'Slug tập',
      dataIndex: 'slug',
      key: 'slug',
      width: 110,
      render: (val: string, _: EpisodeData, idx: number) => (
        <Input
          value={val}
          placeholder="tap-01"
          onChange={(e) => handleEpisodeChange(idx, 'slug', e.target.value)}
        />
      ),
    },
    {
      title: 'Link Stream (M3U8)',
      dataIndex: 'link_m3u8',
      key: 'link_m3u8',
      render: (val: string, _: EpisodeData, idx: number) => (
        <Input
          value={val}
          placeholder="https://.../index.m3u8"
          className="font-mono text-xs"
          onChange={(e) => handleEpisodeChange(idx, 'link_m3u8', e.target.value)}
        />
      ),
    },
    {
      title: 'Link Embed',
      dataIndex: 'link_embed',
      key: 'link_embed',
      render: (val: string, _: EpisodeData, idx: number) => (
        <Input
          value={val}
          placeholder="https://.../embed/..."
          className="font-mono text-xs"
          onChange={(e) => handleEpisodeChange(idx, 'link_embed', e.target.value)}
        />
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 90,
      render: (_: unknown, record: EpisodeData, idx: number) => (
        <Space size="small">
          <Tooltip title="Xem thử">
            <Button
              type="text"
              size="small"
              icon={<PlayCircleOutlined className="text-violet-400 hover:text-violet-300" />}
              onClick={() => handleTestPlay(record)}
            />
          </Tooltip>
          <Popconfirm
            title="Xóa tập này?"
            onConfirm={() => handleRemoveEpisode(idx)}
            okText="Xóa"
            cancelText="Hủy"
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-violet-950/20 border border-violet-500/20 rounded-xl">
        <span className="text-xs font-semibold text-violet-300 uppercase tracking-wider">
          Danh sách Máy chủ ({servers.length})
        </span>
        <Space wrap>
          <Button
            size="small"
            type="dashed"
            icon={<FolderAddOutlined />}
            onClick={handleAddServer}
            className="text-violet-300 border-violet-500/40"
          >
            Thêm Máy chủ
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<ImportOutlined />}
            onClick={() => setBatchModalOpen(true)}
            className="bg-violet-600"
          >
            Nhập nhanh
          </Button>
          <Button
            size="small"
            icon={<PlusOutlined />}
            onClick={handleAddEpisode}
            className="bg-emerald-600 text-white border-0"
          >
            Thêm 1 tập
          </Button>
        </Space>
      </div>

      <Tabs
        type="editable-card"
        activeKey={activeServerKey}
        onChange={(key) => setActiveServerKey(key)}
        onEdit={(targetKey, action) => {
          if (action === 'add') {
            handleAddServer();
          } else if (action === 'remove') {
            handleRemoveServer(Number(targetKey));
          }
        }}
        items={servers.map((srv, index) => ({
          key: String(index),
          label: (
            <div className="flex items-center gap-2">
              <span>{srv.server_name || `Server #${index + 1}`}</span>
              <Tag color="purple" className="mr-0 text-[10px]">
                {srv.server_data?.length || 0} tập
              </Tag>
            </div>
          ),
          children: (
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 bg-violet-900/10 p-2.5 rounded-lg border border-violet-500/10">
                <span className="text-xs text-slate-300 shrink-0">Tên máy chủ:</span>
                <Input
                  value={srv.server_name}
                  onChange={(e) => handleRenameServer(index, e.target.value)}
                  placeholder="Ví dụ: Vietsub #1"
                  className="max-w-xs h-8 text-xs"
                />
              </div>

              <Table
                rowKey={(_, idx) => String(idx)}
                dataSource={srv.server_data || []}
                columns={columns}
                pagination={false}
                size="small"
                className="episode-table border border-violet-500/15 rounded-xl overflow-hidden"
              />
            </div>
          ),
        }))}
      />

      <Modal
        title="Nhập hàng loạt tập phim"
        open={batchModalOpen}
        onCancel={() => setBatchModalOpen(false)}
        onOk={handleBatchImport}
        okText="Xác nhận"
        cancelText="Hủy"
        width={600}
      >
        <div className="space-y-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-violet-950/30 border border-violet-500/20">
            <span className="text-xs text-slate-200 font-medium">Chế độ nhập:</span>
            <Radio.Group
              value={batchMode}
              onChange={(e) => setBatchMode(e.target.value)}
              optionType="button"
              buttonStyle="solid"
              size="small"
            >
              <Radio.Button value="append">Nối thêm (Append)</Radio.Button>
              <Radio.Button value="replace">Thay thế toàn bộ (Replace)</Radio.Button>
            </Radio.Group>
          </div>
          {batchMode === 'replace' && (currentServer?.server_data?.length || 0) > 0 && (
            <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
              Cảnh báo: {currentServer.server_data.length} tập hiện có của máy chủ này sẽ bị ghi đè hoàn toàn.
            </div>
          )}
          <Typography.Paragraph className="text-xs text-slate-300 mb-0">
            Dán danh sách tập: <code className="text-violet-300">Tên tập | Link M3U8 | Link Embed</code> hoặc JSON Array.
          </Typography.Paragraph>
          <Input.TextArea
            rows={7}
            value={batchText}
            onChange={(e) => setBatchText(e.target.value)}
            placeholder={`Tập 01 | https://.../ep1.m3u8 | https://.../embed/1\nTập 02 | https://.../ep2.m3u8 | https://.../embed/2`}
            className="font-mono text-xs"
          />
        </div>
      </Modal>

      <Modal
        title={`Xem thử: ${previewEpisode?.name || 'Tập phim'}`}
        open={previewModalOpen}
        onCancel={() => {
          setPreviewModalOpen(false);
          setPreviewEpisode(null);
        }}
        footer={[
          <Button key="close" onClick={() => setPreviewModalOpen(false)}>
            Đóng
          </Button>,
        ]}
        width={700}
        destroyOnClose
      >
        <div className="space-y-3 py-2">
          {previewEpisode?.link_embed ? (
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-violet-500/30">
              <iframe
                src={previewEpisode.link_embed}
                className="w-full h-full border-0"
                allowFullScreen
                title="Preview"
              />
            </div>
          ) : (
            <div className="p-6 text-center text-slate-400 bg-violet-950/20 rounded-xl">
              <p className="text-xs font-mono text-violet-300 break-all">{previewEpisode?.link_m3u8}</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

