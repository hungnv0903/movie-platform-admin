import React, { useState } from 'react';
import { Button, Card, Input, Form, message } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@services/apiClient';
import { setUser } from '@store/authSlice';
import { getErrorMessage } from '@utils/error';
import { User } from '@types';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      const res = await apiClient.post<unknown, { user?: User; access_token?: string }>('/auth/login', values);
      if (!res?.user || res.user.role !== 'admin') {
        localStorage.removeItem('user');
        localStorage.removeItem('access_token');
        message.error('Tài khoản này không có quyền truy cập trang quản trị (yêu cầu quyền Admin).');
        return;
      }

      if (res.access_token) {
        localStorage.setItem('access_token', res.access_token);
      }
      dispatch(setUser(res.user));
      message.success('Đăng nhập thành công');
      navigate('/', { replace: true });
    } catch (e: unknown) {
      message.error(getErrorMessage(e, 'Sai email hoặc mật khẩu'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c0817] text-slate-200">
      <Card className="glass-panel w-full max-w-md shadow-glow-violet border-0 rounded-2xl p-8">
        <div className="mb-6 flex items-center gap-3">
          <img src="/favicon.svg" alt="BuPhim Admin" className="w-10 h-10 rounded-xl shadow-glow-violet" />
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight leading-none">BuPhim Admin</h1>
            <p className="text-xs text-violet-400/70 mt-1">Đăng nhập trang quản trị</p>
          </div>
        </div>
        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item name="email" rules={[{ required: true, message: 'Nhập email' }]}>
            <Input prefix={<UserOutlined />} placeholder="Email" className="h-10 bg-violet-900/20 border-violet-500/30 rounded-full px-4 focus:border-violet-400" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: 'Nhập mật khẩu' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu" className="h-10 bg-violet-900/20 border-violet-500/30 rounded-full px-4 focus:border-violet-400" />
          </Form.Item>
          <Button htmlType="submit" loading={loading} block className="h-10 bg-gradient-to-r from-violet-600 to-violet-400 text-white font-bold rounded-full hover:brightness-110 shadow-glow-violet">
            Đăng nhập
          </Button>
        </Form>
      </Card>
    </div>
  );
}
