import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Card, Spin } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useFilm } from '@hooks/useFilms';
import MovieDrawer from './MovieDrawer';

export default function FilmFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: movie, isLoading } = useFilm(id || '');

  if (id && isLoading) {
    return (
      <div className="flex items-center justify-center p-20">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/films')}
          className="border-violet-500/30 text-slate-300 hover:text-white"
        >
          Quay lại danh sách
        </Button>
        <h1 className="text-2xl font-bold text-white">
          {id ? `Chỉnh sửa: ${movie?.name || 'Phim'}` : 'Thêm phim mới'}
        </h1>
      </div>

      <MovieDrawer
        open={true}
        movie={id ? movie : null}
        onClose={() => navigate('/films')}
        onSuccess={() => navigate('/films')}
      />
    </div>
  );
}

