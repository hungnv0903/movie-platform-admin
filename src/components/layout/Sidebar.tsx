import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Film,
  Users,
  Tags,
  Globe2,
  Bot,
  AlertCircle,
  Database,
  UserCog,
  Shield,
  MessageSquare,
  SlidersHorizontal,
  Image as ImageIcon,
} from 'lucide-react';

const menuGroups = [
  {
    title: 'Tổng quan',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Quản lý nội dung',
    items: [
      { to: '/films', label: 'Quản lý Phim', icon: Film },
      { to: '/sliders', label: 'Quản lý Slider', icon: SlidersHorizontal },
      { to: '/actors', label: 'Diễn viên', icon: Users },
      { to: '/metadata/categories', label: 'Thể loại', icon: Tags },
      { to: '/metadata/countries', label: 'Quốc gia', icon: Globe2 },
      { to: '/avatars', label: 'Kho Avatar', icon: ImageIcon },
    ],
  },
  {
    title: 'Tương tác & Cộng đồng',
    items: [
      { to: '/comments', label: 'Bình luận & Đánh giá', icon: MessageSquare },
      { to: '/film-reports', label: 'Báo cáo lỗi tập', icon: AlertCircle },
    ],
  },
  {
    title: 'Tự động hóa & Hệ thống',
    items: [
      { to: '/users', label: 'Người dùng', icon: UserCog },
      { to: '/roles', label: 'Phân quyền (RBAC)', icon: Shield },
      { to: '/crawler', label: 'Hệ thống Crawl', icon: Bot },
      { to: '/redis', label: 'Redis Cache', icon: Database },
    ],
  },
];

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="w-64 fixed left-0 top-0 h-full bg-[#08060f]/95 backdrop-blur-2xl border-r border-violet-500/15 z-40 flex flex-col py-6 px-4 shadow-[4px_0_30px_rgba(139,92,246,0.08)] overflow-y-auto">
      {/* Brand */}
      <Link
        to="/"
        title="Về trang Dashboard"
        className="mb-6 px-2 py-1.5 -mx-1 rounded-xl flex items-center gap-3 hover:bg-violet-900/20 transition-colors group"
      >
        <img
          src="/favicon.svg"
          alt="BuPhim"
          className="w-10 h-10 rounded-xl shadow-glow-violet shrink-0 transition-transform duration-150 group-hover:scale-105"
        />
        <div>
          <h1 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-200 via-fuchsia-200 to-violet-300 tracking-tight leading-none">
            BuPhim
          </h1>
          <p className="text-[11px] text-violet-400/60 font-medium tracking-wide mt-1">
            Admin Management
          </p>
        </div>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 space-y-6">
        {menuGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-violet-400/50 mb-2">
              {group.title}
            </div>
            {group.items.map(({ to, label, icon: Icon }) => {
              const active =
                to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(to + '/');
              return (
                <Link
                  key={to}
                  to={to}
                  className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors duration-150 ${
                    active
                      ? 'bg-gradient-to-r from-violet-600/30 to-fuchsia-600/20 text-white font-semibold border-violet-500/30 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                      : 'border-transparent text-slate-300 hover:text-white hover:bg-violet-900/20 hover:border-violet-500/20'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                      active ? 'text-violet-300' : 'text-violet-400/70 group-hover:text-violet-300'
                    }`}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-auto pt-4 border-t border-violet-500/15 text-[11px] text-violet-400/50 px-2 flex items-center justify-between">
        <span>BuPhim CMS v1.2</span>
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"></span>
      </div>
    </aside>
  );
}

