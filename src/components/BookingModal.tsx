import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Calendar,
  Users,
  BedDouble,
  CheckCircle2,
  Star,
  MapPin,
} from 'lucide-react';
import type { District, HotelOption } from '../data/types';
import { formatBdt, toBengaliDigits } from '../data/districts';

interface BookingModalProps {
  district: District;
  hotel: HotelOption;
  userDisplayName?: string | null;
  onClose: () => void;
  onConfirmBooking: (data: {
    districtId: string;
    districtNameBn: string;
    hotelId: string;
    hotelName: string;
    roomType: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    rooms: number;
    totalPriceBdt: number;
    guestName: string;
    contactPhone: string;
    specialRequests?: string;
  }) => Promise<void>;
}

function getDefaultDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

export const BookingModal: React.FC<BookingModalProps> = ({
  district,
  hotel,
  userDisplayName,
  onClose,
  onConfirmBooking,
}) => {
  const [roomType, setRoomType] = useState<string>(hotel.roomTypesBn[0] ?? 'ডিলাক্স কক্ষ');
  const [checkIn, setCheckIn] = useState<string>(getDefaultDate(3));
  const [checkOut, setCheckOut] = useState<string>(getDefaultDate(5));
  const [guests, setGuests] = useState<number>(2);
  const [rooms, setRooms] = useState<number>(1);
  const [guestName, setGuestName] = useState<string>(userDisplayName || '');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmed, setConfirmed] = useState<boolean>(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const nights = useMemo(() => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }, [checkIn, checkOut]);

  const roomMultiplier = hotel.roomTypesBn.indexOf(roomType) > 0 ? 1.25 : 1;
  const totalPriceBdt = Math.round(hotel.pricePerNightBdt * roomMultiplier * nights * rooms);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!guestName.trim()) {
      setErrorMsg('অনুগ্রহ করে অতিথির পূর্ণ নাম লিখুন।');
      return;
    }
    if (contactPhone.trim().length < 6) {
      setErrorMsg('অনুগ্রহ করে সঠিক মোবাইল নম্বর দিন।');
      return;
    }
    if (new Date(checkOut) <= new Date(checkIn)) {
      setErrorMsg('চেক-আউট তারিখ চেক-ইন তারিখের পরে হতে হবে।');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmBooking({
        districtId: district.id,
        districtNameBn: district.nameBn,
        hotelId: hotel.id,
        hotelName: hotel.nameBn,
        roomType,
        checkIn,
        checkOut,
        guests,
        rooms,
        totalPriceBdt,
        guestName: guestName.trim(),
        contactPhone: contactPhone.trim(),
        specialRequests: specialRequests.trim() || undefined,
      });
      setConfirmed(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'বুকিং সম্পন্ন করতে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#030907]/85 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${hotel.nameBn} বুকিং`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        className="surface-3d text-[#ECF5F1] rounded-2xl max-w-xl w-full overflow-hidden my-auto"
      >
        <div className="px-6 py-4 bg-[#081511] border-b border-emerald-400/15 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs text-[#9CB3AA] flex items-center gap-1.5">
              <span>{district.nameBn}</span>
              <span aria-hidden="true">·</span>
              <span>{hotel.typeBn}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-amber-400 font-medium font-mono-num">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {toBengaliDigits(hotel.rating)}
              </span>
            </div>
            <h3 className="text-lg font-semibold mt-0.5 text-[#ECF5F1]">{hotel.nameBn}</h3>
            <p className="text-xs text-[#9CB3AA] flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>{hotel.areaBn}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-2 rounded-xl btn-3d-surface text-[#9CB3AA] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h4 className="text-xl font-semibold text-[#ECF5F1]">বুকিং নিশ্চিত হয়েছে!</h4>
            <p className="text-sm text-[#9CB3AA] mt-2">
              {hotel.nameBn} ({district.nameBn})-এ {toBengaliDigits(nights)} রাতের জন্য{' '}
              {toBengaliDigits(rooms)}টি {roomType} সংরক্ষিত হয়েছে।
            </p>
            <div className="mt-5 p-4 rounded-xl well-3d text-sm flex items-center justify-between">
              <span className="text-[#9CB3AA]">সর্বমোট বিল</span>
              <span className="text-lg font-semibold text-emerald-400 font-mono-num">
                {formatBdt(totalPriceBdt)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full py-3 rounded-xl btn-3d-emerald text-white font-medium cursor-pointer"
            >
              সম্পন্ন
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                  চেক-ইন তারিখ
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#9CB3AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={checkIn}
                    min={getDefaultDate(0)}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl well-3d text-sm text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                  চেক-আউট তারিখ
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#9CB3AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl well-3d text-sm text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                  কক্ষের ধরন
                </label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl well-3d text-sm text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
                >
                  {hotel.roomTypesBn.map((rt) => (
                    <option key={rt} value={rt} className="bg-[#0B1713] text-[#ECF5F1]">
                      {rt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                  রুম সংখ্যা
                </label>
                <div className="relative">
                  <BedDouble className="w-4 h-4 text-[#9CB3AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rooms}
                    onChange={(e) => setRooms(Math.max(1, Math.min(10, Number(e.target.value))))}
                    className="w-full pl-9 pr-3 py-2 rounded-xl well-3d text-sm font-mono-num text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                  অতিথি সংখ্যা
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-[#9CB3AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={guests}
                    onChange={(e) => setGuests(Math.max(1, Math.min(20, Number(e.target.value))))}
                    className="w-full pl-9 pr-3 py-2 rounded-xl well-3d text-sm font-mono-num text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                  অতিথির নাম
                </label>
                <input
                  type="text"
                  placeholder="আপনার পূর্ণ নাম"
                  value={guestName}
                  maxLength={100}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl well-3d text-sm text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-emerald-400"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                  মোবাইল নম্বর
                </label>
                <input
                  type="tel"
                  placeholder="01XXXXXXXXX"
                  value={contactPhone}
                  maxLength={24}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl well-3d text-sm font-mono-num text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-emerald-400"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CB3AA] mb-1.5">
                বিশেষ অনুরোধ (ঐচ্ছিক)
              </label>
              <input
                type="text"
                placeholder="যেমন: লেট চেক-ইন, নন-স্মোকিং রুম, নৌ-ভ্রমণ গাইড..."
                value={specialRequests}
                maxLength={300}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="w-full px-3 py-2 rounded-xl well-3d text-sm text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-400/40 text-rose-200 text-xs">
                {errorMsg}
              </div>
            )}

            <div className="p-4 rounded-xl well-3d flex items-center justify-between gap-4">
              <div className="text-xs text-[#9CB3AA]">
                <div>
                  {toBengaliDigits(nights)} রাত × {toBengaliDigits(rooms)} রুম ({roomType})
                </div>
                <div className="mt-0.5">ভ্যাট ও সার্ভিস চার্জ অন্তর্ভুক্ত</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#9CB3AA]">মোট মূল্য</div>
                <div className="text-xl font-bold text-emerald-400 font-mono-num">
                  {formatBdt(totalPriceBdt)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl btn-3d-surface text-sm font-medium text-[#ECF5F1] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl btn-3d-emerald disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? 'সংরক্ষণ হচ্ছে...' : 'বুকিং নিশ্চিত করুন'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
};
