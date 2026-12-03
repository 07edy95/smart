import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ClassRoom, Profile, Teacher, Student } from '../types/database';
import { uploadToHostinger } from '../lib/hostingerApi';

// Format Date as DD-MM-YYYY
export function formatDate(dateStr?: string | Date | null): string {
  if (!dateStr) return '-';
  const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  if (isNaN(date.getTime())) return '-';
  
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

// Format DateTime
export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '-';
  
  const formattedDate = formatDate(date);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${formattedDate} ${hours}:${minutes} WIB`;
}

// Format Currency IDR
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Generate username dari nama lengkap (nama tanpa spasi, huruf kecil semua)
export function generateUsername(fullName: string): string {
  if (!fullName) return '';
  // Ambil nama sebelum gelar (contoh "Budi Santoso, M.Pd." -> "Budi Santoso")
  const baseName = fullName.split(',')[0].trim();
  // Hilangkan spasi dan tanda baca, jadikan huruf kecil semua
  return baseName.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Default password berdasarkan peran pengguna
export function getDefaultPassword(role: 'admin' | 'guru' | 'siswa'): string {
  if (role === 'guru') return '123@Guru';
  if (role === 'siswa') return '123@Siswa';
  return '123@Admin';
}

// Export data to Excel (.xlsx)
export function exportToExcel(data: any[], fileName: string, sheetName: string = 'Sheet1') {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${fileName}_${formatDate(new Date())}.xlsx`);
}

// Export data to PDF report
export function exportToPdf(
  title: string, 
  headers: string[], 
  rows: (string | number)[][], 
  fileName: string,
  schoolName: string = 'SMA Medanggili Ciruas'
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header banner
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(schoolName.toUpperCase(), 14, 15);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text(`LAPORAN: ${title.toUpperCase()}`, 14, 22);
  doc.setFontSize(9);
  doc.text(`Dicetak pada: ${formatDateTime(new Date().toISOString())}`, 14, 28);
  
  // Separator line
  doc.setDrawColor(203, 213, 225);
  doc.line(14, 31, 196, 31);

  // Table
  autoTable(doc, {
    startY: 35,
    head: [headers],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 138], // Navy Blue #1E3A8A
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  doc.save(`${fileName}_${formatDate(new Date())}.pdf`);
}

// Parse Excel file to JSON
export async function parseExcelFile(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet);
        resolve(json);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsBinaryString(file);
  });
}

/**
 * Normalisasi dan pencarian rombel/kelas secara cerdas & tahan kesalahan (fuzzy matching)
 * Menangani format: "X MIPA 1", "Kelas X MIPA 1", "X-MIPA-1", "X-1", "x mipa 1", dsb.
 */
export function resolveClass(
  rawInput?: string | null,
  classes: ClassRoom[] = [],
  fallbackClassId?: string | null
): ClassRoom | undefined {
  if (!classes || classes.length === 0) return undefined;

  // 1. Jika rawInput kosong atau null, gunakan fallbackClassId jika valid
  if (!rawInput || !rawInput.trim()) {
    if (fallbackClassId) {
      return classes.find(c => c.id === fallbackClassId);
    }
    return undefined;
  }

  const clean = rawInput.trim();
  const lower = clean.toLowerCase();

  // 2. Pencocokan langsung dengan ID kelas
  const byId = classes.find(c => c.id === clean);
  if (byId) return byId;

  // 3. Pencocokan eksak dengan Name atau Code
  const directMatch = classes.find(c => 
    c.name.toLowerCase() === lower || 
    c.code.toLowerCase() === lower
  );
  if (directMatch) return directMatch;

  // 4. Normalisasi string (hilangkan kata "kelas", "rombel", spasi, tanda minus, underscore)
  const normalize = (str: string) => 
    str.toLowerCase()
       .replace(/kelas\s*/gi, '')
       .replace(/rombel\s*/gi, '')
       .replace(/[^a-z0-9]/gi, '');

  const normInput = normalize(clean);
  if (normInput) {
    const byNorm = classes.find(c => 
      normalize(c.name) === normInput || 
      normalize(c.code) === normInput
    );
    if (byNorm) return byNorm;
  }

  // 5. Pencocokan substring (misal "X-1" cocok dengan "Kelas X-1" atau "X-1")
  const bySubstring = classes.find(c => {
    const normName = normalize(c.name);
    const normCode = normalize(c.code);
    return (normInput && normName.includes(normInput)) || 
           (normInput && normInput.includes(normName)) ||
           (normInput && normCode.includes(normInput));
  });
  if (bySubstring) return bySubstring;

  // 6. Jika tidak ditemukan kecocokan dari nama teks, gunakan fallbackClassId
  if (fallbackClassId) {
    const fallback = classes.find(c => c.id === fallbackClassId);
    if (fallback) return fallback;
  }

  return undefined;
}

/**
 * Urutan baku komponen penilaian:
 * 1. Nilai Harian -> 2. Nilai Praktek -> 3. Nilai STS -> 4. Nilai SAS -> komponen lainnya
 */
export function getGradeComponentOrder(comp: { name?: string; type?: string; id?: string }): number {
  const name = (comp.name || '').toLowerCase().trim();
  const id = (comp.id || '').toLowerCase();
  const type = (comp.type || '').toLowerCase();

  if (name === 'nilai harian' || id.endsWith('-harian') || name.includes('harian')) return 1;
  if (name === 'nilai praktek' || name === 'nilai praktik' || id.endsWith('-praktek') || name.includes('praktek') || name.includes('praktik')) return 2;
  if (name === 'nilai sts' || id.endsWith('-sts') || name.includes('sts') || name.includes('pts') || name.includes('tengah semester')) return 3;
  if (name === 'nilai sas' || id.endsWith('-sas') || name.includes('sas') || name.includes('pas') || name.includes('akhir semester')) return 4;

  if (type === 'tugas') return 5;
  if (type === 'praktik') return 6;
  if (type === 'uts' || type === 'pts') return 7;
  if (type === 'uas' || type === 'pas') return 8;
  if (type === 'formatif') return 9;
  if (type === 'sumatif') return 10;

  return 99;
}

export function sortGradeComponents<T extends { name?: string; type?: string; id?: string }>(components: T[]): T[] {
  return [...components].sort((a, b) => {
    const orderA = getGradeComponentOrder(a);
    const orderB = getGradeComponentOrder(b);
    if (orderA !== orderB) return orderA - orderB;
    return (a.name || '').localeCompare(b.name || '');
  });
}

/**
 * Ekstrak tingkat kelas ('X' | 'XI' | 'XII') dari string tingkat, nama, atau kode mapel/kelas.
 * Memeriksa XII sebelum XI sebelum X agar tidak salah cocok.
 */
export function normalizeGradeLevelToken(text?: string | null): 'X' | 'XI' | 'XII' | null {
  if (!text) return null;
  const upper = text.toUpperCase().trim();
  if (!upper || upper === 'SEMUA') return null;

  if (upper === 'XII' || upper === '12') return 'XII';
  if (upper === 'XI' || upper === '11') return 'XI';
  if (upper === 'X' || upper === '10') return 'X';

  // Cek token Romawi (XII, XI, X) yang dibatasi pemisah kata/tanda baca
  if (/(?:^|[\s\-_/.,()])XII(?=$|[\s\-_/.,()])/.test(upper)) return 'XII';
  if (/(?:^|[\s\-_/.,()])XI(?=$|[\s\-_/.,()])/.test(upper)) return 'XI';
  if (/(?:^|[\s\-_/.,()])X(?=$|[\s\-_/.,()])/.test(upper)) return 'X';

  // Cek frasa "KELAS 12/11/10"
  if (/KELAS\s*12\b/.test(upper)) return 'XII';
  if (/KELAS\s*11\b/.test(upper)) return 'XI';
  if (/KELAS\s*10\b/.test(upper)) return 'X';

  return null;
}

/**
 * Tentukan tingkat kelas target ('X' | 'XI' | 'XII' | null) dari sebuah mata pelajaran.
 * Memprioritaskan grade_level jika spesifik (X/XI/XII), lalu nama & kode mapel (mis. "Sosiologi XI", "BI-XI").
 */
export function getSubjectTargetLevel(subject?: { grade_level?: string; name?: string; code?: string } | null): 'X' | 'XI' | 'XII' | null {
  if (!subject) return null;
  const fromField = normalizeGradeLevelToken(subject.grade_level);
  if (fromField) return fromField;

  const fromName = normalizeGradeLevelToken(subject.name);
  if (fromName) return fromName;

  const fromCode = normalizeGradeLevelToken(subject.code);
  if (fromCode) return fromCode;

  return null;
}

/**
 * Saring daftar kelas berdasarkan mata pelajaran terpilih (tingkat kelas & jenis mapel).
 */
export function filterClassesForSubject(
  subject: { grade_level?: string; name?: string; code?: string; category?: string } | null | undefined,
  classes: ClassRoom[]
): ClassRoom[] {
  if (!subject) return [];
  const targetLevel = getSubjectTargetLevel(subject);
  if (!targetLevel) {
    return classes;
  }

  const matched = classes.filter(cls => {
    const clsLevel =
      normalizeGradeLevelToken(cls.grade_level) ||
      normalizeGradeLevelToken(cls.name) ||
      normalizeGradeLevelToken(cls.code);
    return clsLevel === targetLevel;
  });

  // Fallback ke semua kelas jika belum ada rombel yang cocok tingkatnya agar dropdown tidak buntu
  return matched.length > 0 ? matched : classes;
}

/**
 * Mengambil URL avatar efektif untuk pengguna saat ini (Admin, Guru, maupun Siswa)
 */
export function getUserAvatarUrl(
  currentUser?: Profile | null,
  teacherProfile?: Teacher | null,
  studentProfile?: Student | null
): string {
  const name = currentUser?.full_name || teacherProfile?.full_name || studentProfile?.full_name || 'User';
  const raw =
    currentUser?.avatar_url ||
    teacherProfile?.photo_url ||
    studentProfile?.photo_url;

  if (raw && raw.trim() && !raw.includes('images.unsplash.com/photo-1534528741775-53994a69daeb')) {
    return raw;
  }

  // Jika pengguna masih memakai foto default lama atau belum upload, tetap kembalikan fallback rapi
  if (raw && raw.trim()) return raw;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff&size=200`;
}

/**
 * Kompres & ubah ukuran gambar profil di sisi klien (maksimal 512x512 px) sebelum diunggah
 */
export function compressImageFile(file: File, maxDim = 512, quality = 0.85): Promise<File> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      resolve(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const ext = outputType === 'image/png' ? 'png' : 'jpg';
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'avatar';
            resolve(new File([blob], `${baseName}.${ext}`, { type: outputType }));
          },
          outputType,
          quality
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

/**
 * Validasi, kompres, dan unggah foto profil ke server Hostinger (/api/upload.php)
 * dengan fallback otomatis ke DataURL jika offline.
 */
export async function uploadProfilePhoto(file: File): Promise<{ url: string | null; error?: string }> {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!validTypes.includes(file.type.toLowerCase())) {
    return { url: null, error: 'Format gambar harus JPG, PNG, atau WebP.' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { url: null, error: 'Ukuran foto maksimal 10 MB.' };
  }

  const compressed = await compressImageFile(file, 512, 0.85);
  const res = await uploadToHostinger('avatars', compressed);
  if (!res.url) {
    return { url: null, error: res.error?.message || 'Gagal mengunggah foto profil.' };
  }
  return { url: res.url };
}

