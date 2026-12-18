import React, { Component, ReactNode } from 'react';
export default class ErrorBoundary extends Component<{children: ReactNode}, {hasError: boolean}> {
  constructor(p: {children: ReactNode}) { super(p); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() { if (this.state.hasError) return <div className="min-h-screen flex items-center justify-center bg-[#0c0817]"><h1 className="text-red-400 text-2xl font-black">Lỗi hệ thống</h1></div>; return this.props.children; }
}
