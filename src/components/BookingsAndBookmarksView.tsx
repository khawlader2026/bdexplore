import React, { useMemo, useState } from 'react';
import {
  BedDouble,
  Bookmark,
  Calendar,
  MapPin,
  Star,
  Award,
  XCircle,
  CheckCircle2,
  Search,
  X,
} from 'lucide-react';
import type { District, HotelOption } from '../data/types';
import type { HotelBookingRecord, QuizAttemptRecord } from '../lib/firebase';
import { formatBdt, toBengaliDigits } from '../data/districts';
import { DIVISIONS } from '../data/divisions';

interface BookingsAndBookmarksViewProps {
  districts: District[];
  bookmarkedIds: Set<string>;
  bookings: HotelBookingRecord[];
  quizAttempts: QuizAttemptRecord[];
  isSignedIn: boolean;
  onSelectDistrict: (district: District) => void;
  onToggleBookmark: (district: District) => void;
  onOpenBookingModal: (district: District, hotel: HotelOption) => void;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onSignIn: () => void;
}

export const BookingsAndBookmarksView: React.FC<BookingsAndBookmarksViewProps> = ({
  districts,
  bookmarkedIds,
  bookings,
  quizAttempts,
  isSignedIn,
  onSelectDistrict,
  onToggleBookmark,
  onOpenBookingModal,
  onCancelBooking,
  onSignIn,
}) => {
  const [hotelDivision, setHotelDivision] = useState<string>('all');
  const [hotelSearch, setHotelSearch] = useState<string>('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const bookmarkedDistricts = useMemo(
    () => districts.filter((d) => bookmarkedIds.has(d.id)),
    [districts, bookmarkedIds],
  );

  const allHotels = useMemo(() => {
    return districts.flatMap((d) =>
      d.hotels.map((h) => ({
        district: d,
        hotel: h,
      })),
    );
  }, [districts]);

  const filteredHotels = useMemo(() => {
    const q = hotelSearch.trim().toLowerCase();
    return allHotels
      .filter(({ district, hotel }) => {
        const matchesDiv = hotelDivision === 'all' || district.division === hotelDivision;
        const matchesSearch =
          !q ||
          district.nameBn.includes(q) ||
          district.nameEn.toLowerCase().includes(q) ||
          hotel.nameBn.toLowerCase().includes(q) ||
          hotel.areaBn.toLowerCase().includes(q);
        return matchesDiv && matchesSearch;
      })
      .slice(0, 12);
  }, [allHotels, hotelDivision, hotelSearch]);

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-16">
      {/* Section 1: Bookmarked Favorite Districts */}
      <section id="bookmarks-section" className="scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 mb-6 border-b border-emerald-400/15">
          <div>
            <div className="text-xs text-amber-400 font-medium">ব্যক্তিগত ভ্রমণ সংকলন</div>
            <h2 className="text-2xl md:text-3xl font-bold text-[#ECF5F1] mt-1">
              প্রিয় জেলার বুকমার্ক
            </h2>
            <p className="text-sm text-[#9CB3AA] mt-1">
              আপনার সংরক্ষিত ভ্রমণ-তালিকা ({toBengaliDigits(bookmarkedDistricts.length)}টি জেলা)
            </p>
          </div>
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-xl btn-3d-surface text-emerald-300 text-xs font-medium cursor-pointer"
            >
              ক্লাউডে সেভ রাখতে গুগল সাইন-ইন করুন
            </button>
          )}
        </div>

        {bookmarkedDistricts.length === 0 ? (
          <div className="surface-3d rounded-2xl p-10 text-center">
            <Bookmark className="w-8 h-8 text-emerald-400/50 mx-auto mb-2" />
            <p className="text-sm font-medium text-[#ECF5F1]">
              এখনও কোনো জেলা বুকমার্ক করা হয়নি
            </p>
            <p className="text-xs text-[#9CB3AA] mt-1">
              যেকোনো জেলার কার্ড বা ৩ডি মানচিত্র থেকে বুকমার্ক আইকনে ক্লিক করে এখানে সংরক্ষণ করুন।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
            {bookmarkedDistricts.map((d) => (
              <div
                key={d.id}
                className="card-3d rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#9CB3AA]">
                    <span>{d.divisionBn} বিভাগ</span>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(d)}
                      aria-label={`${d.nameBn} বুকমার্ক সরান`}
                      className="p-1.5 rounded-lg hover:bg-amber-500/15 cursor-pointer"
                    >
                      <Bookmark className="w-4 h-4 fill-amber-400 text-amber-400" />
                    </button>
                  </div>
                  <h3 className="text-lg font-semibold mt-1 text-[#ECF5F1]">{d.nameBn}</h3>
                  <p className="text-xs text-[#9CB3AA] mt-1 line-clamp-2 leading-relaxed">
                    {d.taglineBn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDistrict(d)}
                  className="mt-4 w-full py-2 rounded-xl btn-3d-surface hover:text-emerald-300 text-xs font-medium text-[#ECF5F1] cursor-pointer"
                >
                  মানচিত্র ও বিস্তারিত দেখুন
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Hotel & Resort Booking Catalog + User Reservations */}
      <section id="booking-section" className="scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 mb-6 border-b border-emerald-400/15">
          <div>
            <div className="text-xs text-emerald-400 font-medium">স্থানীয় হোটেল ও রিসোর্ট নেটওয়ার্ক</div>
            <h2 className="text-2xl md:text-3xl font-bold text-[#ECF5F1] mt-1">
              হোটেল ও রিসোর্ট বুকিং
            </h2>
            <p className="text-sm text-[#9CB3AA] mt-1">
              ৬৪ জেলার স্থানীয় হোটেল, পর্যটন মোটেল ও ইকো-রিসোর্টে সরাসরি রুম সংরক্ষণ করুন
            </p>
          </div>
        </div>

        {bookings.length > 0 && (
          <div className="mb-8 surface-3d rounded-2xl p-5 md:p-6">
            <h3 className="text-base font-semibold mb-4 flex items-center gap-2 text-[#ECF5F1]">
              <BedDouble className="w-4 h-4 text-emerald-400" />
              <span>আপনার বুকিং তালিকা ({toBengaliDigits(bookings.length)})</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bookings.map((bk) => (
                <div
                  key={bk.id}
                  className="p-4 rounded-xl well-3d flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#9CB3AA]">{bk.districtNameBn}</span>
                      {bk.status === 'confirmed' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> নিশ্চিত
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                          <XCircle className="w-3.5 h-3.5" /> বাতিলকৃত
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-base mt-1 text-[#ECF5F1]">{bk.hotelName}</h4>
                    <div className="text-xs text-[#9CB3AA] mt-1 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {bk.checkIn} → {bk.checkOut}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {toBengaliDigits(bk.rooms)} রুম ({bk.roomType})
                      </span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-emerald-400/15 flex items-center justify-between gap-2">
                    <div className="font-mono-num font-semibold text-emerald-400">
                      {formatBdt(bk.totalPriceBdt)}
                    </div>
                    {bk.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={cancellingId === bk.id}
                        onClick={() => handleCancel(bk.id)}
                        className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-950/60 text-xs font-medium transition-colors cursor-pointer"
                      >
                        {cancellingId === bk.id ? 'বাতিল হচ্ছে...' : 'বুকিং বাতিল করুন'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hotel Segmented Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="well-3d rounded-2xl p-1 flex items-center gap-1 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setHotelDivision('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                hotelDivision === 'all'
                  ? 'btn-3d-emerald text-white'
                  : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
              }`}
            >
              সব বিভাগ
            </button>
            {DIVISIONS.map((div) => (
              <button
                key={div.id}
                type="button"
                onClick={() => setHotelDivision(div.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  hotelDivision === div.id
                    ? 'btn-3d-emerald text-white'
                    : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
                }`}
              >
                {div.nameBn}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#9CB3AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={hotelSearch}
              onChange={(e) => setHotelSearch(e.target.value)}
              placeholder="হোটেল বা জেলার নাম খুঁজুন..."
              className="w-full pl-9 pr-8 py-2.5 rounded-xl well-3d text-sm text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-emerald-400"
            />
            {hotelSearch && (
              <button
                type="button"
                onClick={() => setHotelSearch('')}
                aria-label="হোটেল অনুসন্ধান মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CB3AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 3D Hotel Cards */}
        {filteredHotels.length === 0 ? (
          <div className="surface-3d rounded-2xl p-10 text-center space-y-2">
            <BedDouble className="w-8 h-8 text-emerald-400/50 mx-auto" />
            <p className="text-sm font-medium text-[#ECF5F1]">কোনো হোটেল পাওয়া যায়নি</p>
            <button
              type="button"
              onClick={() => {
                setHotelDivision('all');
                setHotelSearch('');
              }}
              className="mt-2 px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-medium cursor-pointer"
            >
              সব হোটেল দেখান
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 perspective-stage">
            {filteredHotels.map(({ district, hotel }) => (
              <div
                key={hotel.id}
                className="card-3d rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#9CB3AA]">
                    <span>
                      {district.nameBn} · {hotel.typeBn}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-400 font-medium font-mono-num">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {toBengaliDigits(hotel.rating)}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold mt-1.5 text-[#ECF5F1]">{hotel.nameBn}</h3>
                  <div className="text-xs text-[#9CB3AA] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">{hotel.areaBn}</span>
                  </div>
                  <p className="text-sm text-[#9CB3AA] mt-2.5 line-clamp-2 leading-relaxed">
                    {hotel.descriptionBn}
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-emerald-400/10 text-xs text-[#9CB3AA]/85">
                    {hotel.amenitiesBn.slice(0, 3).join(' · ')}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-emerald-400/15 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#9CB3AA]">প্রতি রাত শুরু</div>
                    <div className="text-lg font-bold text-emerald-400 font-mono-num">
                      {formatBdt(hotel.pricePerNightBdt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(district, hotel)}
                    className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    রুম বুক করুন
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {quizAttempts.length > 0 && (
        <section className="surface-3d rounded-2xl p-5 md:p-6">
          <h3 className="text-base font-semibold mb-4 flex items-center gap-2 text-[#ECF5F1]">
            <Award className="w-4 h-4 text-amber-400" />
            <span>আপনার সাম্প্রতিক কুইজ স্কোর</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {quizAttempts.slice(0, 8).map((qa) => (
              <div
                key={qa.id}
                className="p-3.5 rounded-xl well-3d flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-medium text-[#ECF5F1]">{qa.districtNameBn}</div>
                  <div className="text-xs text-[#9CB3AA] font-mono-num">
                    {toBengaliDigits(qa.score)} / {toBengaliDigits(qa.totalQuestions)} সঠিক
                  </div>
                </div>
                <div className="text-base font-bold text-emerald-400 font-mono-num">
                  {toBengaliDigits(qa.percentage)}%
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
