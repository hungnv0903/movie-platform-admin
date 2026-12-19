import React, { useState, useEffect, useMemo } from 'react';
import { Card, Table, Button, Space, Input, Tag, Popconfirm, message } from 'antd';
import { DatabaseOutlined, SearchOutlined, DeleteOutlined, ReloadOutlined, ClearOutlined } from '@ant-design/icons';
import { useRedisInfo, useRedisKeys, useDeleteRedisKeys, useFlushRedis } from '@hooks/useRedis';
import { useDebounce } from '@hooks/useDebounce';
import { RedisKeyItem } from '@types';
import { getErrorMessage } from '@utils/error';

export default function RedisPage() {
  const [patternInput, setPatternInput] = useState('*');
  const debouncedPattern = useDebounce(patternInput, 500);
  const [activePattern, setActivePattern] = useState('*');
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);

  useEffect(() => {
    setActivePattern(debouncedPattern.trim() || '*');
    setSelectedKeys([]);
  }, [debouncedPattern]);

  const { data: info, isLoading: isInfoLoading, refetch: refetchInfo } = useRedisInfo();
  const { data: keysData, isLoading: isKeysLoading, refetch: refetchKeys, isFetching: isKeysFetching } =
    useRedisKeys(activePattern, 200);

  const deleteKeysMutation = useDeleteRedisKeys();
  const flushMutation = useFlushRedis();

  const keyList: RedisKeyItem[] = useMemo(() => {
    if (!keysData) return [];
    const list: Array<string | RedisKeyItem> = Array.isArray(keysData)
      ? keysData
      : Array.isArray((keysData as unknown as { keys?: Array<string | RedisKeyItem> })?.keys)
        ? (keysData as unknown as { keys: Array<string | RedisKeyItem> }).keys
        : [];
    return list.map((item) => (typeof item === 'string' ? { key: item } : item));
  }, [keysData]);

  const handleSearch = () => {
    setActivePattern(patternInput.trim() || '*');
    setSelectedKeys([]);
  };

  const handleDeleteSelected = async () => {
    if (selectedKeys.length === 0) return;
    try {
      await deleteKeysMutation.mutateAsync(selectedKeys as string[]);
      message.success(`Đã xóa ${selectedKeys.length} key được chọn!`);
      setSelectedKeys([]);
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi khi xóa key'));
    }
  };

  const handleFlush = async () => {
    try {
      await flushMutation.mutateAsync();
      message.success('Đã xóa sạch toàn bộ Redis cache!');
      setSelectedKeys([]);
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi khi xóa toàn bộ cache'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <DatabaseOutlined className="text-violet-400" />
            <span>Quản lý Redis Cache</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">Giám sát bộ nhớ đệm và quản lý cache hệ thống</p>
        </div>
        <Space>
          <Button
            icon={<ReloadOutlined spin={isKeysFetching} />}
            onClick={() => {
              refetchInfo();
              refetchKeys();
            }}
            className="border-violet-500/30 text-slate-300 hover:text-white"
          >
            Làm mới
          </Button>
          <Popconfirm
            title="Xóa toàn bộ Redis Cache?"
            description="Thao tác này sẽ xóa tất cả cache trong hệ thống (FLUSHDB)!"
            onConfirm={handleFlush}
            okText="Xóa sạch"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button danger icon={<ClearOutlined />} loading={flushMutation.isPending}>
              Xóa sạch Cache (FLUSH)
            </Button>
          </Popconfirm>
        </Space>
      </div>

      {/* Info Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-panel border-0 shadow-none">
          <div className="text-xs text-violet-300/70 font-semibold uppercase">Bộ nhớ sử dụng</div>
          <div className="text-2xl font-black text-white mt-2">
            {isInfoLoading ? (
              <div className="h-8 w-20 rounded-lg bg-violet-500/15 animate-pulse" />
            ) : (
              info?.used_memory_human || '0B'
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isInfoLoading ? '—' : `Redis v${info?.redis_version || '7'}`}
          </div>
        </Card>
        <Card className="glass-panel border-0 shadow-none">
          <div className="text-xs text-fuchsia-400/80 font-semibold uppercase">Tổng số Key (DB Size)</div>
          <div className="text-2xl font-black text-fuchsia-300 mt-2">
            {isInfoLoading ? (
              <div className="h-8 w-16 rounded-lg bg-fuchsia-500/15 animate-pulse" />
            ) : (
              info?.db_size ?? keyList.length
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Key hiện có trong CSDL</div>
        </Card>
        <Card className="glass-panel border-0 shadow-none">
          <div className="text-xs text-cyan-400/80 font-semibold uppercase">Tỷ lệ Trúng Cache</div>
          <div className="text-2xl font-black text-cyan-400 mt-2">
            {isInfoLoading ? (
              <div className="h-8 w-16 rounded-lg bg-cyan-500/15 animate-pulse" />
            ) : info?.hit_rate !== undefined ? (
              `${info.hit_rate}%`
            ) : (
              '—'
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isInfoLoading
              ? '—'
              : `Hits: ${info?.keyspace_hits || 0} | Misses: ${info?.keyspace_misses || 0}`}
          </div>
        </Card>
        <Card className="glass-panel border-0 shadow-none">
          <div className="text-xs text-emerald-400/80 font-semibold uppercase">Thời gian chạy (Uptime)</div>
          <div className="text-2xl font-black text-emerald-400 mt-2">
            {isInfoLoading ? (
              <div className="h-8 w-24 rounded-lg bg-emerald-500/15 animate-pulse" />
            ) : info?.uptime_seconds ? (
              info.uptime_seconds > 86400
                ? `${Math.floor(info.uptime_seconds / 86400)} ngày`
                : `${Math.floor(info.uptime_seconds / 60)} phút`
            ) : (
              'Đang hoạt động'
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isInfoLoading ? 'Đang kiểm tra...' : info?.connected ? 'Đã kết nối' : 'Mất kết nối'}
          </div>
        </Card>
      </div>

      {/* Keys Explorer */}
      <Card className="glass-panel border-0 shadow-none space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 max-w-md w-full">
            <Input
              placeholder="Nhập pattern tìm key (VD: crawler:*, movies:*, *)..."
              value={patternInput}
              onChange={(e) => setPatternInput(e.target.value)}
              onPressEnter={handleSearch}
              prefix={<SearchOutlined className="text-violet-400" />}
            />
            <Button type="primary" onClick={handleSearch} className="bg-violet-600">
              Tìm key
            </Button>
          </div>
          {selectedKeys.length > 0 && (
            <Popconfirm
              title={`Xóa ${selectedKeys.length} key đã chọn?`}
              onConfirm={handleDeleteSelected}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Button danger icon={<DeleteOutlined />} loading={deleteKeysMutation.isPending}>
                Xóa {selectedKeys.length} key đã chọn
              </Button>
            </Popconfirm>
          )}
        </div>

        <Table<RedisKeyItem>
          rowKey="key"
          dataSource={keyList}
          loading={isKeysLoading}
          rowSelection={{
            selectedRowKeys: selectedKeys,
            onChange: (newSelected) => setSelectedKeys(newSelected),
          }}
          pagination={{ pageSize: 20 }}
          columns={[
            {
              title: 'Key Name',
              dataIndex: 'key',
              key: 'key',
              render: (key: string) => (
                <div className="font-mono text-sm text-violet-200 break-all">{key}</div>
              ),
            },
            {
              title: 'Loại',
              dataIndex: 'type',
              key: 'type',
              width: 120,
              render: (type?: string) => <Tag color="purple">{type || 'string'}</Tag>,
            },
            {
              title: 'TTL',
              dataIndex: 'ttl',
              key: 'ttl',
              width: 120,
              render: (ttl?: number) => (
                <span className="text-xs text-slate-300">
                  {ttl === undefined || ttl === -1 ? 'Vô hạn' : `${ttl}s`}
                </span>
              ),
            },
            {
              title: 'Thao tác',
              key: 'act',
              width: 80,
              render: (_: unknown, record: RedisKeyItem) => (
                <Popconfirm
                  title="Xóa key này?"
                  onConfirm={async () => {
                    await deleteKeysMutation.mutateAsync([record.key]);
                    message.success('Đã xóa key!');
                  }}
                  okText="Xóa"
                  cancelText="Hủy"
                >
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
