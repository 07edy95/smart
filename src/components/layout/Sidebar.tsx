import React from 'react';
import { useApp } from '../../context/AppContext';
import { getUserAvatarUrl } from '../../utils/helpers';
import { 
  LayoutDashboard, School, Calendar, Users, GraduationCap, 
  DoorOpen, BookOpen, Clock, ClipboardCheck, Award, 
  FileText, BookMarked, Megaphone, Boxes, Mail, 
  CreditCard, BarChart3, Settings, ChevronRight, LogOut, UserCheck 
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isCollapsed,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { 
    role, currentUser, teacherProfile, studentProfile, logout, 
    schoolSettings, academicYears, semesters, students, classes 
  } = useApp();

  const activeAcademicYear = academicYears.find(a => a.is_active);
  const activeSemester = semesters.find(s => s.is_active);

  // Navigation Items depending on Role (100% preserved)
  const getNavItems = () => {
    if (role === 'admin') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-sky-300' },
        { id: 'school-profile', label: 'Profil Sekolah', icon: School, color: 'text-amber-300' },
        { id: 'academic-year', label: 'Tahun & Semester', icon: Calendar, color: 'text-emerald-300' },
        { id: 'teachers', label: 'Data Guru', icon: Users, color: 'text-rose-300' },
        { id: 'students', label: 'Data Siswa', icon: GraduationCap, color: 'text-cyan-300' },
        { id: 'classes', label: 'Rombel / Kelas', icon: DoorOpen, color: 'text-violet-300' },
        { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen, color: 'text-lime-300' },
        { id: 'schedules', label: 'Jadwal Pelajaran', icon: Clock, color: 'text-orange-300' },
        { id: 'attendance', label: 'Manajemen Absensi', icon: ClipboardCheck, color: 'text-teal-300' },
        { id: 'grades', label: 'Manajemen Nilai', icon: Award, color: 'text-yellow-300' },
        { id: 'assignments', label: 'Tugas & Materi', icon: BookMarked, color: 'text-pink-300' },
        { id: 'exams', label: 'Manajemen Ujian', icon: FileText, color: 'text-indigo-300' },
        { id: 'announcements', label: 'Pengumuman & Agenda', icon: Megaphone, color: 'text-amber-300' },
        { id: 'inventory', label: 'Inventaris Sekolah', icon: Boxes, color: 'text-emerald-300' },
        { id: 'letters', label: 'Administrasi Surat', icon: Mail, color: 'text-sky-300' },
        { id: 'payments', label: 'Pembayaran / SPP', icon: CreditCard, color: 'text-green-300' },
        { id: 'reports', label: 'Laporan & Rekap', icon: BarChart3, color: 'text-purple-300' },
        { id: 'settings', label: 'Pengaturan Sistem', icon: Settings, color: 'text-slate-300' },
      ];
    }

    if (role === 'guru') {
      return [
        { id: 'dashboard', label: 'Dashboard Guru', icon: LayoutDashboard, color: 'text-sky-300' },
        { id: 'teacher-classes', label: 'Kelas & Siswa Diampu', icon: DoorOpen, color: 'text-violet-300' },
        { id: 'schedules', label: 'Jadwal Mengajar', icon: Clock, color: 'text-orange-300' },
        { id: 'attendance', label: 'Input Presensi Siswa', icon: ClipboardCheck, color: 'text-teal-300' },
        { id: 'grades', label: 'Input Nilai Siswa', icon: Award, color: 'text-yellow-300' },
        { id: 'assignments', label: 'Kelola Tugas & Nilai', icon: BookMarked, color: 'text-pink-300' },
        { id: 'materials', label: 'Materi Pembelajaran', icon: BookOpen, color: 'text-lime-300' },
        { id: 'exams', label: 'Kelola Ujian', icon: FileText, color: 'text-indigo-300' },
        { id: 'announcements', label: 'Pengumuman Kelas', icon: Megaphone, color: 'text-amber-300' },
        { id: 'reports', label: 'Rekap Laporan', icon: BarChart3, color: 'text-purple-300' },
        { id: 'my-profile', label: 'Profil & Password', icon: UserCheck, color: 'text-emerald-300' },
      ];
    }

    // Siswa items
    return [
      { id: 'dashboard', label: 'Dashboard Siswa', icon: LayoutDashboard, color: 'text-sky-300' },
      { id: 'my-class', label: 'Informasi Kelas', icon: DoorOpen, color: 'text-violet-300' },
      { id: 'schedules', label: 'Jadwal Pelajaran', icon: Clock, color: 'text-orange-300' },
      { id: 'my-attendance', label: 'Presensi Pribadi', icon: ClipboardCheck, color: 'text-teal-300' },
      { id: 'my-grades', label: 'Nilai & Rapor', icon: Award, color: 'text-yellow-300' },
      { id: 'assignments', label: 'Tugas & Kumpul Tugas', icon: BookMarked, color: 'text-pink-300' },
      { id: 'materials', label: 'Materi Pelajaran', icon: BookOpen, color: 'text-lime-300' },
      { id: 'exams', label: 'Jadwal & Hasil Ujian', icon: FileText, color: 'text-indigo-300' },
      { id: 'my-bills', label: 'Tagihan SPP', icon: CreditCard, color: 'text-green-300' },
      { id: 'announcements', label: 'Pengumuman Sekolah', icon: Megaphone, color: 'text-amber-300' },
      { id: 'my-profile', label: 'Profil Siswa', icon: GraduationCap, color: 'text-cyan-300' },
    ];
  };

  const navItems = getNavItems();

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Deep Navy Sidebar Container (Matching Reference) */}
      <aside
        className={`fixed top-0 lg:top-16 bottom-0 left-0 z-50 lg:z-30 flex flex-col bg-gradient-to-b from-[#0C1F48] via-[#091838] to-[#061129] text-slate-200 border-r border-blue-900/50 transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Mobile Brand Header */}
        <div className="lg:hidden h-16 flex items-center gap-2.5 px-4 border-b border-blue-900/60">
          <div className="w-8 h-8 rounded-lg bg-white p-1 flex-shrink-0 flex items-center justify-center">
            <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div className="leading-tight truncate">
            <p className="text-xs font-extrabold text-white truncate">{schoolSettings?.school_name || 'SMA Medanggili Ciruas'}</p>
            <p className="text-[10px] text-amber-300">SMART Terpadu</p>
          </div>
        </div>

        {/* Navigation Links Scrollable */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl font-medium text-xs sm:text-[13px] transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-md shadow-blue-950/60 font-semibold'
                    : 'text-slate-300/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-white' : item.color}`} />
                  {!isCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </div>
                {!isCollapsed && (
                  <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-white/90' : 'text-slate-500'}`} />
                )}
              </button>
            );
          })}

          {/* Logout Entry */}
          <button
            onClick={logout}
            title="Keluar (Logout)"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-xs sm:text-[13px] text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-all mt-1"
          >
            <LogOut className="w-4 h-4 flex-shrink-0 text-rose-400" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </div>

        {/* Bottom Dark Status Widget (Matching reference "Live Gold Rate" card style) */}
        {!isCollapsed && (
          <div className="px-3 pb-2.5 pt-1">
            <div className="rounded-xl p-3 bg-[#0F2656]/90 border border-blue-400/20 shadow-inner space-y-2">
              <div className="flex items-center gap-2 pb-1.5 border-b border-blue-400/15">
                <div className="w-6 h-6 rounded-lg bg-amber-400/20 text-amber-300 flex items-center justify-center font-bold text-xs">
                  ★
                </div>
                <p className="text-xs font-extrabold text-amber-300 truncate">
                  TA {activeAcademicYear?.name || '2025/2026'} Aktif
                </p>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Semester</span>
                  <span className="font-bold text-emerald-300">{activeSemester?.name || 'Ganjil'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Peserta Didik</span>
                  <span className="font-bold text-sky-300">{students.length} Siswa</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Rombel Aktif</span>
                  <span className="font-bold text-amber-200">{classes.length} Kelas</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* User Profile Bar at Very Bottom */}
        <div className="p-2.5 border-t border-blue-900/60 bg-[#07132D]/70">
          <button
            type="button"
            onClick={() => {
              onSelectTab('my-profile');
              onCloseMobile();
            }}
            title="Buka Profil & Unggah Foto"
            className="w-full flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-white/10 transition-colors text-left"
          >
            <img
              src={getUserAvatarUrl(currentUser, teacherProfile, studentProfile)}
              alt="Avatar"
              className="w-8 h-8 rounded-full object-cover border border-blue-300/40 flex-shrink-0"
            />
            {!isCollapsed && (
              <div className="truncate flex-1">
                <p className="text-xs font-bold text-white truncate">
                  {currentUser?.full_name || 'Pengguna'}
                </p>
                <p className="text-[10px] text-blue-200/70 capitalize truncate">
                  {currentUser?.role || 'Guest'} • Edit Profil
                </p>
              </div>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
