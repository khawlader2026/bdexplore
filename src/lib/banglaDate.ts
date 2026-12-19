import { toBengaliDigits } from '../data/districts';

const BANGLA_MONTHS = [
  'বৈশাখ',
  'জ্যৈষ্ঠ',
  'আষাঢ়',
  'শ্রাবণ',
  'ভাদ্র',
  'আশ্বিন',
  'কার্তিক',
  'অগ্রহায়ণ',
  'পৌষ',
  'মাঘ',
  'ফাল্গুন',
  'চৈত্র',
];

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the revised Bangladesh Bangla Academy calendar date string (e.g., "৪ পৌষ ১৪৩৩ বঙ্গাব্দ").
 */
export function getBanglaCalendarDate(date: Date = new Date()): string {
  const gYear = date.getFullYear();
  const gMonth = date.getMonth(); // 0-indexed
  const gDay = date.getDate();

  // Pohela Boishakh starts on April 14
  const boishakhStart = new Date(gYear, 3, 14);
  const current = new Date(gYear, gMonth, gDay);

  let bYear: number;
  let dayOffset: number;

  if (current >= boishakhStart) {
    bYear = gYear - 593;
    dayOffset = Math.floor((current.getTime() - boishakhStart.getTime()) / 86400000);
  } else {
    bYear = gYear - 594;
    const prevBoishakh = new Date(gYear - 1, 3, 14);
    dayOffset = Math.floor((current.getTime() - prevBoishakh.getTime()) / 86400000);
  }

  // Revised calendar month lengths (since 2019): first 6 months = 31 days, next 5 = 30 days (Falgun 30 in leap year)
  const falgunDays = isGregorianLeapYear(bYear + 594) ? 30 : 29;
  const monthDays = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];

  let mIdx = 0;
  let remaining = dayOffset;
  while (mIdx < 11 && remaining >= monthDays[mIdx]) {
    remaining -= monthDays[mIdx];
    mIdx++;
  }

  const bDay = remaining + 1;
  return `${toBengaliDigits(bDay)} ${BANGLA_MONTHS[mIdx]} ${toBengaliDigits(bYear)} বঙ্গাব্দ`;
}
