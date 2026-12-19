import React, { useRef, useState } from 'react';
import { Check, Download, HardDrive, Upload } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

const BACKUP_KEYS = [
  'bd64_visited',
  'bd64_food_tasted',
  'bd64_bookmarks',
  'bd64_bookings',
  'bd64_quiz_attempts',
  'bd64_trip',
  'bd64_origin',
  'bd64_travel_diary',
  'bd64_passport_holder_name',
  'bd64_passport_holder_font',
  'bd64_poster_theme',
  'bd64_trip_settlement_v1',
  'bd64_packing_checked_v1',
  'bd64_packing_custom_v1',
] as const;

interface DataBackupCardProps {
  onRestored: () => void;
}

export const DataBackupCard: React.FC<DataBackupCardProps> = ({ onRestored }) => {
  const { tr } = useLanguage();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{ kind: 'idle' | 'ok' | 'err'; msg: string }>({
    kind: 'idle',
    msg: '',
  });

  const handleExport = () => {
    try {
      const data: Record<string, string> = {};
      for (const key of BACKUP_KEYS) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          data[key] = val;
        }
      }
      const payload = {
        app: 'bangladesh-64',
        version: 1,
        exportedAt: new Date().toISOString(),
        data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bangladesh64-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus({
        kind: 'ok',
        msg: tr('ব্যাকআপ ফাইল ডাউনলোড সম্পন্ন হয়েছে!', 'Backup file downloaded!'),
      });
    } catch {
      setStatus({
        kind: 'err',
        msg: tr('ব্যাকআপ তৈরি করা যায়নি।', 'Could not create backup file.'),
      });
    }
  };

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () =>
      setStatus({
        kind: 'err',
        msg: tr('ফাইলটি পড়া যায়নি।', 'Failed to read file.'),
      });
    reader.onload = () => {
      try {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        const parsed = JSON.parse(raw) as { app?: string; data?: Record<string, unknown> };
        if (!parsed || parsed.app !== 'bangladesh-64' || !parsed.data || typeof parsed.data !== 'object') {
          setStatus({
            kind: 'err',
            msg: tr('সঠিক বাংলাদেশ ৬৪ ব্যাকআপ ফাইল নির্বাচন করুন।', 'Invalid Bangladesh 64 backup file.'),
          });
          return;
        }

        const allowed = new Set<string>(BACKUP_KEYS);
        let count = 0;
        for (const [k, v] of Object.entries(parsed.data)) {
          if (allowed.has(k) && typeof v === 'string') {
            localStorage.setItem(k, v);
            count++;
          }
        }

        if (count === 0) {
          setStatus({
            kind: 'err',
            msg: tr('ফাইলে রিস্টোর করার মতো কোনো তথ্য পাওয়া যায়নি।', 'No valid records found in backup.'),
          });
          return;
        }

        onRestored();
        setStatus({
          kind: 'ok',
          msg: tr(
            'সব ভ্রমণ তথ্য সফলভাবে রিস্টোর হয়েছে!',
            'Travel data restored successfully!',
          ),
        });
      } catch {
        setStatus({
          kind: 'err',
          msg: tr('ব্যাকআপ ফাইলটি ক্ষতিগ্রস্ত বা অবৈধ JSON।', 'Backup file is corrupted or invalid JSON.'),
        });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="surface-3d rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full border border-emerald-400/35 bg-emerald-500/12 flex items-center justify-center shrink-0">
          <HardDrive className="w-5 h-5 text-emerald-300" />
        </div>
        <div>
          <h3 className="text-base font-bold text-[#ECF5F1]">
            {tr('ডেটা ব্যাকআপ ও রিস্টোর (JSON)', 'Data Backup & Restore (JSON)')}
          </h3>
          <p className="text-xs text-[#9CB3AA] mt-0.5 max-w-xl">
            {tr(
              'আপনার ভ্রমণ স্ট্যাম্প, ফুড চেকলিস্ট, ডায়েরি ও ছবি এবং খরচের হিসাব এক ক্লিকে ফাইল হিসেবে সংরক্ষণ বা অন্য ডিভাইসে রিস্টোর করুন।',
              'Export or restore your passport stamps, food checklist, diary entries, and trip expenses locally in one click.',
            )}
          </p>
          {status.kind !== 'idle' && (
            <p
              className={`text-xs font-medium mt-1.5 inline-flex items-center gap-1 ${
                status.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {status.kind === 'ok' && <Check className="w-3.5 h-3.5" />}
              <span>{status.msg}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportChange}
        />
        <button
          type="button"
          onClick={handleExport}
          className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{tr('ব্যাকআপ ডাউনলোড', 'Export JSON')}</span>
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="px-4 py-2 rounded-xl btn-3d-surface text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{tr('ফাইল রিস্টোর', 'Restore JSON')}</span>
        </button>
      </div>
    </div>
  );
};
