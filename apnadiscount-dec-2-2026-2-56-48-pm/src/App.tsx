/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, User } from 'firebase/auth';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { DealDetailModal } from './components/DealDetailModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { DEFAULT_SETTINGS, STARTER_DEALS } from './data/starterDeals';
import { auth } from './firebase';
import {
  submitPublicInquiry,
  subscribePublicDeals,
  subscribePublicSettings,
} from './services/firestoreService';
import {
  AffiliateSettings,
  ContactMessage,
  DealCategory,
  DealItem,
  PageView,
  StorePlatform,
} from './types/deal';

const AdminPage = lazy(() =>
  import('./components/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AboutPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.PrivacyPage }))
);
const AffiliateDisclosurePage = lazy(() =>
  import('./components/InfoPages').then((m) => ({ default: m.AffiliateDisclosurePage }))
);

const PAGE_TITLES: Record<PageView, string> = {
  home: 'ApnaDiscount – Curated Amazon & Flipkart Deals in India',
  about: 'About Us – ApnaDiscount',
  contact: 'Contact Us – ApnaDiscount',
  privacy: 'Privacy Policy – ApnaDiscount',
  disclosure: 'Affiliate Disclosure – ApnaDiscount',
};

function checkIsAdminPath(): boolean {
  const normalized = window.location.pathname.replace(/\/+$/, '');
  return normalized === '/admin';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => checkIsAdminPath());
  const [activePage, setActivePage] = useState<PageView>('home');

  // Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Firestore real-time catalog & settings
  const [firestoreDeals, setFirestoreDeals] = useState<DealItem[]>([]);
  const [dealsLoading, setDealsLoading] = useState<boolean>(true);
  const [settings, setSettings] = useState<AffiliateSettings>(DEFAULT_SETTINGS);

  // Storefront filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStore, setSelectedStore] = useState<StorePlatform | 'All'>('All');
  const [selectedCategory, setSelectedCategory] = useState<DealCategory | 'All'>('All');
  const [selectedCollection, setSelectedCollection] = useState<
    'all' | 'best' | 'latest' | 'trending'
  >('all');

  // Detail modal
  const [selectedDeal, setSelectedDeal] = useState<DealItem | null>(null);

  // Sync browser back/forward navigation between / and /admin
  useEffect(() => {
    const handlePopState = () => {
      setIsAdminRoute(checkIsAdminPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Public Firestore deals & settings subscriptions
  useEffect(() => {
    const unsubDeals = subscribePublicDeals(
      (items) => {
        setFirestoreDeals(items);
        setDealsLoading(false);
      },
      () => {
        setDealsLoading(false);
      }
    );
    const unsubSettings = subscribePublicSettings(setSettings);
    return () => {
      unsubDeals();
      unsubSettings();
    };
  }, []);

  // Public catalog falls back to starter reference items only until the admin initializes Firestore
  const publicDeals = useMemo(() => {
    if (firestoreDeals.length > 0 || settings.catalogInitialized) {
      return firestoreDeals;
    }
    return STARTER_DEALS;
  }, [firestoreDeals, settings.catalogInitialized]);

  // Dynamic SEO title & canonical link update
  useEffect(() => {
    document.title = isAdminRoute
      ? 'Admin Login – ApnaDiscount'
      : PAGE_TITLES[activePage];
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [activePage, isAdminRoute]);

  const handleNavigate = (page: PageView, sectionId?: string) => {
    if (isAdminRoute) {
      window.history.pushState({}, '', '/');
      setIsAdminRoute(false);
    }

    if (
      page === 'home' &&
      sectionId &&
      ['best-deals', 'latest-deals', 'trending-products', 'amazon-deals', 'flipkart-deals'].includes(
        sectionId
      )
    ) {
      setSearchQuery('');
      setSelectedStore('All');
      setSelectedCategory('All');
      setSelectedCollection('all');
    }

    setActivePage(page);
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleQuickFilter = (opts: {
    store?: StorePlatform | 'All';
    category?: DealCategory | 'All';
    collection?: 'all' | 'best' | 'latest' | 'trending';
  }) => {
    if (opts.store !== undefined) setSelectedStore(opts.store);
    if (opts.category !== undefined) setSelectedCategory(opts.category);
    if (opts.collection !== undefined) setSelectedCollection(opts.collection);
    handleNavigate('home', 'deals-catalog');
  };

  const handleSubmitContactMessage = async (
    payload: Omit<ContactMessage, 'id' | 'createdAt' | 'resolved'>
  ) => {
    await submitPublicInquiry(payload);
  };

  // --- SEPARATE ADMIN PANEL (/admin) ---
  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-600">
            Loading Admin Panel...
          </div>
        }
      >
        <AdminPage
          user={user}
          authLoading={authLoading}
          deals={firestoreDeals}
          settings={settings}
          onExitAdmin={() => handleNavigate('home')}
        />
      </Suspense>
    );
  }

  // --- PUBLIC USER PANEL (/) ---
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header activePage={activePage} onNavigate={handleNavigate} />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            deals={publicDeals}
            loadingDeals={dealsLoading && firestoreDeals.length === 0}
            settings={settings}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedStore={selectedStore}
            onStoreChange={setSelectedStore}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            selectedCollection={selectedCollection}
            onCollectionChange={setSelectedCollection}
            onSelectDeal={setSelectedDeal}
          />
        )}

        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-sm text-slate-500">
              Loading page...
            </div>
          }
        >
          {activePage === 'about' && <AboutPage onNavigate={handleNavigate} />}

          {activePage === 'contact' && (
            <ContactPage onSubmitMessage={handleSubmitContactMessage} />
          )}

          {activePage === 'privacy' && <PrivacyPage onNavigate={handleNavigate} />}

          {activePage === 'disclosure' && (
            <AffiliateDisclosurePage onNavigate={handleNavigate} />
          )}
        </Suspense>
      </main>

      <Footer onNavigate={handleNavigate} onQuickFilter={handleQuickFilter} />

      <DealDetailModal
        deal={selectedDeal}
        settings={settings}
        onClose={() => setSelectedDeal(null)}
      />
    </div>
  );
}
