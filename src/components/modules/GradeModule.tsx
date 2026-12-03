import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Award, Printer, Save, Settings, Trash2, RotateCcw, Layers } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Grade } from '../../types/database';
import { exportToPdf, sortGradeComponents, filterClassesForSubject, getSubjectTargetLevel } from '../../utils/helpers';

export const GradeModule: React.FC = () => {
  const { 
    classes, subjects, students, gradeComponents, 
    addGradeComponent, ensureDefaultGradeComponents, applyDefaultGradeComponentsToAll, deleteGradeComponent,
    grades, bulkRecordGrades, isSyncing,
    role, studentProfile, currentUser, showToast,
    teacherSubjects, teacherClasses 
  } = useApp();

  const isSiswa = role === 'siswa';
  const isGuru = role === 'guru';

  // Guru-filtered classes & subjects (Hanya mapel & kelas yang diampu)
  const accessibleClasses = isGuru ? teacherClasses : classes;
  const accessibleSubjects = isGuru ? teacherSubjects : subjects;

  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);

  // Filter mata pelajaran berdasarkan jenis mapel (Wajib / Pilihan / dll)
  const filteredSubjects = React.useMemo(() => {
    if (selectedCategory === 'Semua') return accessibleSubjects;
    return accessibleSubjects.filter(
      s => (s.category || 'Wajib').toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [accessibleSubjects, selectedCategory]);

  // Selected subject & filtered classes sesuai tingkat/jenis mapel terpilih
  const currentSubject = accessibleSubjects.find(s => s.id === selectedSubjectId) || subjects.find(s => s.id === selectedSubjectId);
  const filteredClasses = React.useMemo(() => {
    if (!currentSubject) return [];
    return filterClassesForSubject(currentSubject, accessibleClasses);
  }, [currentSubject, accessibleClasses]);

  const subjectTargetLevel = getSubjectTargetLevel(currentSubject);

  // Reset pilihan jika data mapel/kelas yang dipilih sudah tidak tersedia
  React.useEffect(() => {
    if (selectedSubjectId && !filteredSubjects.some(s => s.id === selectedSubjectId)) {
      setSelectedSubjectId('');
      setSelectedClassId('');
    }
  }, [filteredSubjects, selectedSubjectId]);

  React.useEffect(() => {
    if (selectedClassId && !filteredClasses.some(c => c.id === selectedClassId)) {
      setSelectedClassId('');
    }
  }, [filteredClasses, selectedClassId]);

  const handleSelectCategory = (category: string) => {
    setSelectedCategory(category);
    setSelectedSubjectId('');
    setSelectedClassId('');
  };

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    if (!subjectId) {
      setSelectedClassId('');
      return;
    }
    const sub = accessibleSubjects.find(s => s.id === subjectId);
    const matching = filterClassesForSubject(sub, accessibleClasses);
    // Auto-select kelas jika hanya ada 1 kelas yang cocok (mis. Sosiologi XI -> Kelas XI)
    if (matching.length === 1) {
      setSelectedClassId(matching[0].id);
    } else {
      setSelectedClassId('');
    }
  };

  // Component Form State
  const [compName, setCompName] = useState('');
  const [compType, setCompType] = useState<'formatif' | 'sumatif' | 'tugas' | 'praktik' | 'uts' | 'uas'>('tugas');
  const [compWeight, setCompWeight] = useState(20);

  // Selected class & subject
  const currentClass = filteredClasses.find(c => c.id === selectedClassId) || accessibleClasses.find(c => c.id === selectedClassId) || classes.find(c => c.id === selectedClassId);
  const classStudents = students.filter(s => s.class_id === selectedClassId);
  const kkm = currentSubject?.passing_grade || 75;

  // Components for this subject and class (selalu diurutkan: Nilai Harian -> Nilai Praktek -> Nilai STS -> Nilai SAS)
  const activeComponents = sortGradeComponents(
    gradeComponents.filter(
      c => c.subject_id === selectedSubjectId && (c.class_id === selectedClassId || !c.class_id)
    )
  );

  // Auto-seed komponen default untuk SEMUA kelas & SEMUA mapel yang belum memiliki komponen
  const hasAutoSeededAllRef = useRef(false);
  React.useEffect(() => {
    if (isSiswa || isSyncing) return;
    if (subjects.length === 0 || classes.length === 0) return;

    if (!hasAutoSeededAllRef.current) {
      hasAutoSeededAllRef.current = true;
      applyDefaultGradeComponentsToAll(false);
    }
  }, [isSiswa, isSyncing, subjects.length, classes.length]);

  // Auto-seed pasangan kelas & mapel terpilih jika baru ditambahkan
  const seededPairsRef = useRef<Set<string>>(new Set());
  React.useEffect(() => {
    if (isSiswa || isSyncing) return;
    if (!selectedSubjectId || !selectedClassId) return;
    if (!currentSubject || !currentClass) return;

    const pairKey = `${selectedSubjectId}::${selectedClassId}`;
    if (activeComponents.length === 0 && !seededPairsRef.current.has(pairKey)) {
      seededPairsRef.current.add(pairKey);
      ensureDefaultGradeComponents(selectedSubjectId, selectedClassId);
    }
  }, [isSiswa, isSyncing, selectedSubjectId, selectedClassId, currentSubject, currentClass, activeComponents.length]);

  // Map scores: [studentId][componentId] => string ('' jika kosong, tidak diisi 0)
  const [scoreMap, setScoreMap] = useState<Record<string, Record<string, string>>>({});

  React.useEffect(() => {
    const initial: Record<string, Record<string, string>> = {};
    classStudents.forEach(std => {
      initial[std.id] = {};
      activeComponents.forEach(comp => {
        const found = grades.find(
          g => g.student_id === std.id &&
               g.subject_id === selectedSubjectId &&
               (g.component_id === comp.id || g.grade_component_id === comp.id)
        );
        initial[std.id][comp.id] = (found !== undefined && found.score !== null && found.score !== undefined)
          ? String(found.score)
          : '';
      });
    });
    setScoreMap(initial);
  }, [selectedClassId, selectedSubjectId, gradeComponents, grades, students]);

  const handleScoreChange = (studentId: string, compId: string, rawValue: string) => {
    let nextVal = '';
    if (rawValue.trim() !== '') {
      const parsed = Number(rawValue);
      if (Number.isNaN(parsed)) return;
      if (parsed > 100) nextVal = '100';
      else if (parsed < 0) nextVal = '0';
      else nextVal = rawValue;
    }

    setScoreMap(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [compId]: nextVal,
      }
    }));
  };

  // Hitung rata-rata berbobot & predikat secara otomatis hanya dari nilai yang sudah diisi
  const calculateStudentResult = (studentId: string) => {
    let weightedSum = 0;
    let filledWeight = 0;
    let filledCount = 0;
    let simpleSum = 0;

    activeComponents.forEach((comp) => {
      const raw = scoreMap[studentId]?.[comp.id];
      if (raw !== undefined && raw !== '') {
        const num = Number(raw);
        if (!Number.isNaN(num)) {
          filledCount += 1;
          simpleSum += num;
          const weight = Number(comp.weight) || 0;
          if (weight > 0) {
            weightedSum += num * weight;
            filledWeight += weight;
          }
        }
      }
    });

    if (filledCount === 0) {
      return {
        finalScore: null as number | null,
        predikat: '-',
        predikatColor: 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500',
      };
    }

    const finalScore = filledWeight > 0
      ? Math.round(weightedSum / filledWeight)
      : Math.round(simpleSum / filledCount);

    let predikat = 'A';
    let predikatColor = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
    if (finalScore < kkm) {
      predikat = 'C (Belum Tuntas)';
      predikatColor = 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    } else if (finalScore < 85) {
      predikat = 'B';
      predikatColor = 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
    }

    return { finalScore, predikat, predikatColor };
  };

  const handleSaveAllGrades = () => {
    const listToSave: Omit<Grade, 'id'>[] = [];
    const clearedIds: string[] = [];

    classStudents.forEach(std => {
      activeComponents.forEach(comp => {
        const raw = scoreMap[std.id]?.[comp.id];
        const existing = grades.find(
          g => g.student_id === std.id &&
               g.subject_id === selectedSubjectId &&
               (g.component_id === comp.id || g.grade_component_id === comp.id)
        );

        if (raw !== undefined && raw !== '' && !Number.isNaN(Number(raw))) {
          listToSave.push({
            student_id: std.id,
            student_name: std.full_name,
            subject_id: selectedSubjectId,
            subject_name: currentSubject?.name,
            class_id: selectedClassId,
            class_name: currentClass?.name,
            component_id: comp.id,
            grade_component_id: comp.id,
            component_name: comp.name,
            score: Number(raw),
          });
        } else if (existing) {
          clearedIds.push(existing.id);
        }
      });
    });

    if (listToSave.length === 0 && clearedIds.length === 0) {
      showToast('Belum Ada Nilai', 'Silakan isi minimal satu nilai siswa terlebih dahulu sebelum menyimpan.', 'info');
      return;
    }

    bulkRecordGrades(listToSave, clearedIds);
  };

  const handleCreateComponent = (e: React.FormEvent) => {
    e.preventDefault();
    addGradeComponent({
      name: compName,
      type: compType,
      weight: compWeight,
      subject_id: selectedSubjectId,
      class_id: selectedClassId,
      semester_id: 'sem-01',
    });
    setCompName('');
  };

  // JIKA ROLE SISWA: TAMPILKAN KHUSUS RAPOR NILAI PRIBADI
  if (isSiswa) {
    const myGrades = grades.filter(
      g => (studentProfile && g.student_id === studentProfile.id) || g.student_name === currentUser?.full_name
    );

    const subjectGrades = subjects.map(sbj => {
      const gList = myGrades.filter(g => g.subject_id === sbj.id);
      const sbjKkm = sbj.passing_grade || 75;
      let avgScore: number | null = null;

      if (gList.length > 0) {
        let weightedSum = 0;
        let totalWeight = 0;
        gList.forEach(g => {
          const comp = gradeComponents.find(c => c.id === g.component_id || c.id === g.grade_component_id);
          const w = comp ? (Number(comp.weight) || 0) : 0;
          if (w > 0) {
            weightedSum += g.score * w;
            totalWeight += w;
          }
        });
        avgScore = totalWeight > 0
          ? Math.round(weightedSum / totalWeight)
          : Math.round(gList.reduce((acc, curr) => acc + curr.score, 0) / gList.length);
      }

      let predikat = '-';
      let status = 'Belum Ada Nilai';
      if (avgScore !== null) {
        if (avgScore >= 85) { predikat = 'A'; status = 'Tuntas'; }
        else if (avgScore >= sbjKkm) { predikat = 'B'; status = 'Tuntas'; }
        else { predikat = 'C'; status = 'Belum Tuntas'; }
      }
      return {
        subject: sbj,
        kkm: sbjKkm,
        components: gList,
        avgScore,
        predikat,
        status,
      };
    });

    return (
      <div className="space-y-6">
        <div className="clay-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-6 h-6 text-amber-500" />
              Laporan Rapor & Hasil Belajar Siswa
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Transkrip capaian kompetensi akademik untuk {studentProfile?.full_name || currentUser?.full_name}
            </p>
          </div>

          <button
            onClick={() => {
              const headers = ['No', 'Mata Pelajaran', 'KKM', 'Nilai Akhir', 'Predikat', 'Keterangan'];
              const rows = subjectGrades.map((sg, idx) => [
                idx + 1,
                sg.subject.name,
                sg.kkm,
                sg.avgScore ?? '-',
                sg.predikat,
                sg.status
              ]);
              exportToPdf(`Rapor Nilai - ${studentProfile?.full_name || currentUser?.full_name}`, headers, rows, 'rapor_nilai_siswa');
            }}
            className="clay-btn-secondary text-xs py-2 px-3.5"
          >
            <Printer className="w-4 h-4 text-rose-600" />
            <span>Cetak Rapor Siswa PDF</span>
          </button>
        </div>

        {/* Tabel Nilai Siswa */}
        <div className="clay-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Daftar Nilai Semester Aktif
            </h3>
            <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-bold dark:bg-blue-900/40 dark:text-blue-300">
              Standar Kelulusan KKM: 75
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-100 dark:bg-slate-800 text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="p-3.5 w-12 text-center">No</th>
                  <th className="p-3.5">Mata Pelajaran</th>
                  <th className="p-3.5 text-center">KKM</th>
                  <th className="p-3.5 text-center">Nilai Rata-rata</th>
                  <th className="p-3.5 text-center">Predikat</th>
                  <th className="p-3.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {subjectGrades.length > 0 ? (
                  subjectGrades.map((sg, idx) => (
                    <tr key={sg.subject.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3.5 text-center text-slate-400 font-medium">{idx + 1}</td>
                      <td className="p-3.5 font-bold text-slate-900 dark:text-white">{sg.subject.name}</td>
                      <td className="p-3.5 text-center font-semibold">{sg.kkm}</td>
                      <td className="p-3.5 text-center font-extrabold text-blue-600 dark:text-blue-400">
                        {sg.avgScore ?? '-'}
                      </td>
                      <td className="p-3.5 text-center font-bold">
                        {sg.predikat}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          sg.status === 'Tuntas' ? 'bg-emerald-100 text-emerald-700' :
                          sg.status === 'Belum Tuntas' ? 'bg-rose-100 text-rose-700' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {sg.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Belum ada nilai yang diinput oleh guru untuk akun Anda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Export Leger Nilai PDF
  const handleExportLegerPdf = () => {
    const headers = ['No', 'Nama Siswa', 'NIS', ...activeComponents.map(c => `${c.name} (${c.weight}%)`), 'Nilai Akhir', 'Predikat'];
    const rows = classStudents.map((std, idx) => {
      const scores = activeComponents.map(c => {
        const raw = scoreMap[std.id]?.[c.id];
        return raw !== undefined && raw !== '' ? raw : '-';
      });
      const { finalScore, predikat } = calculateStudentResult(std.id);
      return [idx + 1, std.full_name, std.nis, ...scores, finalScore ?? '-', predikat];
    });

    exportToPdf(
      `Leger Nilai ${currentSubject?.name || ''} - ${currentClass?.name || ''}`,
      headers,
      rows,
      `leger_nilai_${currentClass?.name || ''}`
    );
  };

  const totalActiveWeight = activeComponents.reduce((sum, c) => sum + (Number(c.weight) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Controller */}
      <div className="clay-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-6 h-6 text-amber-500" />
              Pengolahan Nilai Akademik & Leger Nilai
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Perhitungan rata-rata & predikat otomatis berdasarkan bobot Nilai Harian, Nilai Praktek, Nilai STS, dan Nilai SAS
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isSiswa && (
              <>
                <button
                  onClick={() => setIsComponentModalOpen(true)}
                  disabled={!selectedSubjectId || !selectedClassId}
                  className="clay-btn-secondary text-xs py-2 px-3.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Settings className="w-4 h-4 text-blue-600" />
                  <span>Komponen & Bobot</span>
                </button>
                <button
                  onClick={handleSaveAllGrades}
                  disabled={!selectedSubjectId || !selectedClassId}
                  className="clay-btn-primary text-xs py-2 px-4 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Semua Nilai</span>
                </button>
              </>
            )}
            <button
              onClick={handleExportLegerPdf}
              disabled={!selectedSubjectId || !selectedClassId}
              className="clay-btn-secondary text-xs py-2 px-3.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer className="w-4 h-4 text-rose-600" />
              <span>Cetak Leger PDF</span>
            </button>
          </div>
        </div>

        {/* Filter Jenis Mapel (Wajib / Pilihan / dll) */}
        {accessibleSubjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-4 pt-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
              Jenis Mapel:
            </span>
            {(['Semua', 'Wajib', 'Pilihan', 'Peminatan', 'Muatan Lokal'] as const)
              .filter(cat => cat === 'Semua' || cat === 'Wajib' || cat === 'Pilihan' || accessibleSubjects.some(s => (s.category || 'Wajib') === cat))
              .map(cat => {
                const count = cat === 'Semua'
                  ? accessibleSubjects.length
                  : accessibleSubjects.filter(s => (s.category || 'Wajib') === cat).length;
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
          </div>
        )}

        {/* Filter Selection: Langkah 1 Pilih Mata Pelajaran -> Langkah 2 Pilih Kelas (Auto-Filter & Auto-Select) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold mr-1.5">
                1
              </span>
              Pilih Mata Pelajaran {isGuru && <span className="text-[10px] text-emerald-600 font-normal">(Diampu)</span>}
            </label>
            {accessibleSubjects.length > 0 ? (
              <select
                value={selectedSubjectId}
                onChange={(e) => handleSelectSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="">
                  {filteredSubjects.length > 0 ? '-- Pilih Mata Pelajaran --' : `-- Tidak ada mapel ${selectedCategory} --`}
                </option>
                {filteredSubjects.map((s) => {
                  const lvl = getSubjectTargetLevel(s);
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code}) — {s.category || 'Wajib'}{lvl ? ` • Kelas ${lvl}` : ''}
                    </option>
                  );
                })}
              </select>
            ) : (
              <div className="px-3.5 py-2.5 rounded-xl border border-dashed border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-700 dark:text-amber-300">
                Belum ada mata pelajaran yang diampu.
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold mr-1.5 ${
                  selectedSubjectId
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                }`}>
                  2
                </span>
                Pilih Rombel / Kelas
              </label>
              {currentSubject && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {subjectTargetLevel ? `Khusus Tingkat ${subjectTargetLevel}` : 'Semua Tingkat'} • {currentSubject.category || 'Wajib'}
                </span>
              )}
            </div>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={!selectedSubjectId || accessibleSubjects.length === 0}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:cursor-not-allowed"
            >
              <option value="">
                {selectedSubjectId ? '-- Pilih Rombel / Kelas --' : '-- Pilih Mata Pelajaran Terlebih Dahulu --'}
              </option>
              {filteredClasses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {currentSubject && filteredClasses.length === 1 && selectedClassId === filteredClasses[0].id && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                Otomatis dipilih: <b>{filteredClasses[0].name}</b> (sesuai mapel {currentSubject.name})
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Leger Nilai Matrix Table */}
      {accessibleSubjects.length === 0 ? (
        <div className="clay-card p-8 text-center text-slate-400 text-sm">
          Belum ada mata pelajaran yang diampu oleh akun Anda. Hubungi Administrator untuk menetapkan pengampu mata pelajaran.
        </div>
      ) : !selectedSubjectId ? (
        <div className="clay-card p-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto font-extrabold text-lg">
            1
          </div>
          <h3 className="font-bold text-sm sm:text-base text-slate-800 dark:text-white">
            Pilih Mata Pelajaran Terlebih Dahulu
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Silakan pilih mata pelajaran pada langkah <b>1</b> di atas, kemudian pilih rombel/kelas pada langkah <b>2</b> untuk mulai menginput nilai siswa.
          </p>
        </div>
      ) : !selectedClassId ? (
        <div className="clay-card p-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto font-extrabold text-lg">
            2
          </div>
          <h3 className="font-bold text-sm sm:text-base text-slate-800 dark:text-white">
            Pilih Rombel / Kelas
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Mata pelajaran <b>{currentSubject?.name}</b> telah dipilih. Silakan pilih rombel/kelas pada langkah <b>2</b> untuk menampilkan daftar siswa.
          </p>
        </div>
      ) : (
      <div className="clay-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Leger Nilai: {currentSubject?.name} — {currentClass?.name}
          </h3>
          <div className="flex items-center gap-2">
            <span className={`text-xs px-3 py-1 rounded-full font-bold ${
              totalActiveWeight === 100
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
            }`}>
              Total Bobot: {totalActiveWeight}%
            </span>
            <span className="text-xs px-3 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 font-bold">
              KKM: {kkm}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-800 text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3.5 w-12 text-center">No</th>
                <th className="p-3.5">Nama Siswa</th>
                <th className="p-3.5">NIS</th>
                {activeComponents.map((comp) => (
                  <th key={comp.id} className="p-3.5 text-center min-w-[115px]">
                    <div>
                      <span>{comp.name}</span>
                      <span className="block text-[10px] text-blue-600 dark:text-blue-400 font-semibold lowercase">
                        bobot {comp.weight}%
                      </span>
                    </div>
                  </th>
                ))}
                <th className="p-3.5 text-center font-bold text-blue-600">Rata-Rata / Nilai Akhir</th>
                <th className="p-3.5 text-center">Predikat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {classStudents.length > 0 ? classStudents.map((std, idx) => {
                const { finalScore, predikat, predikatColor } = calculateStudentResult(std.id);

                return (
                  <tr key={std.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-3.5 text-center text-xs text-slate-400 font-medium">{idx + 1}</td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">{std.full_name}</td>
                    <td className="p-3.5 text-xs text-slate-500">{std.nis}</td>

                    {/* Component Score Inputs */}
                    {activeComponents.map((comp) => {
                      const scoreVal = scoreMap[std.id]?.[comp.id] ?? '';
                      return (
                        <td key={comp.id} className="p-3.5 text-center">
                          {isSiswa ? (
                            <span className="font-bold">{scoreVal !== '' ? scoreVal : '-'}</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="any"
                              value={scoreVal}
                              placeholder=""
                              onChange={(e) => handleScoreChange(std.id, comp.id, e.target.value)}
                              className="w-16 px-2 py-1.5 text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-xs focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                            />
                          )}
                        </td>
                      );
                    })}

                    <td className="p-3.5 text-center font-extrabold text-sm text-blue-600 dark:text-blue-400">
                      {finalScore !== null ? finalScore : <span className="text-slate-400 font-medium">-</span>}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${predikatColor}`}>
                        {predikat}
                      </span>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={5 + activeComponents.length} className="p-8 text-center text-slate-400">
                    Belum ada peserta didik terdaftar di rombel ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Component & Weight Config Modal */}
      <Modal
        isOpen={isComponentModalOpen}
        onClose={() => setIsComponentModalOpen(false)}
        title="Pengaturan Bobot Penilaian"
        subtitle={`Konfigurasi komponen penilaian untuk ${currentSubject?.name || ''} — ${currentClass?.name || ''}`}
      >
        <div className="space-y-5">
          {/* Active Components List */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Komponen Aktif ({activeComponents.length}) • Total Bobot: {totalActiveWeight}%
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => ensureDefaultGradeComponents(selectedSubjectId, selectedClassId, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors"
                  title="Reset ke komponen default untuk kelas & mapel ini"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Kelas Ini</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyDefaultGradeComponentsToAll(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 text-[11px] font-bold text-blue-700 dark:text-blue-300 transition-colors"
                  title="Terapkan urutan Nilai Harian (20%), Nilai Praktek (20%), Nilai STS (25%), Nilai SAS (35%) ke semua kelas & semua mapel"
                >
                  <Layers className="w-3 h-3" />
                  <span>Terapkan Semua Kelas & Mapel</span>
                </button>
              </div>
            </div>

            {activeComponents.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {activeComponents.map((comp) => (
                  <div key={comp.id} className="flex items-center justify-between px-3 py-2 bg-slate-50/70 dark:bg-slate-800/40 text-xs">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{comp.name}</span>
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold text-[10px]">
                        Bobot {comp.weight}%
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteGradeComponent(comp.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title={`Hapus komponen ${comp.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center">
                Belum ada komponen penilaian. Klik "Reset Default" atau tambah di bawah.
              </div>
            )}
          </div>

          <form onSubmit={handleCreateComponent} className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tambah Komponen Baru
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Komponen Penilaian *
              </label>
              <input
                type="text"
                value={compName}
                onChange={(e) => setCompName(e.target.value)}
                placeholder="Contoh: Nilai Portofolio / Tugas Tambahan"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Jenis Asesmen *
                </label>
                <select
                  value={compType}
                  onChange={(e) => setCompType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none"
                >
                  <option value="tugas">Nilai Harian / Tugas</option>
                  <option value="praktik">Nilai Praktek</option>
                  <option value="uts">Nilai STS (Sumatif Tengah Semester)</option>
                  <option value="uas">Nilai SAS (Sumatif Akhir Semester)</option>
                  <option value="formatif">Formatif</option>
                  <option value="sumatif">Sumatif</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bobot Nilai (%) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={compWeight}
                  onChange={(e) => setCompWeight(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsComponentModalOpen(false)}
                className="clay-btn-secondary text-xs py-2 px-4"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="clay-btn-primary text-xs py-2 px-5"
              >
                Tambah Komponen
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};
