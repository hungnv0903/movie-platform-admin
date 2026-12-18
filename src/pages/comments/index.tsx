import React, { useState, useEffect } from 'react';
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
  Avatar,
  Image,
  Rate,
  Switch,
  Tooltip,
} from 'antd';
import {
  MessageOutlined,
  StarOutlined,
  SearchOutlined,
  DeleteOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  StopOutlined,
  LinkOutlined,
  LikeOutlined,
} from '@ant-design/icons';
import { MessageSquare, Star } from 'lucide-react';
import {
  useComments,
  useUpdateCommentStatus,
  useDeleteComment,
  useRatings,
  useDeleteRating,
} from '@hooks/useComments';
import { useDebounce } from '@hooks/useDebounce';
import { Comment, RatingItem } from '@types';

const FRONTEND_URL =
  (import.meta as { env?: { VITE_FRONTEND_URL?: string } }).env?.VITE_FRONTEND_URL ||
  'http://localhost:3005';

export default function CommentsPage() {
  const [activeTab, setActiveTab] = useState<'comments' | 'ratings'>('comments');

  // Comments state
  const [commentPage, setCommentPage] = useState(1);
  const [commentPageSize, setCommentPageSize] = useState(20);
  const [commentSearch, setCommentSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const debouncedSearch = useDebounce(commentSearch, 400);

  // Ratings state
  const [ratingPage, setRatingPage] = useState(1);
  const [ratingPageSize, setRatingPageSize] = useState(20);

  useEffect(() => {
    setCommentPage(1);
  }, [debouncedSearch, statusFilter]);

  const approvedParam =
    statusFilter === 'approved' ? true : statusFilter === 'hidden' ? false : undefined;

  const {
    data: commentsData,
    isLoading: isCommentsLoading,
    refetch: refetchComments,
    isFetching: isCommentsFetching,
  } = useComments({
    page: commentPage,
    limit: commentPageSize,
    search: debouncedSearch,
    is_approved: approvedParam,
  });

  const {
    data: ratingsData,
    isLoading: isRatingsLoading,
    refetch: refetchRatings,
    isFetching: isRatingsFetching,
  } = useRatings(ratingPage, ratingPageSize);

  const updateStatusMutation = useUpdateCommentStatus();
  const deleteCommentMutation = useDeleteComment();
  const deleteRatingMutation = useDeleteRating();

  const comments = commentsData?.items || [];
  const commentTotal = commentsData?.total || 0;

  const ratings = ratingsData?.items || [];
  const ratingTotal = ratingsData?.total || 0;

  const handleToggleStatus = async (comment: Comment) => {
    try {
      const nextStatus = !comment.is_approved;
      await updateStatusMutation.mutateAsync({ id: comment._id, is_approved: nextStatus });
      message.success(nextStatus ? 'Đã duyệt bình luận hiển thị!' : 'Đã ẩn bình luận!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể cập nhật trạng thái'));
    }
  };

  const handleDeleteComment = async (id: string) => {
    try {
      await deleteCommentMutation.mutateAsync(id);
      message.success('Đã xóa bình luận thành công!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa bình luận'));
    }
  };

  const handleDeleteRating = async (id: string) => {
    try {
      await deleteRatingMutation.mutateAsync(id);
      message.success('Đã xóa đánh giá thành công!');
    } catch (err: unknown) {
      message.error(getErrorMessage(err, 'Không thể xóa đánh giá'));
    }
  };

  const isFetchingCurrent = activeTab === 'comments' ? isCommentsFetching : isRatingsFetching;
  const refetchCurrent = () => {
    if (activeTab === 'comments') refetchComments();
    else refetchRatings();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <MessageSquare className="w-7 h-7 text-violet-400" />
            <span>Quản lý Bình luận & Đánh giá</span>
          </h1>
          <p className="text-xs text-violet-300/60 mt-0.5">
            Kiểm duyệt nội dung trao đổi cộng đồng, xử lý phản hồi độc hại và đánh giá sao
          </p>
        </div>
        <Button
          icon={<ReloadOutlined spin={isFetchingCurrent} />}
          onClick={refetchCurrent}
          className="border-violet-500/30 text-slate-300 hover:text-white"
        >
          Làm mới
        </Button>
      </div>

      {/* Tabs */}
      <Card className="glass-panel border-0 shadow-none">
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'comments' | 'ratings')}
          items={[
            {
              key: 'comments',
              label: (
                <span className="flex items-center gap-2">
                  <MessageOutlined />
                  <span>Bình luận phim ({commentTotal})</span>
                </span>
              ),
              children: (
                <div className="space-y-4 pt-2">
                  {/* Filters */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-violet-950/20 p-3 rounded-xl border border-violet-500/10">
                    <div className="flex flex-wrap items-center gap-3">
                      <Input
                        placeholder="Tìm kiếm nội dung bình luận..."
                        prefix={<SearchOutlined className="text-violet-400" />}
                        value={commentSearch}
                        onChange={(e) => setCommentSearch(e.target.value)}
                        allowClear
                        className="w-72"
                      />
                      <Select
                        value={statusFilter}
                        onChange={(val) => setStatusFilter(val)}
                        className="w-48"
                        options={[
                          { value: 'all', label: 'Tất cả trạng thái' },
                          { value: 'approved', label: 'Đã duyệt (Hiển thị)' },
                          { value: 'hidden', label: 'Bị ẩn (Chờ duyệt)' },
                        ]}
                      />
                    </div>
                    <span className="text-xs text-violet-300/70">
                      Hiển thị {comments.length} trên tổng số {commentTotal} bình luận
                    </span>
                  </div>

                  {/* Comments Table */}
                  <Table<Comment>
                    rowKey="_id"
                    dataSource={comments}
                    loading={isCommentsLoading}
                    pagination={{
                      current: commentPage,
                      pageSize: commentPageSize,
                      total: commentTotal,
                      showSizeChanger: true,
                      pageSizeOptions: ['10', '20', '50'],
                      onChange: (p, ps) => {
                        setCommentPage(p);
                        setCommentPageSize(ps);
                      },
                    }}
                    scroll={{ x: 1000 }}
                    columns={[
                      {
                        title: 'Người dùng',
                        key: 'user',
                        width: 220,
                        render: (_: unknown, record: Comment) => {
                          const user = record.user_id;
                          return (
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={user?.avatar}
                                className="bg-violet-600 border border-violet-400/30"
                              >
                                {user?.username?.charAt(0).toUpperCase() || 'U'}
                              </Avatar>
                              <div className="overflow-hidden">
                                <div className="font-semibold text-white truncate text-sm">
                                  {user?.name || user?.username || 'Ẩn danh'}
                                </div>
                                <div className="text-xs text-violet-300/60 truncate">
                                  {user?.email || `@${user?.username || ''}`}
                                </div>
                              </div>
                            </div>
                          );
                        },
                      },
                      {
                        title: 'Phim',
                        key: 'movie',
                        width: 220,
                        render: (_: unknown, record: Comment) => {
                          const movie = typeof record.movie_id === 'object' ? record.movie_id : null;
                          const movieName = movie?.name || record.movie_slug || 'Phim';
                          const poster = movie?.poster_url || movie?.thumb_url;
                          const slug = movie?.slug || record.movie_slug;
                          return (
                            <div className="flex items-center gap-2.5">
                              {poster && (
                                <Image
                                  src={poster}
                                  width={36}
                                  height={48}
                                  className="rounded object-cover"
                                  fallback="https://placehold.co/36x48/1a102f/a855f7?text=Phim"
                                />
                              )}
                              <div className="overflow-hidden">
                                <div className="font-medium text-white truncate text-xs" title={movieName}>
                                  {movieName}
                                </div>
                                <a
                                  href={`${FRONTEND_URL}/phim/${slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11px] text-violet-400 hover:text-violet-200 flex items-center gap-1 mt-0.5"
                                >
                                  <span>Xem trang phim</span>
                                  <LinkOutlined className="text-[10px]" />
                                </a>
                              </div>
                            </div>
                          );
                        },
                      },
                      {
                        title: 'Nội dung bình luận',
                        key: 'content',
                        render: (_: unknown, record: Comment) => {
                          return (
                            <div className="space-y-1.5 py-1">
                              <div className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap max-w-lg break-words">
                                {record.content}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-violet-300/70">
                                {record.rating && (
                                  <Tag color="gold" className="flex items-center gap-1 border-0">
                                    <StarOutlined />
                                    <span>{record.rating}/10</span>
                                  </Tag>
                                )}
                                <span className="flex items-center gap-1 text-slate-400">
                                  <LikeOutlined />
                                  <span>{record.up_votes || 0} lượt thích</span>
                                </span>
                              </div>
                            </div>
                          );
                        },
                      },
                      {
                        title: 'Trạng thái',
                        key: 'status',
                        width: 140,
                        render: (_: unknown, record: Comment) => (
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={record.is_approved !== false}
                              onChange={() => handleToggleStatus(record)}
                              size="small"
                              className={record.is_approved !== false ? 'bg-emerald-500' : 'bg-slate-700'}
                            />
                            <Tag color={record.is_approved !== false ? 'green' : 'red'}>
                              {record.is_approved !== false ? 'Hiển thị' : 'Đang ẩn'}
                            </Tag>
                          </div>
                        ),
                      },
                      {
                        title: 'Ngày đăng',
                        dataIndex: 'createdAt',
                        key: 'createdAt',
                        width: 140,
                        render: (v: string) => (
                          <span className="text-xs text-slate-400">
                            {v ? new Date(v).toLocaleString('vi-VN') : '-'}
                          </span>
                        ),
                      },
                      {
                        title: 'Thao tác',
                        key: 'actions',
                        width: 110,
                        render: (_: unknown, record: Comment) => (
                          <Space>
                            <Tooltip title={record.is_approved !== false ? 'Ẩn bình luận' : 'Duyệt hiển thị'}>
                              <Button
                                type="text"
                                size="small"
                                icon={
                                  record.is_approved !== false ? (
                                    <StopOutlined className="text-amber-400" />
                                  ) : (
                                    <CheckCircleOutlined className="text-emerald-400" />
                                  )
                                }
                                onClick={() => handleToggleStatus(record)}
                              />
                            </Tooltip>
                            <Popconfirm
                              title="Xóa vĩnh viễn bình luận này?"
                              description="Thao tác này không thể hoàn tác."
                              onConfirm={() => handleDeleteComment(record._id)}
                              okText="Xóa"
                              cancelText="Hủy"
                              okButtonProps={{ danger: true }}
                            >
                              <Button
                                type="text"
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                              />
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
              key: 'ratings',
              label: (
                <span className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-400" />
                  <span>Đánh giá sao ({ratingTotal})</span>
                </span>
              ),
              children: (
                <div className="space-y-4 pt-2">
                  <Table<RatingItem>
                    rowKey="_id"
                    dataSource={ratings}
                    loading={isRatingsLoading}
                    pagination={{
                      current: ratingPage,
                      pageSize: ratingPageSize,
                      total: ratingTotal,
                      showSizeChanger: true,
                      pageSizeOptions: ['10', '20', '50'],
                      onChange: (p, ps) => {
                        setRatingPage(p);
                        setRatingPageSize(ps);
                      },
                    }}
                    scroll={{ x: 800 }}
                    columns={[
                      {
                        title: 'Người đánh giá',
                        key: 'user',
                        width: 220,
                        render: (_: unknown, record: RatingItem) => {
                          const user = record.user_id;
                          return (
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={user?.avatar}
                                className="bg-amber-600 border border-amber-400/30"
                              >
                                {user?.username?.charAt(0).toUpperCase() || 'U'}
                              </Avatar>
                              <div className="overflow-hidden">
                                <div className="font-semibold text-white truncate text-sm">
                                  {user?.name || user?.username || 'Ẩn danh'}
                                </div>
                                <div className="text-xs text-violet-300/60 truncate">
                                  {user?.email || `@${user?.username || ''}`}
                                </div>
                              </div>
                            </div>
                          );
                        },
                      },
                      {
                        title: 'Bộ phim',
                        key: 'movie',
                        width: 220,
                        render: (_: unknown, record: RatingItem) => {
                          const movie = typeof record.movie_id === 'object' ? record.movie_id : null;
                          const movieName = movie?.name || 'Phim';
                          const poster = movie?.poster_url || movie?.thumb_url;
                          const slug = movie?.slug;
                          return (
                            <div className="flex items-center gap-2.5">
                              {poster && (
                                <Image
                                  src={poster}
                                  width={36}
                                  height={48}
                                  className="rounded object-cover"
                                  fallback="https://placehold.co/36x48/1a102f/a855f7?text=Phim"
                                />
                              )}
                              <div className="overflow-hidden">
                                <div className="font-medium text-white truncate text-xs" title={movieName}>
                                  {movieName}
                                </div>
                                {slug && (
                                  <a
                                    href={`${FRONTEND_URL}/phim/${slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[11px] text-violet-400 hover:text-violet-200 flex items-center gap-1 mt-0.5"
                                  >
                                    <span>Xem chi tiết</span>
                                    <LinkOutlined className="text-[10px]" />
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        },
                      },
                      {
                        title: 'Điểm đánh giá',
                        key: 'score',
                        width: 180,
                        render: (_: unknown, record: RatingItem) => (
                          <div className="flex items-center gap-2">
                            <Tag color="gold" className="text-sm font-bold px-2 py-0.5 flex items-center gap-1">
                              <StarOutlined className="text-amber-400" />
                              <span>{record.score}/10</span>
                            </Tag>
                            <Rate
                              disabled
                              allowHalf
                              count={5}
                              value={record.score / 2}
                              className="text-amber-400 text-xs"
                            />
                          </div>
                        ),
                      },
                      {
                        title: 'Nhận xét kèm theo',
                        dataIndex: 'content',
                        key: 'content',
                        render: (text: string) => (
                          <span className="text-xs text-slate-300 italic">
                            {text ? `"${text}"` : 'Không có nhận xét'}
                          </span>
                        ),
                      },
                      {
                        title: 'Ngày tạo',
                        dataIndex: 'createdAt',
                        key: 'createdAt',
                        width: 140,
                        render: (v: string) => (
                          <span className="text-xs text-slate-400">
                            {v ? new Date(v).toLocaleString('vi-VN') : '-'}
                          </span>
                        ),
                      },
                      {
                        title: 'Thao tác',
                        key: 'actions',
                        width: 80,
                        render: (_: unknown, record: RatingItem) => (
                          <Popconfirm
                            title="Xóa đánh giá này?"
                            onConfirm={() => handleDeleteRating(record._id)}
                            okText="Xóa"
                            cancelText="Hủy"
                            okButtonProps={{ danger: true }}
                          >
                            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                          </Popconfirm>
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
    </div>
  );
}
