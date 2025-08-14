interface StickyHeaderProps {
  title: string;
  subtitle?: string;
  icon?: string;
  children?: React.ReactNode;
  className?: string;
}

export function StickyHeader({ title, subtitle, icon, children, className = "" }: StickyHeaderProps) {
  return (
    <div className={`sticky top-0 z-[60] bg-white border-b border-slate-200 shadow-sm ${className}`}>
      <div className="max-w-2xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              {icon && (
                <div className="flex-shrink-0 w-10 h-10 bg-indigo-100 border border-indigo-200 rounded-xl flex items-center justify-center">
                  <span className="text-2xl">{icon}</span>
                </div>
              )}
              <div>
                <h1 className="text-xl font-semibold text-slate-900 leading-tight">{title}</h1>
                {subtitle && (
                  <p className="text-slate-600 mt-0.5 text-sm leading-relaxed">{subtitle}</p>
                )}
              </div>
            </div>
          </div>
          {children && (
            <div className="ml-4">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
