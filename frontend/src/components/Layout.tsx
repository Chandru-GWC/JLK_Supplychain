import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  ChevronRight,
  ClipboardCheck,
  Layers,
  Mail,
  Maximize2,
  Minimize2,
  PackageSearch,
  PanelLeft,
  PieChart,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { useRefreshContext } from '../context/RefreshContext';

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Overview',
    to: '/overview',
    icon: <PieChart className="h-4 w-4" />,
  },
  {
    label: 'To Do',
    to: '/todo',
    icon: <CheckSquare className="h-4 w-4" />,
  },
  {
    label: 'PR to PO Check',
    to: '/pr-to-po',
    icon: <ClipboardCheck className="h-4 w-4" />,
  },
  {
    label: 'PO Tracking',
    to: '/po-tracking',
    icon: <Truck className="h-4 w-4" />,
  },
  {
    label: 'Consolidation',
    to: '/consolidation',
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    label: 'Email',
    to: '/email',
    icon: <Mail className="h-4 w-4" />,
  },
];

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Overview',
  '/overview': 'Overview',
  '/todo': 'To Do',
  '/pr-to-po': 'PR to PO Check',
  '/po-tracking': 'PO Tracking',
  '/consolidation': 'Consolidation',
  '/email': 'Email',
};

export function Layout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { triggerRefresh, isRefreshing } = useRefreshContext();

  const currentTitle = ROUTE_LABELS[location.pathname] ?? 'Overview';

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
      } else if (e.key === 'Escape') {
        setSearchModalOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  }

  function handleQuickSearchJump(targetPath: string) {
    const q = quickSearch.trim();
    setSearchModalOpen(false);
    if (q) {
      // Search all time on the period-filtered views so older records are found.
      const period =
        targetPath === '/po-tracking' || targetPath === '/pr-to-po'
          ? '&days=0'
          : '';
      navigate(`${targetPath}?search=${encodeURIComponent(q)}${period}`);
    } else {
      navigate(targetPath);
    }
  }

  const sidebarContent = (
    <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-[#1E3A8A] via-[#1B3582] to-[#14296B] text-white select-none">
      {/* Subtle bottom dot wave decoration */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-56 w-full opacity-15"
        viewBox="0 0 240 200"
        fill="none"
      >
        {Array.from({ length: 12 }).map((_, row) =>
          Array.from({ length: 14 }).map((__, col) => (
            <circle
              key={`${row}-${col}`}
              cx={col * 18 + (row % 2) * 6}
              cy={row * 16 + Math.sin(col * 0.5) * 10 + 18}
              r={1.5}
              fill="#93C5FD"
            />
          ))
        )}
      </svg>

      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3 px-4 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#1E3A8A] shadow-sm">
          <Layers className="h-5 w-5 stroke-[2.2]" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold tracking-tight text-white">
            SupplyChain Hub
          </div>
          <div className="truncate text-[11px] font-medium text-blue-200/90">
            ApexOps Manufacturing
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 mt-3 flex-1 space-y-6 overflow-y-auto px-3">
        <div>
          <div className="mb-2 px-2.5 text-[10px] font-semibold tracking-wider text-blue-200/75 uppercase">
            Supply Chain
          </div>
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                      isActive ||
                      (item.to === '/overview' && location.pathname === '/')
                        ? 'border border-white/20 bg-white/15 text-white shadow-xs'
                        : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Footer status */}
      <div className="relative z-10 border-t border-white/15 px-4 py-3 text-[11px] text-blue-100/80">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>ERP Sync &amp; Procurement Live</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          sidebarOpen ? 'w-60' : 'w-0 overflow-hidden'
        }`}
      >
        <div className="h-full w-60">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setMobileOpen((v) => !v);
                } else {
                  setSidebarOpen((v) => !v);
                }
              }}
              aria-label="Toggle navigation sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5 text-sm">
              <span className="text-slate-500">Supply Chain</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-semibold text-slate-900">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 transition hover:border-slate-300 hover:bg-white sm:flex sm:w-56 md:w-64"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="flex-1 text-left">Search PO, project, part...</span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={triggerRefresh}
              title="Refresh data"
              aria-label="Refresh page data"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toggle fullscreen"
              aria-label="Toggle fullscreen"
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 sm:flex"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <div
              title="Supply Chain Buyer"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-xs font-semibold text-white shadow-2xs"
            >
              SC
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-4 py-5 lg:px-7 lg:py-6">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>

      {/* Ctrl+K Quick Search Palette */}
      {searchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 px-4 pt-20 backdrop-blur-[1px]">
          <div className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-2.5 border-b border-slate-200/80 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleQuickSearchJump('/po-tracking');
                  }
                }}
                placeholder="Type PO number, project ID, or part ID..."
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchModalOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 p-2">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Search across Supply Chain views
              </div>
              {[
                {
                  label: 'PO Tracking',
                  desc: 'Filter open & historical POs by PO no, part, or tracking',
                  path: '/po-tracking',
                  icon: <Truck className="h-4 w-4 text-blue-600" />,
                },
                {
                  label: 'PR to PO Check',
                  desc: 'Check requisition shortages by project or part',
                  path: '/pr-to-po',
                  icon: <ClipboardCheck className="h-4 w-4 text-emerald-600" />,
                },
                {
                  label: 'To Do Board',
                  desc: 'Filter buyer action items (90-day PO window)',
                  path: '/todo',
                  icon: <CheckSquare className="h-4 w-4 text-amber-600" />,
                },
                {
                  label: 'Consolidation',
                  desc: 'View delivery performance across projects and POs',
                  path: '/consolidation',
                  icon: <PackageSearch className="h-4 w-4 text-indigo-600" />,
                },
              ].map((target) => (
                <button
                  key={target.path}
                  type="button"
                  onClick={() => handleQuickSearchJump(target.path)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-slate-50"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100">
                    {target.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900">
                      {target.label}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {target.desc}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
