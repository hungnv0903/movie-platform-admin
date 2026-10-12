import * as XLSX from 'xlsx';
import { Movie, Actor } from '@types';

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
    'Thể loại': m.category?.map((c: any) => c.name || c).join(', ') || '',
    'Quốc gia': m.country?.map((c: any) => c.name || c).join(', ') || '',
    'Công khai': m.is_public ? 'Có' : 'Không',
    'Ngày tạo': m.createdAt ? new Date(m.createdAt).toLocaleDateString('vi-VN') : '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Phim');

  // Auto-fit column widths
  const max_width = data.reduce((w, r) => {
    return Object.keys(r).map((key, i) => {
      const val = String((r as any)[key] || '');
      return Math.max(w[i] || 10, val.length + 3, key.length + 3);
    });
  }, [] as number[]);

  worksheet['!cols'] = max_width.map((width) => ({ width }));

  XLSX.writeFile(workbook, fileName);
}

export function exportActorsToExcel(actors: Actor[], fileName = 'danh_sach_dien_vien.xlsx') {
  const data = actors.map((a, index) => ({
    STT: index + 1,
    'Tên diễn viên': a.name,
    Slug: a.slug || '',
    'Quốc tịch': a.nationality || '',
    'Tiểu sử': a.bio || '',
    'Ảnh đại diện': a.avatar || '',
    'Trạng thái': a.is_public !== false ? 'Công khai' : 'Ẩn',
    'Ngày tạo': a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Diễn viên');

  const max_width = data.reduce((w, r) => {
    return Object.keys(r).map((key, i) => {
      const val = String((r as any)[key] || '');
      return Math.max(w[i] || 10, val.length + 3, key.length + 3);
    });
  }, [] as number[]);

  worksheet['!cols'] = max_width.map((width) => ({ width }));

  XLSX.writeFile(workbook, fileName);
}

