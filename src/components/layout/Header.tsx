import React from 'react';
import { Bell, LogOut, User as UserIcon } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { Modal, Dropdown, Badge, Tooltip } from 'antd';
import { RootState } from '@store';
import { logout } from '@store/authSlice';
import { apiClient } from '@services/apiClient';
import { useFilmReports } from '@hooks/useFilmReports';

const pathTitleMap: Record<string, { title: string; subtitle: string }> = {
  '/films/new': { title: 'Thêm phim mới', subtitle: 'Khởi tạo dữ liệu phim và nguồn phát' },
  '/films/edit': { title: 'Chỉnh sửa Phim', subtitle: 'Cập nhật thông tin và tập phim' },
  '/films': { title: 'Quản lý Phim', subtitle: 'Danh sách và thông tin phim' },
  '/sliders': { title: 'Quản lý Slider', subtitle: 'Cấu hình phim hiển thị trên slider trang chủ' },
  '/actors': { title: 'Quản lý Diễn viên', subtitle: 'Hồ sơ nghệ sĩ & diễn viên' },
  '/metadata/categories': { title: 'Thể loại Phim', subtitle: 'Danh mục phân loại phim' },
  '/metadata/countries': { title: 'Quốc gia', subtitle: 'Danh mục quốc gia sản xuất' },
  '/avatars': { title: 'Kho Avatar', subtitle: 'Bộ sưu tập ảnh đại diện hệ thống' },
  '/comments': { title: 'Bình luận & Đánh giá', subtitle: 'Kiểm duyệt bình luận và đánh giá sao' },
  '/crawler': { title: 'Hệ thống Crawl Phim', subtitle: 'Tự động thu thập phim từ KKPhim / Ophim' },
  '/film-reports': { title: 'Báo cáo lỗi Phim', subtitle: 'Xử lý phản ánh từ người dùng' },
  '/users': { title: 'Quản lý Người dùng', subtitle: 'Tài khoản & phân quyền hệ thống' },
  '/roles': { title: 'Phân quyền & Vai trò', subtitle: 'Quản lý RBAC và quyền truy cập' },
  '/redis': { title: 'Redis Cache & Memory', subtitle: 'Giám sát bộ nhớ đệm và hiệu năng' },
  '/analytics/views': { title: 'Báo cáo lượt xem', subtitle: 'Thống kê xu hướng lượt xem theo thời gian' },
  '/': { title: 'Dashboard', subtitle: 'Tổng quan hệ thống & thống kê' },
};

export default function Header() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useSelector((state: RootState) => state.auth.user);
  const { data: pendingReportsData } = useFilmReports('pending', 1, 1);
  const pendingCount = pendingReportsData?.total || 0;

  const matchedKey =
    Object.keys(pathTitleMap).find((k) =>
      k === '/' ? pathname === '/' : pathname === k || pathname.startsWith(k + '/')
    ) || '/';

  const currentInfo = pathTitleMap[matchedKey] || {
    title: 'Hệ thống Quản trị',
    subtitle: 'BuPhim Admin Panel',
  };

  const handleLogout = () => {
    Modal.confirm({
      title: 'Đăng xuất khỏi hệ thống?',
      content: 'Bạn có chắc chắn muốn đăng xuất tài khoản quản trị hiện tại không?',
      okText: 'Đăng xuất',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await apiClient.post('/auth/logout', {});
        } catch {
          // Best-effort server logout to clear httpOnly cookies
        } finally {
          dispatch(logout());
          navigate('/login', { replace: true });
        }
      },
    });
  };

  const userMenuItems = [
    {
      key: 'info',
      label: (
        <div className="py-1 px-2 border-b border-violet-500/10">
          <p className="font-semibold text-white text-sm">{user?.name || user?.username || 'Admin'}</p>
          <p className="text-xs text-violet-400">{user?.email || 'admin@buphim.vercel.app'}</p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-violet-600/30 text-violet-300 border border-violet-500/20">
            {user?.role?.toUpperCase() || 'ADMIN'}
          </span>
        </div>
      ),
    },
    {
      key: 'logout',
      danger: true,
      icon: <LogOut className="w-4 h-4" />,
      label: 'Đăng xuất',
      onClick: handleLogout,
    },
  ];

  return (
    <header className="h-16 bg-[#08060f]/90 backdrop-blur-xl border-b border-violet-500/15 flex items-center justify-between px-6 sticky top-0 z-30 shadow-[0_1px_30px_rgba(139,92,246,0.08)]">
      <div className="flex items-center gap-3">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight leading-none">
            {currentInfo.title}
          </h2>
          <p className="text-xs text-violet-400/60 font-medium hidden sm:block mt-1">
            {currentInfo.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Tooltip
          title={
            pendingCount > 0
              ? `${pendingCount} báo cáo lỗi phim chờ xử lý`
              : 'Không có báo cáo lỗi mới'
          }
        >
          <Badge count={pendingCount} size="small" overflowCount={99} offset={[-4, 4]}>
            <button
              type="button"
              onClick={() => navigate('/film-reports')}
              className="relative h-9 w-9 rounded-full bg-violet-900/20 border border-violet-500/20 flex items-center justify-center hover:bg-violet-900/40 transition-colors"
              aria-label="Báo cáo lỗi phim"
            >
              <Bell className="w-4 h-4 text-violet-300" />
            </button>
          </Badge>
        </Tooltip>

        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow trigger={['click']}>
          <div className="flex items-center gap-2.5 pl-3 border-l border-violet-500/20 cursor-pointer py-1 group">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center shadow-glow-violet text-white font-bold text-sm group-hover:ring-2 ring-violet-400 transition-all">
              {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="w-4 h-4" />}
            </div>
            <div className="hidden md:block leading-tight text-left">
              <div className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors">
                {user?.name || user?.username || 'Admin'}
              </div>
              <div className="text-[11px] text-violet-400/70">{user?.role || 'Administrator'}</div>
            </div>
          </div>
        </Dropdown>
      </div>
    </header>
  );
}

