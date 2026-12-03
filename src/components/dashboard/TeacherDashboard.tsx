import React from 'react';
import { useApp } from '../../context/AppContext';
import { StatsCard } from '../common/StatsCard';
import { 
  BookOpen, DoorOpen, Users, ClipboardCheck, 
  Award, Clock, ArrowRight 
} from 'lucide-react';
import { formatDate } from '../../utils/helpers';

export const TeacherDashboard: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { 
    currentUser, teacherProfile, schedules, classes, 
    students, assignments, submissions, teacherSubjects 
  } = useApp();

  const teacherName = teacherProfile?.full_name || currentUser?.full_name || 'Bapak/Ibu Guru';

  const teacherSchedules = schedules.filter(s => 
    s.teacher_name === teacherName || 
    (teacherProfile && s.teacher_id === teacherProfile.id)
  );

  const myClassIds = Array.from(new Set(teacherSchedules.map(s => s.class_id)));
  const myClasses = myClassIds.length > 0 
    ? classes.filter(c => myClassIds.includes(c.id) || c.homeroom_teacher_name === teacherName)
    : classes;
  const myStudents = myClassIds.length > 0
    ? students.filter(s => myClassIds.includes(s.class_id || ''))
    : students;

  const myAssignments = assignments.filter(a => a.teacher_name === teacherName);
  const mySubmissions = submissions.filter(s => 
    myAssignments.some(a => a.id === s.assignment_id)
  );
  const pendingReviewSubmissions = mySubmissions.filter(s => s.score === undefined || s.score === null);

  return (
    <div className="space-y-5">
      {/* Compact Header Strip with Quick Action Buttons */}
      <div className="clay-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Selamat Datang, {teacherName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            NIP: {teacherProfile?.nip || '-'} • {teacherProfile?.position || 'Guru Mata Pelajaran'} • {teacherSubjects.length} Mapel Diampu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('attendance')}
            className="clay-btn-primary text-xs py-2 px-4"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Input Presensi Siswa</span>
          </button>
          <button
            onClick={() => onNavigate('grades')}
            className="clay-btn-secondary text-xs py-2 px-4"
          >
            <Award className="w-4 h-4 text-amber-500" />
            <span>Kelola Nilai Siswa</span>
          </button>
        </div>
      </div>

      {/* Top 4 Vibrant Gradient KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Kelas yang Diampu"
          value={myClasses.length}
          trend={{ value: 'Rombongan Belajar' }}
          icon={DoorOpen}
          variant="indigo"
          onClick={() => onNavigate('teacher-classes')}
        />
        <StatsCard
          title="Total Siswa Didik"
          value={myStudents.length}
          trend={{ value: 'Siswa Aktif' }}
          icon={Users}
          variant="emerald"
          onClick={() => onNavigate('teacher-classes')}
        />
        <StatsCard
          title="Tugas & Penugasan"
          value={myAssignments.length}
          trend={{ value: 'Tugas Terbit' }}
          icon={BookOpen}
          variant="blue"
          onClick={() => onNavigate('assignments')}
        />
        <StatsCard
          title="Perlu Dinilai"
          value={pendingReviewSubmissions.length}
          trend={{ value: `${pendingReviewSubmissions.length} Menunggu` }}
          icon={Award}
          variant="orange"
          onClick={() => onNavigate('assignments')}
        />
      </div>

      {/* Schedule & Recent Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 clay-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              Jadwal Mengajar Anda
            </h3>
            <button
              onClick={() => onNavigate('schedules')}
              className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline inline-flex items-center gap-1"
            >
              <span>Lihat Kalender Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {teacherSchedules.length > 0 ? (
              teacherSchedules.map((sch) => (
                <div
                  key={sch.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-sm">
                      {sch.day}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {sch.subject_name}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {sch.class_name} • {sch.room || 'Ruang Kelas'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:self-center">
                    <span className="px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold text-xs">
                      {sch.start_time} - {sch.end_time}
                    </span>
                    <button
                      onClick={() => onNavigate('attendance')}
                      className="clay-btn-primary text-xs py-1.5 px-3"
                    >
                      Presensi
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 text-xs">
                Belum ada jadwal mengajar yang terdaftar untuk akun ini.
              </div>
            )}
          </div>
        </div>

        <div className="clay-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              Pengumpulan Tugas Terbaru
            </h3>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {mySubmissions.length > 0 ? (
                mySubmissions.slice(0, 5).map((sub) => (
                  <div key={sub.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {sub.student_name}
                      </p>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                          sub.score !== undefined
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {sub.score !== undefined ? `Nilai: ${sub.score}` : 'Belum Dinilai'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {sub.assignment_title}
                    </p>
                    <span className="text-[10px] text-slate-400 block">
                      {formatDate(sub.submitted_at)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center py-6 text-xs text-slate-400">
                  Belum ada tugas yang dikumpulkan siswa.
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() => onNavigate('assignments')}
            className="w-full clay-btn-secondary text-xs py-2"
          >
            Lihat Semua Tugas & Pengumpulan
          </button>
        </div>
      </div>
    </div>
  );
};
