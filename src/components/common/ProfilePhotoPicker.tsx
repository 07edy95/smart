import React, { useRef, useState } from 'react';
import { Camera, Loader2, Trash2, Upload } from 'lucide-react';
import { uploadProfilePhoto } from '../../utils/helpers';

interface ProfilePhotoPickerProps {
  photoUrl?: string;
  fullName?: string;
  onChange: (url: string) => void;
  onError?: (message: string) => void;
  size?: 'md' | 'lg';
  hint?: string;
}

export const ProfilePhotoPicker: React.FC<ProfilePhotoPickerProps> = ({
  photoUrl,
  fullName = 'Pengguna',
  onChange,
  onError,
  size = 'md',
  hint = 'Format JPG, PNG, atau WebP (maks. 10 MB)',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || 'User')}&background=2563EB&color=fff&size=200`;
  const displayUrl = photoUrl && photoUrl.trim() ? photoUrl : fallbackUrl;

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploading(true);
    try {
      const result = await uploadProfilePhoto(file);
      if (result.url) {
        onChange(result.url);
      } else if (result.error && onError) {
        onError(result.error);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const dimensionClass = size === 'lg' ? 'w-20 h-20' : 'w-16 h-16';

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative group flex-shrink-0">
        <img
          src={displayUrl}
          alt={fullName}
          className={`${dimensionClass} rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-md bg-slate-100 dark:bg-slate-800`}
        />
        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          title="Unggah / Ganti Foto Profil"
          className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-md border-2 border-white dark:border-slate-800 transition-transform active:scale-95 disabled:opacity-60"
        >
          {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="space-y-1.5 flex-1 min-w-[180px]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="clay-btn-secondary text-xs py-1.5 px-3 disabled:opacity-60"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>Mengunggah...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5 text-blue-600" />
                <span>{photoUrl ? 'Ganti Foto' : 'Unggah Foto Profil'}</span>
              </>
            )}
          </button>

          {photoUrl && (
            <button
              type="button"
              disabled={isUploading}
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              title="Hapus foto profil"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-400">{hint}</p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileSelected}
        className="hidden"
      />
    </div>
  );
};
