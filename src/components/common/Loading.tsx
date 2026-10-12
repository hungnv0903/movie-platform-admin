import React from 'react';
import { Spin } from 'antd';
export default function Loading() {
  return <div className="min-h-[60vh] flex items-center justify-center"><Spin size="large" className="text-violet-400" /><span className="ml-3 text-violet-300 font-bold">Đang tải...</span></div>;
}
