import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Menu, Sun, Moon, Bell, Database, User, LogOut, ChevronDown, 
  RefreshCw, Search, Calendar, Settings, Maximize2, Minimize2 
} from 'lucide-react';
import { formatDateTime, getUserAvatarUrl } from '../../utils/helpers';

interface TopbarProps {
  onOpenMobileSidebar: () => void;
  onToggleDesktopCollapse: () => void;
  onSelectTab: (tab: string) => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  onOpenMobileSidebar,
  onToggleDesktopCollapse,
  onSelectTab,
  onOpenSettings,
  onOpenProfile,
}) => {
  const { 
    currentUser, teacherProfile, studentProfile, role, logout, theme, 
    toggleTheme, schoolSettings, academicYears, semesters, notifications, 
    markNotificationRead, isSyncing, refreshDataFromHostinger
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const activeAcademicYear = academicYears.find(a => a.is_active);
  const activeSemester = semesters.find(s => s.is_active);
  const unreadNotifs = notifications.filter(n => !n.is_read);

  // Quick searchable navigation menu items respecting active role
  const searchableMenus = useMemo(() => {
    if (role === 'admin') {
      return [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'school-profile', label: 'Profil Sekolah' },
        { id: 'academic-year', label: 'Tahun & Semester' },
        { id: 'teachers', label: 'Data Guru' },
        { id: 'students', label: 'Data Siswa' },
        { id: 'classes', label: 'Rombel / Kelas' },
        { id: 'subjects', label: 'Mata Pelajaran' },
        { id: 'schedules', label: 'Jadwal Pelajaran' },
        { id: 'attendance', label: 'Manajemen Absensi' },
        { id: 'grades', label: 'Manajemen Nilai' },
        { id: 'assignments', label: 'Tugas & Materi' },
        { id: 'exams', label: 'Manajemen Ujian' },
        { id: 'announcements', label: 'Pengumuman & Agenda' },
        { id: 'inventory', label: 'Inventaris Sekolah' },
        { id: 'letters', label: 'Administrasi Surat' },
        { id: 'payments', label: 'Pembayaran / SPP' },
        { id: 'reports', label: 'Laporan & Rekap' },
        { id: 'settings', label: 'Pengaturan Sistem' },
        { id: 'my-profile', label: 'Profil & Foto Profil' },
      ];
    }
    if (role === 'guru') {
      return [
        { id: 'dashboard', label: 'Dashboard Guru' },
        { id: 'teacher-classes', label: 'Kelas & Siswa Diampu' },
        { id: 'schedules', label: 'Jadwal Mengajar' },
        { id: 'attendance', label: 'Input Presensi Siswa' },
        { id: 'grades', label: 'Input Nilai Siswa' },
        { id: 'assignments', label: 'Kelola Tugas & Nilai' },
        { id: 'materials', label: 'Materi Pembelajaran' },
        { id: 'exams', label: 'Kelola Ujian' },
        { id: 'announcements', label: 'Pengumuman Kelas' },
        { id: 'reports', label: 'Rekap Laporan' },
        { id: 'my-profile', label: 'Profil & Password' },
      ];
    }
    return [
      { id: 'dashboard', label: 'Dashboard Siswa' },
      { id: 'my-class', label: 'Informasi Kelas' },
      { id: 'schedules', label: 'Jadwal Pelajaran' },
      { id: 'my-attendance', label: 'Presensi Pribadi' },
      { id: 'my-grades', label: 'Nilai & Rapor' },
      { id: 'assignments', label: 'Tugas & Kumpul Tugas' },
      { id: 'materials', label: 'Materi Pelajaran' },
      { id: 'exams', label: 'Jadwal & Hasil Ujian' },
      { id: 'my-bills', label: 'Tagihan SPP' },
      { id: 'announcements', label: 'Pengumuman Sekolah' },
      { id: 'my-profile', label: 'Profil Siswa' },
    ];
  }, [role]);

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchableMenus.filter(m => m.label.toLowerCase().includes(q)).slice(0, 6);
  }, [searchQuery, searchableMenus]);

  return (
    <header className="h-16 bg-gradient-to-r from-[#081738] via-[#0E2452] to-[#081738] text-white border-b border-blue-900/60 fixed top-0 left-0 right-0 z-40 px-3 sm:px-5 flex items-center justify-between gap-3 shadow-md">
      {/* Left: Brand Logo + Title + Sidebar Toggle */}
      <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl hover:bg-white/10 text-slate-200 transition-colors"
          title="Buka Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm flex-shrink-0">
            <img src="/logo.png" alt="Logo SMA Medanggili Ciruas" className="w-full h-full object-contain" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-white">
                {schoolSettings.school_name}
              </span>
            </div>
            <p className="text-[10px] text-amber-300/90 font-medium tracking-wide">
              SMART • Sistem Sekolah Terpadu
            </p>
          </div>
        </div>

        <button
          onClick={onToggleDesktopCollapse}
          className="hidden lg:flex p-2 ml-1 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
          title="Kecilkan / Perbesar Sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      {/* Center: Pill Search Bar (Matching reference) */}
      <div ref={searchRef} className="hidden md:block relative flex-1 max-w-md mx-2">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setShowSearchDropdown(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchDropdown(true);
            }}
            placeholder="Cari menu atau layanan sekolah..."
            className="w-full pl-9 pr-9 py-1.5 rounded-full bg-white text-slate-800 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {showSearchDropdown && filteredMenus.length > 0 && (
          <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-[#162038] text-slate-800 dark:text-slate-100 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50">
            <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Menu Cepat
            </p>
            {filteredMenus.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectTab(m.id);
                  setSearchQuery('');
                  setShowSearchDropdown(false);
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 dark:hover:text-blue-300 flex items-center justify-between"
              >
                <span>{m.label}</span>
                <span className="text-[10px] text-slate-400">Buka →</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Academic Year Pill, Admin MySQL Tools, Bell, Settings, Theme, Fullscreen, User */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
        {/* Academic Year & Semester Pill (White pill matching date pill in reference) */}
        <div className="hidden xl:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-slate-800 text-xs font-bold shadow-sm">
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span>TA {activeAcademicYear?.name || '2025/2026'}</span>
          <span className="text-slate-300">•</span>
          <span className="text-blue-600">{activeSemester?.name || 'Ganjil'}</span>
        </div>

        {/* MySQL Database Hostinger Status & Refresh Pill (KHUSUS Role Admin) */}
        {role === 'admin' && (
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              onClick={onOpenSettings}
              title="Status: Terhubung langsung ke Database MySQL Hostinger (Klik untuk Pengaturan)"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 transition-all"
            >
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden lg:inline">MySQL Hostinger</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </button>

            <button
              onClick={() => refreshDataFromHostinger()}
              disabled={isSyncing}
              title="Segarkan data terbaru dari database server MySQL Hostinger"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-emerald-300' : ''}`} />
            </button>
          </div>
        )}

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifikasi"
            className="relative p-2 rounded-xl hover:bg-white/10 text-slate-200 hover:text-white transition-colors"
          >
            <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            {unreadNotifs.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
                {unreadNotifs.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 sm:w-96 clay-card p-4 shadow-xl z-50 text-slate-800 dark:text-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-sm text-slate-800 dark:text-white">Notifikasi</h4>
                <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                  {unreadNotifs.length} Belum Dibaca
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto mt-2">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => markNotificationRead(n.id)}
                      className={`p-3 rounded-xl transition-colors cursor-pointer ${
                        n.is_read ? 'opacity-60 hover:bg-slate-50 dark:hover:bg-slate-800/40' : 'bg-blue-50/50 dark:bg-blue-900/10 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">{n.title}</p>
                        <span className="text-[10px] text-slate-400 flex-shrink-0">
                          {formatDateTime(n.created_at).split(' ')[1]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{n.message}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-6 text-xs text-slate-400">Tidak ada notifikasi saat ini.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Settings Shortcut (Admin) */}
        {role === 'admin' && (
          <button
            onClick={onOpenSettings}
            title="Pengaturan Sistem"
            className="hidden sm:flex p-2 rounded-xl hover:bg-white/10 text-slate-200 hover:text-white transition-colors"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        )}

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
          className="p-2 rounded-xl hover:bg-white/10 text-slate-200 hover:text-white transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-[18px] h-[18px] text-amber-400" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          className="hidden md:flex p-2 rounded-xl hover:bg-white/10 text-slate-200 hover:text-white transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* User Profile Dropdown */}
        <div className="relative pl-1">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1 pr-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 transition-all"
          >
            <img
              src={getUserAvatarUrl(currentUser, teacherProfile, studentProfile)}
              alt="User"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-white/60"
            />
            <div className="hidden md:block text-left leading-tight">
              <span className="block text-xs font-bold text-white truncate max-w-[110px]">
                {currentUser?.full_name?.split(' ')[0]}
              </span>
              <span className="block text-[10px] text-emerald-300 font-medium capitalize">
                {role === 'admin' ? 'Admin' : role === 'guru' ? 'Guru' : 'Siswa'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-3 w-56 clay-card p-2 shadow-xl z-50 text-slate-800 dark:text-slate-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-3 border-b border-slate-100 dark:border-slate-800 mb-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {currentUser?.full_name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{currentUser?.email}</p>
              </div>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  onOpenProfile();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <User className="w-4 h-4 text-blue-500" />
                <span>Profil & Password</span>
              </button>

              {role === 'admin' && (
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    onOpenSettings();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Database className="w-4 h-4 text-emerald-600" />
                  <span>Database MySQL Hostinger</span>
                </button>
              )}

              <div className="border-t border-slate-100 dark:border-slate-800 my-1" />

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
