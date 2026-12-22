import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorText: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorText: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorText: error.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'حدث خطأ أثناء الاتصال أو عرض البيانات. يمكنك إعادة تحميل الصفحة للمتابعة.';
      if (this.state.errorText.includes('Quota exceeded')) {
        friendlyMessage = 'تم الوصول إلى الحد اليومي للعمليات المجانية في قاعدة البيانات. يُعاد التعيين يومياً.';
      } else if (this.state.errorText.includes('Missing or insufficient permissions')) {
        friendlyMessage = 'ليست لديك صلاحية لتنفيذ هذه العملية. تأكد من عضويتك في السيرفر أو إعادة تسجيل الدخول.';
      }

      return (
        <div
          dir="rtl"
          className="flex h-screen w-screen items-center justify-center bg-[#0b0d12] p-6 text-[#eceef4]"
        >
          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#161a24] p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">تعذّر إكمال العرض</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#9aa3b5]">{friendlyMessage}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, errorText: '' })}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.12]"
              >
                <span>المحاولة مجدداً</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#5865f2] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4752c4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865f2]"
              >
                <RotateCw className="h-4 w-4" />
                <span>إعادة التحميل</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
