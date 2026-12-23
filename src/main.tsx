import '@ant-design/v5-patch-for-react-19';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider, theme } from 'antd';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import App from './App';
import { store } from '@store';
import { queryClient } from '@lib/queryClient';
import './index.css';

dayjs.locale('vi');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider
          locale={viVN}
          theme={{
            algorithm: theme.darkAlgorithm,
            token: {
              colorPrimary: '#8b5cf6',
              colorInfo: '#8b5cf6',
              colorSuccess: '#10b981',
              colorWarning: '#f59e0b',
              colorError: '#f43f5e',
              colorBgBase: '#08060f',
              colorBgContainer: '#120d24',
              colorBgElevated: '#1a102f',
              colorBgLayout: '#08060f',
              colorBorder: 'rgba(139, 92, 246, 0.2)',
              colorBorderSecondary: 'rgba(139, 92, 246, 0.1)',
              colorTextBase: '#f1f5f9',
              colorText: '#f1f5f9',
              colorTextSecondary: '#94a3b8',
              colorTextTertiary: '#64748b',
              colorTextQuaternary: '#475569',
              borderRadius: 8,
              fontFamily: "'Inter', sans-serif",
            },
            components: {
              Card: {
                colorBgContainer: 'rgba(18, 13, 36, 0.75)',
                colorBorderSecondary: 'rgba(139, 92, 246, 0.15)',
              },
              Table: {
                colorBgContainer: 'transparent',
                headerBg: '#191030',
                headerColor: '#d8b4fe',
                rowHoverBg: 'rgba(139, 92, 246, 0.12)',
                borderColor: 'rgba(139, 92, 246, 0.15)',
                colorText: '#f1f5f9',
                colorTextHeading: '#d8b4fe',
              },
              Modal: {
                contentBg: '#130d24',
                headerBg: '#130d24',
                colorText: '#f1f5f9',
                colorTextHeading: '#ffffff',
              },
              Drawer: {
                colorBgElevated: '#100a20',
                colorText: '#f1f5f9',
                colorTextHeading: '#ffffff',
              },
              Input: {
                colorBgContainer: '#160e2a',
                colorBorder: 'rgba(139, 92, 246, 0.25)',
                colorText: '#f1f5f9',
                colorTextPlaceholder: 'rgba(216, 180, 254, 0.4)',
                activeBorderColor: '#a855f7',
                hoverBorderColor: '#8b5cf6',
              },
              Select: {
                colorBgContainer: '#160e2a',
                colorBgElevated: '#1a102f',
                colorBorder: 'rgba(139, 92, 246, 0.25)',
                colorText: '#f1f5f9',
                colorTextPlaceholder: 'rgba(216, 180, 254, 0.4)',
              },
              DatePicker: {
                colorBgContainer: '#160e2a',
                colorBgElevated: '#1a102f',
                colorBorder: 'rgba(139, 92, 246, 0.25)',
                colorText: '#f1f5f9',
                colorTextPlaceholder: 'rgba(216, 180, 254, 0.4)',
                activeBorderColor: '#a855f7',
                hoverBorderColor: '#8b5cf6',
                cellHoverBg: 'rgba(139, 92, 246, 0.2)',
                cellActiveWithRangeBg: 'rgba(139, 92, 246, 0.2)',
              },
              Dropdown: {
                colorBgElevated: '#1a102f',
                colorText: '#f1f5f9',
              },
              Popover: {
                colorBgElevated: '#1a102f',
                colorText: '#f1f5f9',
              },
              Popconfirm: {
                colorBgElevated: '#1a102f',
                colorText: '#f1f5f9',
              },
              Pagination: {
                itemBg: '#160e2a',
                itemActiveBg: '#8b5cf6',
                colorText: '#cbd5e1',
              },
              Form: {
                labelColor: '#e2e8f0',
              },
              Tabs: {
                itemColor: '#94a3b8',
                itemSelectedColor: '#d8b4fe',
                inkBarColor: '#8b5cf6',
              },
            },
          }}
        >
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ConfigProvider>
      </QueryClientProvider>
    </Provider>
  </React.StrictMode>
);
