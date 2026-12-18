import * as XLSX from 'xlsx';
import { Movie, Actor, User, FilmReport } from '@types';

function writeExcelSheet(
  data: Record<string, unknown>[],
  sheetName: string,
  fileName: string
) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const maxWidth: number[] = data.reduce((w: number[], r) => {
    return Object.keys(r).map((key, i) => {
      const val = String(r[key] ?? '');
      return Math.max(w[i] || 10, val.length + 3, key.length + 3);
    });
  }, []);

  worksheet['!cols'] = maxWidth.map((width: number) => ({ width: Math.min(width, 60) }));

  XLSX.writeFile(workbook, fileName);
}

export function exportMoviesToExcel(movies: Movie[], fileName = 'danh_sach_phim.xlsx') {
  const data = movies.map((m, index) => ({
    STT: index + 1,
    'Tên phim': m.name,
    'Tên gốc': m.origin_name || '',
    Slug: m.slug,
    'Loại phim': m.type || '',
    'Trạng thái': m.status || '',
    'Năm phát hành': m.year || '',
    'Thời lượng': m.time || '',
    'Tập hiện tại': m.episode_current || '',
    'Tổng tập': m.episode_total || '',
    'Chất lượng': m.quality || '',
    'Ngôn ngữ': m.lang || '',
    'Lượt xem': m.view || 0,
    'Thể loại': m.category?.map((c) => (typeof c === 'string' ? c : c.name)).join(', ') || '',
    'Quốc gia': m.country?.map((c) => (typeof c === 'string' ? c : c.name)).join(', ') || '',
    'Công khai': m.is_public ? 'Có' : 'Không',
    'Ngày tạo': m.createdAt ? new Date(m.createdAt).toLocaleDateString('vi-VN') : '',
  }));

  writeExcelSheet(data, 'Phim', fileName);
}

export function exportActorsToExcel(actors: Actor[], fileName = 'danh_sach_dien_vien.xlsx') {
  const data = actors.map((a, index) => ({
    STT: index + 1,
    'Tên diễn viên': a.name,
    Slug: a.slug || '',
    'Ngày sinh': a.birth_date || '',
    'Quốc tịch': a.nationality || '',
    'Tiểu sử': a.bio || '',
    'Ảnh đại diện': a.avatar || '',
    'Trạng thái': a.is_public !== false ? 'Công khai' : 'Ẩn',
    'Ngày tạo': a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : '',
  }));

  writeExcelSheet(data, 'Diễn viên', fileName);
}

export function exportUsersToExcel(users: User[], fileName = 'danh_sach_nguoi_dung.xlsx') {
  const data = users.map((u, index) => ({
    STT: index + 1,
    Username: u.username,
    'Họ và tên': u.name || '',
    Email: u.email,
    'Vai trò': u.role === 'admin' ? 'Quản trị viên' : 'Người dùng',
    'Trạng thái': u.is_active !== false ? 'Hoạt động' : 'Khóa',
    'Ngày tạo': u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '',
  }));

  writeExcelSheet(data, 'Người dùng', fileName);
}

export function exportReportsToExcel(reports: FilmReport[], fileName = 'danh_sach_bao_cao.xlsx') {
  const data = reports.map((r, index) => {
    const movie = typeof r.movie_id === 'object' ? r.movie_id : null;
    return {
      STT: index + 1,
      'Tên phim': movie?.name || r.movie_slug || '',
      Slug: movie?.slug || r.movie_slug || '',
      'Tập phim': r.episode_slug || '',
      'Loại sự cố': r.issue_type,
      'Mô tả': r.description || '',
      'Trạng thái':
        r.status === 'resolved'
          ? 'Đã xử lý'
          : r.status === 'ignored'
            ? 'Bỏ qua'
            : 'Chờ xử lý',
      'Ngày báo cáo': r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '',
    };
  });

  writeExcelSheet(data, 'Báo cáo lỗi', fileName);
}
