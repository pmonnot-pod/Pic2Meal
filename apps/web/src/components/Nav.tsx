"use client";
// Mobile-optimized bottom navigation for primary navigation
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Latest Plan", icon: "📋" },
  { href: "/all-plans", label: "All Plans", icon: "📚" },
  { href: "/capture", label: "Create Plan", icon: "✨" },
  { href: "/profile", label: "Profile", icon: "👤" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-lg">
      <div className="flex items-center justify-around h-16 px-2">
        {tabs.map(t => {
          const active = pathname === t.href;
          return (
            <Link 
              key={t.href} 
              href={t.href} 
              className={`flex flex-col items-center justify-center w-full h-full min-h-[44px] px-2 py-1 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                active 
                  ? "text-indigo-600 bg-indigo-50" 
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <span className="text-lg mb-1">{t.icon}</span>
              <span className="text-xs font-medium">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}


