import React, { useCallback, useEffect, useState } from 'react';
import { Award, RefreshCw, Trophy } from 'lucide-react';
import { fetchTopExplorers, type LeaderboardEntryRecord } from '../lib/firebase';
import { toBengaliDigits } from '../data/districts';
import { useLanguage } from '../lib/i18n';

interface ExplorerLeaderboardCardProps {
  currentUserId?: string;
  currentVisitedCount: number;
  refreshSignal: number;
  onSignIn?: () => void;
}

export const ExplorerLeaderboardCard: React.FC<ExplorerLeaderboardCardProps> = ({
  currentUserId,
  currentVisitedCount,
  refreshSignal,
  onSignIn,
}) => {
  const { lang, tr, num } = useLanguage();
  const [entries, setEntries] = useState<LeaderboardEntryRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setHasError(false);
    try {
      const list = await fetchTopExplorers(10);
      setEntries(list);
    } catch {
      setHasError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard, refreshSignal]);

  return (
    <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-amber-400/45 bg-amber-500/12 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
              {tr('শীর্ষ বাংলাদেশ অভিযাত্রী লিডারবোর্ড', 'Top Bangladesh Explorers')}
            </h3>
            <p className="text-xs text-[#9CB3AA]">
              {tr(
                'গুগল সাইন-ইনকৃত ভ্রমণকারীদের ভ্রমণকৃত জেলার র‍্যাংকিং (কোনো ব্যক্তিগত ইমেইল বা ফোন প্রকাশ হয় না)',
                'Public ranking by visited districts for signed-in explorers (zero PII)',
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadLeaderboard}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl well-3d text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{tr('রিফ্রেশ', 'Refresh')}</span>
        </button>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-[#9CB3AA]">
          {tr('লিডারবোর্ড তথ্য লোড হচ্ছে...', 'Loading rankings...')}
        </div>
      ) : hasError ? (
        <div className="py-6 text-center text-xs text-amber-300">
          {tr(
            'লিডারবোর্ড লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।',
            'Could not load the explorer leaderboard right now.',
          )}
        </div>
      ) : entries.length === 0 ? (
        <div className="well-3d rounded-xl p-6 text-center space-y-2.5">
          <p className="text-sm font-medium text-[#ECF5F1]">
            {tr(
              'এখনো কেউ লিডারবোর্ডে যুক্ত হননি — প্রথম অভিযাত্রী হোন আপনি!',
              'No explorers on the board yet — be the first to sync your passport!',
            )}
          </p>
          <p className="text-xs text-[#9CB3AA]">
            {tr(
              `আপনার বর্তমান অগ্রগতি: ${toBengaliDigits(currentVisitedCount)} / ৬৪ জেলা`,
              `Your current progress: ${currentVisitedCount} / 64 districts`,
            )}
          </p>
          {!currentUserId && onSignIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="mt-1 px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold cursor-pointer"
            >
              {tr('গুগল সাইন-ইন করে যুক্ত হোন', 'Sign In to Join Leaderboard')}
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-emerald-400/12">
          {entries.map((entry, idx) => {
            const isMe = Boolean(currentUserId && entry.userId === currentUserId);
            const medalTone =
              idx === 0
                ? 'text-amber-300 border-amber-400/55 bg-amber-500/15'
                : idx === 1
                  ? 'text-slate-200 border-slate-300/40 bg-slate-400/10'
                  : idx === 2
                    ? 'text-orange-300 border-orange-400/40 bg-orange-500/10'
                    : 'text-[#9CB3AA] border-emerald-400/20 bg-white/5';

            return (
              <div
                key={entry.userId}
                className={`py-3 px-2 flex items-center justify-between gap-3 rounded-xl transition-colors ${
                  isMe ? 'bg-emerald-500/10' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full border font-mono-num text-xs font-bold flex items-center justify-center shrink-0 ${medalTone}`}
                  >
                    {num(idx + 1)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#ECF5F1] truncate flex items-center gap-2">
                      <span className="truncate">{entry.displayName}</span>
                      {isMe && (
                        <span className="text-[10px] font-medium text-emerald-300">
                          {tr('(আপনি)', '(You)')}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#9CB3AA] flex items-center gap-2 truncate">
                      <span className="truncate">{entry.rankTitleBn}</span>
                      {entry.badgesCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-300/90 shrink-0">
                            <Award className="w-3 h-3" />
                            <span>
                              {lang === 'bn'
                                ? `${toBengaliDigits(entry.badgesCount)} ব্যাজ`
                                : `${entry.badgesCount} badges`}
                            </span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-sm font-bold font-mono-num text-emerald-300">
                    {num(entry.visitedCount)} / {num(64)}
                  </div>
                  <div className="w-20 h-1 bg-white/10 rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-amber-400"
                      style={{
                        width: `${Math.max(3, Math.round((entry.visitedCount / 64) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
