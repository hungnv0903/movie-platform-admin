import React, { useState } from 'react';
import { getErrorMessage } from '@utils/error';
import { Link } from 'react-router-dom';
import { Card, Table, Tag, Button, Space, Select, Popconfirm, message, Image } from 'antd';
import {
  WarningOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  ReloadOutlined,
  ExportOutlined,
  LinkOutlined,
} from '@ant-design/icons';
import { useFilmReports, useUpdateFilmReportStatus, useDeleteFilmReport } from '@hooks/useFilmReports';
import { exportReportsToExcel } from '@utils/exportExcel';
import { FilmReport } from '@types';

const ISSUE_LABELS: Record<string, { label: string; color: string }> = {
  link_die: { label: 'Hỏng link / Không xem được', color: 'red' },
  broken_link: { label: 'Hỏng link / Không xem được', color: 'red' },
  sai_tap: { label: 'Sai tập / Trùng tập', color: 'purple' },
  wrong_episode: { label: 'Sai tập / Trùng tập', color: 'purple' },
  sai_phu_de: { label: 'Lỗi phụ đề / Thuyết minh', color: 'volcano' },
  subtitle_issue: { label: 'Lỗi phụ đề / Thuyết minh', color: 'volcano' },
  sai_phim: { label: 'Sai phim / Lệch nội dung', color: 'magenta' },
  audio_issue: { label: 'Lỗi âm thanh', color: 'orange' },
  poor_quality: { label: 'Chất lượng kém', color: 'blue' },
  khac: { label: 'Khác', color: 'default' },
  other: { label: 'Khác', color: 'default' },
};

export default function ReportsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);

  const { data, isLoading, refetch, isFetching } = useFilmReports(statusFilter, page, pageSize);
  const updateStatusMutation = useUpdateFilmReportStatus();
  const deleteMutation = useDeleteFilmReport();

  const reports = data?.items || [];
  const total = data?.total || 0;

  const handleUpdateStatus = async (id: string, newStatus: 'pending' | 'resolved' | 'ignored') => {
    try {
      await updateStatusMutation.mutateAsync({ id, status: newStatus });
      message.success('Đã cập nhật trạng thái báo cáo!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Có lỗi xảy ra!'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      message.success('Đã xóa báo cáo!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa'));
    }
  };

  const handleExportExcel = () => {
    if (reports.length === 0) {
      message.warning('Không có dữ liệu báo cáo để xuất!');
      return;
    }
    exportReportsToExcel(reports, `techfilm_bao_cao_loi_${Date.now()}.xlsx`);
    message.success(`Đã xuất ${reports.length} báo cáo ra file Excel!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <WarningOutlined className="text-rose-400" />
            <span>Báo cáo sự cố từ Người dùng</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">Tổng số {total} báo cáo lỗi phim & tập phim</p>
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
            icon={<ExportOutlined />}
            onClick={handleExportExcel}
            className="border-violet-500/30 text-slate-300 hover:text-white"
          >
            Xuất Excel
          </Button>
        </Space>
      </div>

      <Card className="glass-panel border-0 shadow-none">
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-300 font-medium">Lọc theo trạng thái:</span>
          <Select
            value={statusFilter || 'all'}
            onChange={(val) => {
              setStatusFilter(val === 'all' ? undefined : val);
              setPage(1);
            }}
            className="w-48"
            options={[
              { value: 'all', label: 'Tất cả trạng thái' },
              { value: 'pending', label: 'Chờ xử lý (Pending)' },
              { value: 'resolved', label: 'Đã giải quyết (Resolved)' },
              { value: 'ignored', label: 'Bỏ qua (Ignored)' },
            ]}
          />
        </div>
      </Card>

      <Card className="glass-panel border-0 shadow-none">
        <Table<FilmReport>
          rowKey="_id"
          dataSource={reports}
          loading={isLoading}
          pagination={{
            current: page,
            pageSize,
            total,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          scroll={{ x: 800 }}
          columns={[
            {
              title: 'Phim',
              key: 'film',
              render: (_: unknown, record: FilmReport) => {
                const movie = typeof record.movie_id === 'object' ? record.movie_id : null;
                const movieName = movie?.name || record.movie_slug || 'Phim';
                const poster = movie?.poster_url || movie?.thumb_url;
                return (
                  <div className="flex items-center gap-3">
                    {poster && (
                      <Image
                        src={poster}
                        width={40}
                        height={55}
                        className="rounded object-cover"
                        fallback="https://placehold.co/40x55/1a102f/a855f7?text=Movie"
                      />
                    )}
                    <div>
                      <div className="font-semibold text-white">{movieName}</div>
                      {record.episode_slug && (
                        <div className="text-xs text-violet-300/80 font-mono">Tập: {record.episode_slug}</div>
                      )}
                      {(movie?.slug || record.movie_slug) && (
                        <Link
                          to={`/films?keyword=${encodeURIComponent(movie?.slug || record.movie_slug || '')}`}
                          className="text-[11px] text-violet-400 hover:text-violet-200 inline-flex items-center gap-1 mt-0.5"
                        >
                          <LinkOutlined />
                          <span>Mở trong Quản lý Phim</span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              },
            },
            {
              title: 'Loại sự cố',
              dataIndex: 'issue_type',
              key: 'issue_type',
              render: (type: string) => {
                const meta = ISSUE_LABELS[type] || { label: type, color: 'default' };
                return <Tag color={meta.color}>{meta.label}</Tag>;
              },
            },
            {
              title: 'Mô tả chi tiết',
              dataIndex: 'description',
              key: 'description',
              render: (desc: string) => (
                <span className="text-xs text-slate-300 max-w-xs block line-clamp-2">{desc || 'Không có mô tả'}</span>
              ),
            },
            {
              title: 'Trạng thái',
              key: 'status',
              render: (_: unknown, record: FilmReport) => {
                if (record.status === 'resolved') return <Tag color="green">Đã sửa</Tag>;
                if (record.status === 'ignored') return <Tag color="default">Bỏ qua</Tag>;
                return <Tag color="gold">Chờ xử lý</Tag>;
              },
            },
            {
              title: 'Thời gian',
              dataIndex: 'createdAt',
              key: 'createdAt',
              render: (v: string) => (v ? new Date(v).toLocaleString('vi-VN') : '-'),
            },
            {
              title: 'Thao tác',
              key: 'actions',
              width: 180,
              render: (_: unknown, record: FilmReport) => (
                <Space>
                  {record.status !== 'resolved' && (
                    <Button
                      type="link"
                      size="small"
                      icon={<CheckCircleOutlined />}
                      onClick={() => handleUpdateStatus(record._id, 'resolved')}
                      className="text-emerald-400 p-0"
                    >
                      Đã sửa
                    </Button>
                  )}
                  {record.status !== 'ignored' && (
                    <Button
                      type="link"
                      size="small"
                      icon={<CloseCircleOutlined />}
                      onClick={() => handleUpdateStatus(record._id, 'ignored')}
                      className="text-slate-400 p-0"
                    >
                      Bỏ qua
                    </Button>
                  )}
                  <Popconfirm title="Xóa báo cáo này?" onConfirm={() => handleDelete(record._id)} okText="Xóa" cancelText="Hủy">
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
