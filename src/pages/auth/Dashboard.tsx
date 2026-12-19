import React from 'react';
import { Card, Button, Space, Tag } from 'antd';
import {
  Film,
  Users,
  Bot,
  AlertCircle,
  Eye,
  Activity,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useFilms } from '@hooks/useFilms';
import { useActors } from '@hooks/useActors';
import { useUsers } from '@hooks/useUsers';
import { useCategories } from '@hooks/useCategories';
import { useCountries } from '@hooks/useCountries';
import { useCrawlerDashboard } from '@hooks/useCrawler';
import { useFilmReports } from '@hooks/useFilmReports';

export default function Dashboard() {
  const { data: filmsData, isLoading: isFilmsLoading } = useFilms({ limit: 10 });
  const { data: actorsData, isLoading: isActorsLoading } = useActors(1, 1);
  const { data: usersData, isLoading: isUsersLoading } = useUsers(1, 1);
  const { data: categories = [], isLoading: isCategoriesLoading } = useCategories();
  const { data: countries = [], isLoading: isCountriesLoading } = useCountries();
  const { data: crawlDash, isLoading: isCrawlDashLoading } = useCrawlerDashboard();
  const { data: reportsData, isLoading: isReportsLoading } = useFilmReports('pending', 1, 1);

  const totalFilms = filmsData?.total || 0;
  const totalActors = actorsData?.total || 0;
  const totalUsers = usersData?.total || 0;
  const pendingReports = reportsData?.total || 0;

  // Chart 1: Phim mới cập nhật và lượt view thực tế
  const recentFilmsChart = (filmsData?.items || []).slice(0, 6).map((f) => ({
    name: f.name.length > 15 ? f.name.slice(0, 15) + '...' : f.name,
    view: f.view || 0,
  }));

  // Chart 2: Tỷ lệ Crawl
  const crawlStatsData = [
    { name: 'Thành công', value: crawlDash?.successful || 0 },
    { name: 'Thất bại', value: crawlDash?.failed || 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border-0 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <span>TechFilm Control Center</span>
            <Tag color="purple" className="font-semibold text-xs">v1.2 Online</Tag>
          </h1>
          <p className="text-sm text-violet-300/70 mt-1">
            Chào mừng trở lại! Hệ thống đang hoạt động và đồng bộ ổn định.
          </p>
        </div>
        <Space>
          <Link to="/crawler">
            <Button type="primary" icon={<Bot className="w-4 h-4 inline-block mr-1" />} className="bg-violet-600">
              Quản lý Crawler
            </Button>
          </Link>
          <Link to="/films/new">
            <Button className="border-violet-500/30 text-white hover:bg-violet-900/30">
              + Thêm Phim Mới
            </Button>
          </Link>
        </Space>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-panel border-0 shadow-none hover:border-violet-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs text-violet-300/70 font-bold uppercase tracking-wider">Tổng số phim</span>
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center">
              <Film className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isFilmsLoading ? (
              <div className="h-9 w-20 rounded-lg bg-violet-500/15 animate-pulse" />
            ) : (
              totalFilms.toLocaleString()
            )}
          </div>
          <div className="text-xs text-violet-400/80 mt-2 flex items-center gap-1">
            <span>Sẵn sàng phát trực tuyến</span>
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none hover:border-violet-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs text-pink-300/70 font-bold uppercase tracking-wider">Diễn viên</span>
            <div className="w-9 h-9 rounded-xl bg-pink-600/20 text-pink-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isActorsLoading ? (
              <div className="h-9 w-20 rounded-lg bg-pink-500/15 animate-pulse" />
            ) : (
              totalActors.toLocaleString()
            )}
          </div>
          <div className="text-xs text-pink-400/80 mt-2 flex items-center gap-1">
            <span>
              {isCategoriesLoading ? '—' : categories.length} thể loại •{' '}
              {isCountriesLoading ? '—' : countries.length} quốc gia
            </span>
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none hover:border-violet-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs text-cyan-300/70 font-bold uppercase tracking-wider">Thành viên</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3">
            {isUsersLoading ? (
              <div className="h-9 w-16 rounded-lg bg-cyan-500/15 animate-pulse" />
            ) : (
              totalUsers.toLocaleString()
            )}
          </div>
          <div className="text-xs text-cyan-400/80 mt-2">
            <span>Tài khoản đã đăng ký</span>
          </div>
        </Card>

        <Card className="glass-panel border-0 shadow-none hover:border-violet-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs text-rose-300/70 font-bold uppercase tracking-wider">Báo cáo chờ xử lý</span>
            <div className="w-9 h-9 rounded-xl bg-rose-600/20 text-rose-400 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-rose-400 mt-3">
            {isReportsLoading ? (
              <div className="h-9 w-14 rounded-lg bg-rose-500/15 animate-pulse" />
            ) : (
              pendingReports
            )}
          </div>
          <Link to="/film-reports" className="text-xs text-rose-300/80 mt-2 hover:underline inline-block">
            Xem danh sách báo cáo &rarr;
          </Link>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title={<span className="text-base text-white font-bold flex items-center gap-2"><Film className="w-4 h-4 text-violet-400" /> Lượt xem Phim mới cập nhật</span>}
          className="glass-panel border-0 shadow-none lg:col-span-2"
        >
          <div className="h-64 w-full">
            {isFilmsLoading ? (
              <div className="h-full w-full rounded-xl bg-violet-500/10 animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={recentFilmsChart}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#130d24', border: '1px solid rgba(139,92,246,0.3)', borderRadius: 8 }}
                    itemStyle={{ color: '#d8b4fe' }}
                  />
                  <Bar dataKey="view" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card
          title={<span className="text-base text-white font-bold flex items-center gap-2"><Bot className="w-4 h-4 text-cyan-400" /> Tỷ lệ Hoạt Động Crawler</span>}
          className="glass-panel border-0 shadow-none"
        >
          <div className="h-64 w-full flex items-center justify-center">
            {isCrawlDashLoading ? (
              <div className="h-40 w-40 rounded-full border-[14px] border-violet-500/15 animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={crawlStatsData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#f43f5e" />
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#130d24',
                      border: '1px solid rgba(139,92,246,0.3)',
                      borderRadius: 8,
                      color: '#ffffff',
                    }}
                    itemStyle={{ color: '#ffffff' }}
                    labelStyle={{ color: '#ffffff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex justify-center gap-6 text-xs text-slate-300 mt-2">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Thành công ({crawlDash?.successful || 0})</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span> Thất bại ({crawlDash?.failed || 0})</span>
          </div>
          {(crawlDash?.avgDurationMs !== undefined || crawlDash?.maxDurationMs !== undefined) && (
            <div className="flex justify-center gap-4 text-[11px] text-violet-300/80 mt-2 pt-2 border-t border-violet-500/10">
              {crawlDash?.avgDurationMs !== undefined && (
                <span>TB: <strong className="text-white">{(crawlDash.avgDurationMs / 1000).toFixed(2)}s</strong></span>
              )}
              {crawlDash?.maxDurationMs !== undefined && (
                <span>Max: <strong className="text-white">{(crawlDash.maxDurationMs / 1000).toFixed(2)}s</strong></span>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/films" className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10">
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2"><Film className="w-4 h-4 text-violet-400" /> Quản lý danh sách phim</span>
            <ArrowRight className="w-4 h-4 text-violet-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1">Thêm tập phim, link m3u8, cập nhật thông tin</p>
        </Link>
        <Link to="/crawler" className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10">
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2"><Bot className="w-4 h-4 text-cyan-400" /> Hệ thống Crawler</span>
            <ArrowRight className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1">Cào phim mới từ phimapi.com tự động</p>
        </Link>
        <Link to="/redis" className="glass-panel p-5 rounded-2xl block hover:bg-violet-900/20 transition-all border border-violet-500/10">
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-2"><Eye className="w-4 h-4 text-emerald-400" /> Giám sát Redis Cache</span>
            <ArrowRight className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xs text-slate-400 mt-1">Xóa cache, tối ưu tốc độ phản hồi API</p>
        </Link>
      </div>
    </div>
  );
}
