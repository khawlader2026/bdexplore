import React, { useEffect, useState } from 'react';
import {
  Camera,
  MessageSquare,
  Send,
  Star,
  Trash2,
  MapPin,
  Calendar,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { District } from '../data/types';
import {
  createDistrictReviewInFirestore,
  deleteDistrictReviewFromFirestore,
  fetchDistrictReviews,
  type DistrictReviewRecord,
} from '../lib/firebase';
import { useLanguage } from '../lib/i18n';

interface DistrictReviewsSectionProps {
  district: District;
  user: User | null;
  onSignIn: () => void;
}

const LOCAL_REVIEWS_PREFIX = 'bd64_reviews_';
const LOCAL_PHOTO_PREFIX = 'bd64_review_photo_';

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 560;
        const scale = Math.min(1, maxW / Math.max(1, img.width));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const DistrictReviewsSection: React.FC<DistrictReviewsSectionProps> = ({
  district,
  user,
  onSignIn,
}) => {
  const { lang, tr, num } = useLanguage();
  const [reviews, setReviews] = useState<DistrictReviewRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [rating, setRating] = useState<number>(5);
  const [authorName, setAuthorName] = useState<string>(user?.displayName || '');
  const [visitedSpot, setVisitedSpot] = useState<string>(
    district.attractions[0]?.nameBn ?? '',
  );
  const [visitSeason, setVisitSeason] = useState<string>('শীতকাল (নভেম্বর - ফেব্রুয়ারি)');
  const [comment, setComment] = useState<string>('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName);
    }
  }, [user, authorName]);

  useEffect(() => {
    setVisitedSpot(district.attractions[0]?.nameBn ?? '');
    let active = true;
    setLoading(true);

    const loadLocalReviews = (): DistrictReviewRecord[] => {
      try {
        const raw = localStorage.getItem(`${LOCAL_REVIEWS_PREFIX}${district.id}`);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    };

    const attachLocalPhotos = (list: DistrictReviewRecord[]): DistrictReviewRecord[] => {
      return list.map((item) => {
        if (item.localPhotoDataUrl) return item;
        try {
          const savedPhoto = localStorage.getItem(`${LOCAL_PHOTO_PREFIX}${item.id}`);
          return savedPhoto ? { ...item, localPhotoDataUrl: savedPhoto } : item;
        } catch {
          return item;
        }
      });
    };

    fetchDistrictReviews(district.id)
      .then((cloudList) => {
        if (!active) return;
        const localList = loadLocalReviews();
        const merged = [...cloudList, ...localList.filter((l) => !cloudList.some((c) => c.id === l.id))];
        setReviews(attachLocalPhotos(merged));
      })
      .catch(() => {
        if (!active) return;
        setReviews(attachLocalPhotos(loadLocalReviews()));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [district]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhotoPreview(compressed);
    } catch {
      setErrorMsg(tr('ছবি প্রক্রিয়া করা যায়নি।', 'Unable to process selected image.'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setErrorMsg(
        tr(
          'অনুগ্রহ করে অন্তত ৩ অক্ষরের অভিজ্ঞতা লিখুন।',
          'Please write at least 3 characters about your visit.',
        ),
      );
      return;
    }

    setSubmitting(true);
    try {
      const displayAuthor = (authorName.trim() || user?.displayName || tr('ভ্রমণকারী', 'Traveler')).slice(0, 60);
      let newId = `local_rev_${Date.now()}`;

      if (user) {
        newId = await createDistrictReviewInFirestore(user.uid, {
          districtId: district.id,
          authorName: displayAuthor,
          rating,
          comment: trimmed,
          visitedSpot,
          visitSeason,
        });
      }

      if (photoPreview) {
        try {
          localStorage.setItem(`${LOCAL_PHOTO_PREFIX}${newId}`, photoPreview);
        } catch {
          // Ignore quota issues for optional preview thumbnail
        }
      }

      const newRecord: DistrictReviewRecord = {
        id: newId,
        userId: user?.uid ?? 'guest',
        districtId: district.id,
        authorName: displayAuthor,
        rating,
        comment: trimmed,
        visitedSpot: visitedSpot || undefined,
        visitSeason: visitSeason || undefined,
        createdAt: new Date().toISOString(),
        localPhotoDataUrl: photoPreview || undefined,
      };

      setReviews((prev) => [newRecord, ...prev]);

      if (!user) {
        const key = `${LOCAL_REVIEWS_PREFIX}${district.id}`;
        try {
          const existing: DistrictReviewRecord[] = JSON.parse(localStorage.getItem(key) || '[]');
          localStorage.setItem(key, JSON.stringify([newRecord, ...existing].slice(0, 20)));
        } catch {
          // Ignore
        }
      }

      setComment('');
      setPhotoPreview('');
    } catch {
      setErrorMsg(tr('রিভিউ সংরক্ষণ করা যায়নি।', 'Could not save review right now.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (review: DistrictReviewRecord) => {
    try {
      if (user && review.userId === user.uid && !review.id.startsWith('local_')) {
        await deleteDistrictReviewFromFirestore(district.id, review.id);
      }
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      if (review.id.startsWith('local_')) {
        const key = `${LOCAL_REVIEWS_PREFIX}${district.id}`;
        const existing: DistrictReviewRecord[] = JSON.parse(localStorage.getItem(key) || '[]');
        localStorage.setItem(
          key,
          JSON.stringify(existing.filter((r) => r.id !== review.id)),
        );
      }
      localStorage.removeItem(`${LOCAL_PHOTO_PREFIX}${review.id}`);
    } catch {
      // Ignore
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="space-y-6">
      {/* Review Composer */}
      <form onSubmit={handleSubmit} className="surface-3d rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-[#ECF5F1] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>
                {lang === 'bn'
                  ? `${district.nameBn} ভ্রমণ অভিজ্ঞতা ও ছবি শেয়ার করুন`
                  : `Share Your ${district.nameEn} Travel Review & Photo`}
              </span>
            </h3>
            <p className="text-xs text-[#9CB3AA] mt-0.5">
              {user
                ? tr(
                    'আপনার রিভিউ সরাসরি ক্লাউডে সবার জন্য প্রকাশিত হবে',
                    'Your review is published live for fellow travelers',
                  )
                : tr(
                    'ক্লাউডে সবার সাথে শেয়ার করতে চাইলে গুগল লগইন করুন (অথবা এই ডিভাইসে সংরক্ষণ করুন)',
                    'Sign in with Google to publish globally, or save locally on this device',
                  )}
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-1.5 rounded-xl btn-3d-surface text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              {tr('গুগল লগইন', 'Google Sign-In')}
            </button>
          )}
        </div>

        {/* Star Rating + Name + Spot */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="font-medium text-[#9CB3AA] mb-1.5">
              {tr('আপনার রেটিং', 'Your Rating')}
            </div>
            <div className="flex items-center gap-1.5 well-3d rounded-xl px-3 py-2">
              {[1, 2, 3, 4, 5].map((starVal) => (
                <button
                  key={starVal}
                  type="button"
                  onClick={() => setRating(starVal)}
                  aria-label={`${starVal} stars`}
                  className="p-0.5 cursor-pointer"
                >
                  <Star
                    className={`w-5 h-5 transition-colors ${
                      starVal <= rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-[#9CB3AA]/40'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-auto font-mono-num font-semibold text-amber-300">
                {num(rating)}/৫
              </span>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#9CB3AA] mb-1.5">
              {tr('আপনার নাম', 'Your Name')}
            </label>
            <input
              type="text"
              value={authorName}
              maxLength={60}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={tr('ভ্রমণকারীর নাম', 'Traveler name')}
              className="w-full px-3 py-2.5 rounded-xl well-3d text-sm text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="block font-medium text-[#9CB3AA] mb-1.5">
              {tr('ভ্রমণকৃত স্থান', 'Visited Attraction')}
            </label>
            <select
              value={visitedSpot}
              onChange={(e) => setVisitedSpot(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl well-3d text-sm text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
            >
              {district.attractions.map((a) => (
                <option key={a.id} value={a.nameBn} className="bg-[#0B1713] text-[#ECF5F1]">
                  {a.nameBn}
                </option>
              ))}
              <option value={tr('পুরো জেলা ভ্রমণ', 'Full District Tour')} className="bg-[#0B1713] text-[#ECF5F1]">
                {tr('পুরো জেলা ভ্রমণ', 'Full District Tour')}
              </option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-medium text-[#9CB3AA] mb-1.5">
              {tr('আপনার অভিজ্ঞতা ও ভ্রমণ পরামর্শ', 'Experience & Practical Tips')}
            </label>
            <textarea
              rows={3}
              value={comment}
              maxLength={500}
              onChange={(e) => setComment(e.target.value)}
              placeholder={tr(
                'যাতায়াতের বর্তমান অবস্থা, সেরা সময়, খাবারের স্বাদ বা বাজেট টিপস লিখুন...',
                'Share transport notes, food recommendations, best visiting time, or budget tips...',
              )}
              className="w-full px-3.5 py-2.5 rounded-xl well-3d text-sm text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-emerald-400 resize-none"
            />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-medium text-[#9CB3AA] mb-1.5">
                {tr('ভ্রমণের মৌসুম', 'Season Visited')}
              </label>
              <select
                value={visitSeason}
                onChange={(e) => setVisitSeason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl well-3d text-xs text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
              >
                <option value="শীতকাল (নভেম্বর - ফেব্রুয়ারি)" className="bg-[#0B1713]">
                  {tr('শীতকাল (নভেম্বর - ফেব্রুয়ারি)', 'Winter (Nov - Feb)')}
                </option>
                <option value="বর্ষাকাল (জুন - আগস্ট)" className="bg-[#0B1713]">
                  {tr('বর্ষাকাল (জুন - আগস্ট)', 'Monsoon (Jun - Aug)')}
                </option>
                <option value="শরৎ ও হেমন্ত (সেপ্টেম্বর - অক্টোবর)" className="bg-[#0B1713]">
                  {tr('শরৎ ও হেমন্ত (সেপ্টেম্বর - অক্টোবর)', 'Autumn (Sep - Oct)')}
                </option>
                <option value="গ্রীষ্ম ও বসন্ত (মার্চ - মে)" className="bg-[#0B1713]">
                  {tr('গ্রীষ্ম ও বসন্ত (মার্চ - মে)', 'Summer / Spring (Mar - May)')}
                </option>
              </select>
            </div>

            <label className="w-full px-3 py-2.5 rounded-xl btn-3d-surface text-xs font-medium text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer">
              <Camera className="w-4 h-4" />
              <span>
                {photoPreview
                  ? tr('ছবি পরিবর্তন করুন', 'Change Photo')
                  : tr('নিজের তোলা ছবি যুক্ত করুন', 'Attach Travel Photo')}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {photoPreview && (
          <div className="flex items-center gap-3 p-2.5 rounded-xl well-3d">
            <img
              src={photoPreview}
              alt="Preview"
              className="w-20 h-14 object-cover rounded-lg"
            />
            <div className="text-xs text-[#9CB3AA] flex-1">
              {tr('আপনার ডিভাইস থেকে ছবি সংযুক্ত করা হয়েছে', 'Photo thumbnail attached cleanly')}
            </div>
            <button
              type="button"
              onClick={() => setPhotoPreview('')}
              className="text-xs text-rose-400 hover:underline cursor-pointer"
            >
              {tr('সরান', 'Remove')}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl btn-3d-emerald text-white text-xs md:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {submitting
                ? tr('প্রকাশ হচ্ছে...', 'Publishing...')
                : tr('অভিজ্ঞতা প্রকাশ করুন', 'Post Review')}
            </span>
          </button>
        </div>
      </form>

      {/* Published Reviews List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-semibold text-[#ECF5F1]">
            {tr('ভ্রমণকারীদের রিভিউ ও পরামর্শ', 'Community Traveler Reviews')} ({num(reviews.length)})
          </h4>
          {avgRating && (
            <div className="text-xs font-mono-num text-amber-300 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>
                {tr('গড় রেটিং:', 'Average:')} {num(avgRating)} / {num(5)}
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="surface-3d rounded-2xl p-8 text-center text-xs text-[#9CB3AA]">
            {tr('ভ্রমণকারীদের রিভিউ লোড হচ্ছে...', 'Loading traveler reviews...')}
          </div>
        ) : reviews.length === 0 ? (
          <div className="surface-3d rounded-2xl p-8 text-center space-y-1.5">
            <MessageSquare className="w-7 h-7 text-emerald-400/50 mx-auto" />
            <p className="text-sm font-medium text-[#ECF5F1]">
              {tr(
                `${district.nameBn} জেলায় এখনো কোনো কমিউনিটি রিভিউ যোগ হয়নি`,
                `No traveler reviews yet for ${district.nameEn}`,
              )}
            </p>
            <p className="text-xs text-[#9CB3AA]">
              {tr(
                'ওপরের ফর্ম থেকে প্রথম ভ্রমণকারী হিসেবে আপনার অভিজ্ঞতা শেয়ার করুন।',
                'Be the first traveler to share tips or photos using the form above.',
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => {
              const canDelete =
                (user && rev.userId === user.uid) || rev.userId === 'guest';
              return (
                <div
                  key={rev.id}
                  className="card-3d rounded-2xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-[#ECF5F1]">
                          {rev.authorName}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`w-3.5 h-3.5 ${
                                idx < rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[#9CB3AA]/30'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev)}
                          aria-label="Delete review"
                          className="p-1.5 rounded-lg text-[#9CB3AA] hover:text-rose-400 hover:bg-rose-950/50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {rev.localPhotoDataUrl && (
                      <img
                        src={rev.localPhotoDataUrl}
                        alt={rev.visitedSpot || district.nameBn}
                        className="w-full h-36 object-cover rounded-xl border border-emerald-400/15"
                      />
                    )}

                    <p className="text-sm text-[#ECF5F1]/90 leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-emerald-400/12 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9CB3AA]">
                    {rev.visitedSpot && (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <MapPin className="w-3 h-3" />
                        {rev.visitedSpot}
                      </span>
                    )}
                    {rev.visitSeason && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {rev.visitSeason}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
