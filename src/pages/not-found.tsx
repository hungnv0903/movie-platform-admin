import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center text-center">
      <div>
        <h1 className="text-9xl font-black text-violet-900 mb-2">404</h1>
        <p className="text-xl text-violet-300 mb-4">Trang không tồn tại</p>
        <Link to="/" className="px-6 py-2 bg-violet-600 text-white rounded-full hover:bg-violet-500 transition">Quay về Dashboard</Link>
      </div>
    </div>
  );
}
