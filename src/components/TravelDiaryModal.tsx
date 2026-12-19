import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Calendar, Camera, Trash2, X } from 'lucide-react';
import type { District } from '../data/types';

export interface TravelDiaryEntry {
  note: string;
  date: string;
  photoDataUrl?: string;
}

interface TravelDiaryModalProps {
  district: District | null;
  entry?: TravelDiaryEntry;
  onClose: () => void;
  onSave: (districtId: string, entry: TravelDiaryEntry) => void;
  onDelete: (districtId: string) => void;
}

function compressMemoryPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error('ছবিটি লোড করা যায়নি'));
      img.onload = () => {
        const maxW = 540;
        const maxH = 380;
        const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
        const w = Math.max(1, Math.round(img.naturalWidth * ratio));
        const h = Math.max(1, Math.round(img.naturalHeight * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ক্যানভাস তৈরি হয়নি'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export const TravelDiaryModal: React.FC<TravelDiaryModalProps> = ({
  district,
  entry,
  onClose,
  onSave,
  onDelete,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [note, setNote] = useState(entry?.note ?? '');
  const [date, setDate] = useState(entry?.date ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState(entry?.photoDataUrl ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!district) return;
    setNote(entry?.note ?? '');
    setDate(entry?.date ?? new Date().toISOString().slice(0, 10));
    setPhotoDataUrl(entry?.photoDataUrl ?? '');
    setError('');
  }, [district, entry]);

  if (!district) return null;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('অনুগ্রহ করে JPG, PNG বা WEBP ছবি নির্বাচন করুন।');
      return;
    }
    try {
      setError('');
      const compressed = await compressMemoryPhoto(file);
      setPhotoDataUrl(compressed);
    } catch {
      setError('ছবিটি সংরক্ষণ করা যায়নি। অন্য ছবি দিয়ে চেষ্টা করুন।');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim() && !photoDataUrl) {
      setError('অনুগ্রহ করে অন্তত একটি ছোট স্মৃতি বা ছবি যুক্ত করুন।');
      return;
    }
    onSave(district.id, {
      note: note.trim(),
      date,
      photoDataUrl: photoDataUrl || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${district.nameBn} ভ্রমণ স্মৃতি ডায়েরি`}
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl surface-3d-brass p-5 md:p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl well-3d flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-amber-300" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-[#ECF5F1]">
                {district.nameBn} — ভ্রমণ স্মৃতি ডায়েরি
              </h3>
              <p className="text-xs text-[#9CB3AA]">
                {district.divisionBn} বিভাগ · আপনার ব্যক্তিগত নোট ও পছন্দের ছবি
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg well-3d flex items-center justify-center text-[#9CB3AA] hover:text-white cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Memory Photo Slot */}
        <div className="space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
          />
          {photoDataUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-amber-400/25">
              <img
                src={photoDataUrl}
                alt={`${district.nameBn} স্মৃতির ছবি`}
                className="w-full h-48 object-cover"
              />
              <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-black/75 text-amber-200 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>বদলান</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl('')}
                  className="px-2.5 py-1 rounded-lg bg-black/75 text-rose-300 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>সরান</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full py-6 rounded-xl border border-dashed border-amber-400/30 bg-[#05140F]/70 hover:border-amber-300/60 transition-colors flex flex-col items-center justify-center gap-1.5 text-xs text-amber-200/85 cursor-pointer"
            >
              <Camera className="w-5 h-5 text-amber-300" />
              <span>এই ভ্রমণের ১টি পছন্দের ছবি যুক্ত করুন</span>
            </button>
          )}
        </div>

        {/* Date Input */}
        <div className="space-y-1.5">
          <label
            htmlFor="diary-visit-date"
            className="text-xs font-medium text-amber-200 inline-flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>ভ্রমণের তারিখ</span>
          </label>
          <input
            id="diary-visit-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl well-3d text-sm text-[#ECF5F1] focus:outline-none focus:border-amber-400/60"
          />
        </div>

        {/* Short Memory Note */}
        <div className="space-y-1.5">
          <label htmlFor="diary-note" className="text-xs font-medium text-amber-200 block">
            সংক্ষিপ্ত স্মৃতি বা অনুভূতি
          </label>
          <textarea
            id="diary-note"
            rows={3}
            maxLength={240}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="যেমন: সকালের কুয়াশায় পাহাড় আর নদীর দৃশ্যটা অসাধারণ ছিল..."
            className="w-full px-3.5 py-2.5 rounded-xl well-3d text-sm text-[#ECF5F1] placeholder:text-[#9CB3AA]/50 focus:outline-none focus:border-amber-400/60 resize-none"
          />
        </div>

        {error && <p className="text-xs text-rose-300">{error}</p>}

        <div className="flex items-center justify-between gap-3 pt-1">
          {entry ? (
            <button
              type="button"
              onClick={() => {
                onDelete(district.id);
                onClose();
              }}
              className="px-3 py-2 rounded-xl well-3d text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>মুছে ফেলুন</span>
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl well-3d text-xs text-[#9CB3AA] hover:text-white cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold cursor-pointer"
            >
              সংরক্ষণ করুন
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
