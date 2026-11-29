import { createContext, useContext, useState } from 'react';

const translations = {
  en: {
    home: 'Home', submit: 'Submit Complaint', track: 'Track Complaint', help: 'Help',
    login: 'Login', register: 'Register', logout: 'Logout', dashboard: 'Dashboard',
    notifications: 'Notifications', raise: 'Raise a Complaint',
    heroTitle: "Speak up. We’ll take it from here.",
    heroDesc: 'A simple and transparent platform to report issues, reach the right university authorities, and track every step toward resolution.',
  },
  hi: {
    home: 'होम', submit: 'शिकायत दर्ज करें', track: 'शिकायत ट्रैक करें', help: 'मदद',
    login: 'लॉगिन', register: 'रजिस्टर', logout: 'लॉगआउट', dashboard: 'डैशबोर्ड',
    notifications: 'सूचनाएं', raise: 'शिकायत दर्ज करें',
    heroTitle: 'बोलिए। आगे हम संभालते हैं।',
    heroDesc: 'समस्याएं रिपोर्ट करने, सही विश्वविद्यालय अधिकारियों तक पहुंचने और समाधान तक हर कदम ट्रैक करने का एक सरल मंच।',
  },
  bn: {
    home: 'হোম', submit: 'অভিযোগ জানান', track: 'অভিযোগ ট্র্যাক করুন', help: 'সাহায্য',
    login: 'লগইন', register: 'রেজিস্টার', logout: 'লগআউট', dashboard: 'ড্যাশবোর্ড',
    notifications: 'বিজ্ঞপ্তি', raise: 'অভিযোগ জানান',
    heroTitle: 'বলুন। বাকিটা আমরা দেখছি।',
    heroDesc: 'সমস্যা রিপোর্ট করা, সঠিক বিশ্ববিদ্যালয় কর্তৃপক্ষের কাছে পৌঁছানো এবং সমাধান পর্যন্ত প্রতিটি ধাপ ট্র্যাক করার একটি সহজ প্ল্যাটফর্ম।',
  },
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('resolveit_lang') || 'en');
  const setLanguage = (l) => { localStorage.setItem('resolveit_lang', l); setLang(l); };
  const t = (key) => (translations[lang] && translations[lang][key]) || translations.en[key] || key;
  return <I18nContext.Provider value={{ lang, setLanguage, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() { return useContext(I18nContext); }