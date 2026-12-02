import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_IMAGE_MAP, STUDIO_IMAGE_PRESETS } from '../data/starterDeals';
import { auth, googleProvider } from '../firebase';
import {
  compressImageFile,
  deleteDealFromFirestore,
  deleteInquiryFromFirestore,
  saveAffiliateSettingsToFirestore,
  saveDealToFirestore,
  seedStarterDealsToFirestore,
  subscribeAdminInquiries,
  toggleDealFlagInFirestore,
  updateInquiryResolvedInFirestore,
  verifyAdminAccess,
} from '../services/firestoreService';
import {
  AffiliateSettings,
  ContactMessage,
  DealCategory,
  DealItem,
  PricingMode,
  StorePlatform,
} from '../types/deal';
import {
  ALL_CATEGORIES,
  buildAffiliateUrl,
  calculateDiscount,
  formatINR,
  sanitizeHttpUrl,
  sanitizeImageSrc,
} from '../utils/deals';
import { ProductImage } from './ProductImage';

interface AdminPageProps {
  user: User | null;
  authLoading: boolean;
  deals: DealItem[];
  settings: AffiliateSettings;
  onExitAdmin: () => void;
}

type AdminTab = 'products' | 'settings' | 'messages';

interface DealDraft {
  id?: string;
  title: string;
  brand: string;
  store: StorePlatform;
  category: DealCategory;
  highlight: string;
  description: string;
  imageUrl: string;
  pricingMode: PricingMode;
  dealPrice: string;
  mrp: string;
  affiliateUrl: string;
  isBestDeal: boolean;
  isLatest: boolean;
  isTrending: boolean;
  lastChecked: string;
}

const getEmptyDraft = (): DealDraft => ({
  title: '',
  brand: '',
  store: 'Amazon',
  category: 'Mobiles',
  highlight: '',
  description: '',
  imageUrl: CATEGORY_IMAGE_MAP.Mobiles,
  pricingMode: 'verified',
  dealPrice: '',
  mrp: '',
  affiliateUrl: '',
  isBestDeal: false,
  isLatest: true,
  isTrending: false,
  lastChecked: 'Dec 2026',
});

export function AdminPage({
  user,
  authLoading,
  deals,
  settings,
  onExitAdmin,
}: AdminPageProps) {
  const [verifyingAdmin, setVerifyingAdmin] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStoreFilter, setAdminStoreFilter] = useState<StorePlatform | 'All'>('All');
  const [adminCategoryFilter, setAdminCategoryFilter] = useState<DealCategory | 'All'>('All');

  const [inquiries, setInquiries] = useState<ContactMessage[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DealDraft>(getEmptyDraft());
  const [formError, setFormError] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [confirmRestore, setConfirmRestore] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const [amazonTagInput, setAmazonTagInput] = useState(settings.amazonTag);
  const [flipkartAffInput, setFlipkartAffInput] = useState(settings.flipkartAffId);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const seededOnceRef = useRef(false);

  useEffect(() => {
    setAmazonTagInput(settings.amazonTag);
    setFlipkartAffInput(settings.flipkartAffId);
  }, [settings.amazonTag, settings.flipkartAffId]);

  // Verify server-side admin authorization whenever auth user changes
  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      if (!user) {
        setIsAuthorizedAdmin(false);
        setVerifyingAdmin(false);
        return;
      }

      setVerifyingAdmin(true);
      setAuthError('');
      const ok = await verifyAdminAccess();
      if (!active) return;

      if (ok) {
        setIsAuthorizedAdmin(true);
      } else {
        setIsAuthorizedAdmin(false);
        setAuthError('Access denied. This account is not authorized for the ApnaDiscount Admin Panel.');
        await signOut(auth);
      }
      setVerifyingAdmin(false);
    }

    checkAdmin();
    return () => {
      active = false;
    };
  }, [user]);

  // Auto-seed starter deals into Firestore once on first authorized admin session if empty & uninitialized
  useEffect(() => {
    if (!isAuthorizedAdmin || !user || seededOnceRef.current) return;
    if (!settings.catalogInitialized && deals.length === 0) {
      seededOnceRef.current = true;
      seedStarterDealsToFirestore(user.uid, new Set(), settings)
        .then((count) => {
          if (count > 0) {
            showNotice(`Initialized Firestore with ${count} starter deals.`);
          }
        })
        .catch(() => {
          // Handled via ErrorBoundary or notice
        });
    }
  }, [isAuthorizedAdmin, user, settings, deals.length]);

  // Subscribe to customer inquiries ONLY when admin is verified
  useEffect(() => {
    if (!isAuthorizedAdmin) {
      setInquiries([]);
      return;
    }
    const unsub = subscribeAdminInquiries(setInquiries);
    return () => unsub();
  }, [isAuthorizedAdmin]);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(''), 4000);
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Unable to complete Google sign-in. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAuthorizedAdmin(false);
    setAuthError('');
  };

  const filteredDeals = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return deals.filter((d) => {
      if (adminStoreFilter !== 'All' && d.store !== adminStoreFilter) return false;
      if (adminCategoryFilter !== 'All' && d.category !== adminCategoryFilter) return false;
      if (q && !`${d.title} ${d.brand} ${d.store} ${d.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [deals, adminSearch, adminStoreFilter, adminCategoryFilter]);

  const stats = useMemo(
    () => ({
      total: deals.length,
      amazon: deals.filter((d) => d.store === 'Amazon').length,
      flipkart: deals.filter((d) => d.store === 'Flipkart').length,
      best: deals.filter((d) => d.isBestDeal).length,
      inquiries: inquiries.filter((m) => !m.resolved).length,
    }),
    [deals, inquiries]
  );

  // Loading or Login Gate
  if (authLoading || verifyingAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-sm w-full text-center">
          <p className="font-display text-lg font-bold text-slate-900">
            Verifying Admin Session
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Checking authorization with Firebase...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 max-w-md w-full">
          <div className="flex items-center justify-between mb-6">
            <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
              Apna<span className="text-blue-700">Discount</span>
            </span>
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </button>
          </div>

          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <h1 className="font-display text-2xl font-bold text-slate-900">
            Admin Panel Sign In
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Restricted access for authorized ApnaDiscount administrators only. Sign in with your verified Google account to manage products, affiliate links, and customer inquiries.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-lg bg-orange-50 border border-orange-200 flex items-start gap-2.5 text-sm text-orange-900"
            >
              <ShieldAlert className="w-4 h-4 text-orange-700 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="mt-6 w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white transition-colors min-h-[44px] cursor-pointer"
          >
            <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>
        </div>
      </div>
    );
  }

  const openAddModal = () => {
    setDraft(getEmptyDraft());
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (deal: DealItem) => {
    setDraft({
      id: deal.id,
      title: deal.title,
      brand: deal.brand,
      store: deal.store,
      category: deal.category,
      highlight: deal.highlight,
      description: deal.description,
      imageUrl: deal.imageUrl,
      pricingMode: deal.pricingMode,
      dealPrice: deal.dealPrice ? String(deal.dealPrice) : '',
      mrp: deal.mrp ? String(deal.mrp) : '',
      affiliateUrl: deal.affiliateUrl,
      isBestDeal: deal.isBestDeal,
      isLatest: deal.isLatest,
      isTrending: deal.isTrending,
      lastChecked: deal.lastChecked,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleImageFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploadingImage(true);
    try {
      const compressedDataUrl = await compressImageFile(file);
      setDraft((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process the uploaded image.'
      );
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!draft.title.trim() || !draft.brand.trim()) {
      setFormError('Please enter both a Product Name and Brand.');
      return;
    }

    const validUrl = sanitizeHttpUrl(draft.affiliateUrl);
    if (!validUrl) {
      setFormError('Please enter a valid Amazon or Flipkart link starting with https://');
      return;
    }

    const safeImg = sanitizeImageSrc(draft.imageUrl) || CATEGORY_IMAGE_MAP[draft.category];

    let parsedDealPrice: number | undefined;
    let parsedMrp: number | undefined;

    if (draft.pricingMode === 'verified') {
      parsedDealPrice = Number(draft.dealPrice);
      if (!Number.isFinite(parsedDealPrice) || parsedDealPrice <= 0) {
        setFormError(
          'Please enter a valid Selling Price (₹) greater than 0, or switch to Check Live Price mode.'
        );
        return;
      }

      if (draft.mrp.trim() !== '') {
        parsedMrp = Number(draft.mrp);
        if (!Number.isFinite(parsedMrp) || parsedMrp < parsedDealPrice) {
          setFormError(
            'MRP must be equal to or higher than the Selling Price so discounts remain accurate.'
          );
          return;
        }
      }
    }

    setSavingProduct(true);
    try {
      await saveDealToFirestore(
        {
          id: draft.id,
          title: draft.title.trim(),
          brand: draft.brand.trim(),
          store: draft.store,
          category: draft.category,
          highlight:
            draft.highlight.trim() || `${draft.brand.trim()} · Official ${draft.store} Listing`,
          description:
            draft.description.trim() ||
            `Available on ${draft.store} India under ${draft.category}. Always verify live stock and price before checkout.`,
          imageUrl: safeImg,
          pricingMode: draft.pricingMode,
          dealPrice: parsedDealPrice,
          mrp: parsedMrp,
          affiliateUrl: validUrl,
          isBestDeal: draft.isBestDeal,
          isLatest: draft.isLatest,
          isTrending: draft.isTrending,
          lastChecked: draft.lastChecked.trim() || 'Dec 2026',
        },
        user.uid
      );

      setFormOpen(false);
      showNotice(
        draft.id ? 'Product updated in Firestore.' : 'New product saved permanently to Firestore.'
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDuplicate = async (deal: DealItem) => {
    setBusyAction(true);
    try {
      await saveDealToFirestore(
        {
          title: `${deal.title} (Copy)`,
          brand: deal.brand,
          store: deal.store,
          category: deal.category,
          highlight: deal.highlight,
          description: deal.description,
          imageUrl: deal.imageUrl,
          pricingMode: deal.pricingMode,
          dealPrice: deal.dealPrice,
          mrp: deal.mrp,
          affiliateUrl: deal.affiliateUrl,
          isBestDeal: deal.isBestDeal,
          isLatest: deal.isLatest,
          isTrending: deal.isTrending,
          lastChecked: deal.lastChecked,
        },
        user.uid
      );
      showNotice('Product duplicated in Firestore.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyAction(true);
    try {
      await deleteDealFromFirestore(id);
      showNotice('Product deleted from Firestore.');
    } finally {
      setBusyAction(false);
    }
  };

  const toggleFlag = async (
    deal: DealItem,
    field: 'isBestDeal' | 'isLatest' | 'isTrending'
  ) => {
    await toggleDealFlagInFirestore(deal.id, field, !deal[field]);
  };

  const handleRestoreSamples = async () => {
    setBusyAction(true);
    try {
      const existingIds = new Set(deals.map((d) => d.id));
      const added = await seedStarterDealsToFirestore(user.uid, existingIds, settings);
      setConfirmRestore(false);
      showNotice(
        added > 0
          ? `Added ${added} starter deals to Firestore.`
          : 'All starter deals are already in Firestore.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(deals, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apnadiscount-deals-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Catalog exported as JSON.');
  };

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          showNotice('Invalid JSON format: expected an array of deals.');
          return;
        }
        setBusyAction(true);
        let importedCount = 0;
        for (const item of parsed) {
          const validUrl = sanitizeHttpUrl(String(item.affiliateUrl || ''));
          if (!item.title || !item.brand || !validUrl) continue;
          await saveDealToFirestore(
            {
              title: String(item.title),
              brand: String(item.brand),
              store: item.store === 'Flipkart' ? 'Flipkart' : 'Amazon',
              category: ALL_CATEGORIES.includes(item.category) ? item.category : 'Electronics',
              highlight: String(item.highlight || ''),
              description: String(item.description || ''),
              imageUrl:
                sanitizeImageSrc(String(item.imageUrl || '')) ||
                CATEGORY_IMAGE_MAP[
                  ALL_CATEGORIES.includes(item.category)
                    ? (item.category as DealCategory)
                    : 'Electronics'
                ],
              pricingMode: item.pricingMode === 'live_check' ? 'live_check' : 'verified',
              dealPrice: typeof item.dealPrice === 'number' ? item.dealPrice : undefined,
              mrp: typeof item.mrp === 'number' ? item.mrp : undefined,
              affiliateUrl: validUrl,
              isBestDeal: Boolean(item.isBestDeal),
              isLatest: Boolean(item.isLatest),
              isTrending: Boolean(item.isTrending),
              lastChecked: String(item.lastChecked || 'Dec 2026'),
            },
            user.uid
          );
          importedCount += 1;
        }
        showNotice(`Imported ${importedCount} deals permanently to Firestore.`);
      } catch {
        showNotice('Could not import JSON file.');
      } finally {
        setBusyAction(false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveAffiliateSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await saveAffiliateSettingsToFirestore(
        {
          amazonTag: amazonTagInput.trim(),
          flipkartAffId: flipkartAffInput.trim(),
          catalogInitialized: true,
        },
        user.uid
      );
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } finally {
      setBusyAction(false);
    }
  };

  const previewPrice = Number(draft.dealPrice);
  const previewMrp = Number(draft.mrp);
  const previewDiscount = calculateDiscount(
    Number.isFinite(previewPrice) ? previewPrice : undefined,
    Number.isFinite(previewMrp) ? previewMrp : undefined
  );

  return (
    <div className="min-h-screen bg-slate-50/40">
      {/* Dedicated Admin Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <span className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              Apna<span className="text-blue-700">Discount</span>{' '}
              <span className="text-sm font-semibold text-slate-500">Admin</span>
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer min-h-[40px] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Title & Primary Action */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Signed in as {user.email}. Changes sync permanently to Firestore.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 text-white transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>

        {/* Status Toast */}
        {statusNotice && (
          <div
            role="status"
            className="mt-4 px-4 py-3 rounded-lg bg-blue-50 border border-blue-200 text-sm font-medium text-blue-900 flex items-center justify-between"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice('')}
              aria-label="Dismiss notice"
              className="text-blue-700 hover:text-blue-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Summary Metrics Strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 border border-slate-200 rounded-xl overflow-hidden bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-4">
            <p className="text-xs font-medium text-slate-500">Total Products</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{stats.total}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-slate-500">Amazon Deals</p>
            <p className="mt-1 text-2xl font-bold text-blue-700 tabular-nums">{stats.amazon}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-slate-500">Flipkart Deals</p>
            <p className="mt-1 text-2xl font-bold text-orange-700 tabular-nums">{stats.flipkart}</p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-slate-500">Best Deals</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{stats.best}</p>
          </div>
          <div className="p-4 col-span-2 sm:col-span-1">
            <p className="text-xs font-medium text-slate-500">Open Inquiries</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{stats.inquiries}</p>
          </div>
        </div>

        {/* Admin Sub-Navigation Tabs */}
        <div className="mt-6 flex items-center gap-2 border-b border-slate-200 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'products'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Products ({deals.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'settings'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Affiliate Settings</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'messages'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Customer Inquiries ({inquiries.length})</span>
          </button>
        </div>

        {/* TAB 1: PRODUCTS MANAGER */}
        {activeTab === 'products' && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <input
                  type="search"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Search products by name or brand..."
                  className="w-full sm:max-w-xs px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <select
                  aria-label="Filter admin products by store"
                  value={adminStoreFilter}
                  onChange={(e) => setAdminStoreFilter(e.target.value as StorePlatform | 'All')}
                  className="px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                >
                  <option value="All">All Stores</option>
                  <option value="Amazon">Amazon</option>
                  <option value="Flipkart">Flipkart</option>
                </select>
                <select
                  aria-label="Filter admin products by category"
                  value={adminCategoryFilter}
                  onChange={(e) => setAdminCategoryFilter(e.target.value as DealCategory | 'All')}
                  className="px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                >
                  <option value="All">All Categories</option>
                  {ALL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[38px]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>

                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[38px]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON</span>
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    disabled={busyAction}
                    className="sr-only"
                  />
                </label>

                {!confirmRestore ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRestore(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[38px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Seed Starter Deals</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleRestoreSamples}
                      className="px-3 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white cursor-pointer min-h-[38px]"
                    >
                      Confirm Seed
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRestore(false)}
                      className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

            {filteredDeals.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                <p className="font-display text-base font-bold text-slate-900">
                  No products found in Firestore
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Click &ldquo;Add New Product&rdquo; or &ldquo;Seed Starter Deals&rdquo; to populate your catalog.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-3.5 px-4">Product</th>
                        <th className="py-3.5 px-4">Store &amp; Category</th>
                        <th className="py-3.5 px-4">MRP &amp; Selling Price</th>
                        <th className="py-3.5 px-4">Featured Sections</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredDeals.map((deal) => {
                        const { discountPercent } = calculateDiscount(deal.dealPrice, deal.mrp);
                        const finalUrl = buildAffiliateUrl(deal, settings);

                        return (
                          <tr key={deal.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4 min-w-[250px]">
                              <div className="flex items-center gap-3">
                                <div className="w-14 h-11 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                                  <ProductImage
                                    src={deal.imageUrl}
                                    alt={deal.title}
                                    category={deal.category}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 line-clamp-1">
                                    {deal.title}
                                  </p>
                                  <p className="text-xs text-slate-500">{deal.brand}</p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`text-xs font-semibold ${
                                  deal.store === 'Amazon' ? 'text-blue-700' : 'text-orange-700'
                                }`}
                              >
                                {deal.store}
                              </span>
                              <span className="text-slate-400 mx-1.5">·</span>
                              <span className="text-xs text-slate-600">{deal.category}</span>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                              {deal.pricingMode === 'verified' && deal.dealPrice ? (
                                <div>
                                  <span className="font-semibold text-slate-900">
                                    {formatINR(deal.dealPrice)}
                                  </span>
                                  {discountPercent > 0 && (
                                    <span className="ml-2 text-xs font-semibold text-orange-700">
                                      {discountPercent}% Off
                                    </span>
                                  )}
                                  {deal.mrp && deal.mrp > deal.dealPrice && (
                                    <p className="text-xs text-slate-500 line-through">
                                      MRP {formatINR(deal.mrp)}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs font-medium text-slate-600">
                                  Check Live Price
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => toggleFlag(deal, 'isBestDeal')}
                                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                                    deal.isBestDeal
                                      ? 'bg-orange-50 border-orange-300 text-orange-800'
                                      : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Best
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleFlag(deal, 'isLatest')}
                                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                                    deal.isLatest
                                      ? 'bg-blue-50 border-blue-300 text-blue-800'
                                      : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Latest
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleFlag(deal, 'isTrending')}
                                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                                    deal.isTrending
                                      ? 'bg-blue-50 border-blue-300 text-blue-800'
                                      : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Trending
                                </button>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <a
                                  href={finalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer sponsored"
                                  title="Test Affiliate Link"
                                  className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(deal)}
                                  title="Edit product"
                                  className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => handleDuplicate(deal)}
                                  title="Duplicate product"
                                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                  <Copy className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => handleDelete(deal.id)}
                                  title="Delete product"
                                  className="p-2 rounded-lg text-slate-500 hover:text-orange-700 hover:bg-orange-50 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AFFILIATE SETTINGS */}
        {activeTab === 'settings' && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6">
              <form
                onSubmit={handleSaveAffiliateSettings}
                className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Global Affiliate Tracking Tags
                </h2>
                <p className="text-sm text-slate-600">
                  Save your Amazon Associate and Flipkart Affiliate IDs to Firestore. Every Buy Now button on the public storefront automatically appends these tags.
                </p>

                <div>
                  <label htmlFor="amazon-tag" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Amazon Associate Tracking ID
                  </label>
                  <input
                    id="amazon-tag"
                    type="text"
                    maxLength={80}
                    value={amazonTagInput}
                    onChange={(e) => setAmazonTagInput(e.target.value)}
                    placeholder="e.g. apnadiscount-21"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div>
                  <label htmlFor="flipkart-aff" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Flipkart Affiliate ID
                  </label>
                  <input
                    id="flipkart-aff"
                    type="text"
                    maxLength={80}
                    value={flipkartAffInput}
                    onChange={(e) => setFlipkartAffInput(e.target.value)}
                    placeholder="e.g. yourflipkartid"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div className="flex items-center gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white transition-colors min-h-[44px] cursor-pointer"
                  >
                    Save Affiliate Settings
                  </button>
                  {settingsSaved && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
                      <Check className="w-4 h-4" />
                      Saved to Firestore
                    </span>
                  )}
                </div>
              </form>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Admin Workflow Summary
                </h2>
                <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
                  <div>
                    <h3 className="font-semibold text-slate-900">1. Product Image Upload</h3>
                    <p className="mt-1">
                      When adding or editing a product, upload a JPG, PNG, or WebP photo directly from your device—ApnaDiscount optimizes and stores it in Firestore automatically.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">2. Truthful Pricing Rules</h3>
                    <p className="mt-1">
                      Database security rules verify that MRP is never lower than the Selling Price, blocking inflated or invalid discount calculations.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">3. Strict Role Isolation</h3>
                    <p className="mt-1">
                      Public shoppers on the storefront never see admin links, credentials, or private customer inquiries.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER INQUIRIES */}
        {activeTab === 'messages' && (
          <div className="mt-6">
            {inquiries.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                <p className="font-display text-base font-bold text-slate-900">
                  No customer inquiries yet
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Inquiries submitted from the public Contact Us page are stored securely in Firestore and appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {inquiries.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{msg.topic}</span>
                        <span>·</span>
                        <span>{msg.name}</span>
                        <span>·</span>
                        <span>{msg.email}</span>
                        <span>·</span>
                        <span>{new Date(msg.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>
                      <p className="text-sm text-slate-800 leading-relaxed">{msg.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateInquiryResolvedInFirestore(msg.id, !msg.resolved)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                          msg.resolved
                            ? 'bg-blue-50 border-blue-200 text-blue-800'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {msg.resolved ? 'Resolved' : 'Mark Resolved'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInquiryFromFirestore(msg.id)}
                        aria-label="Delete inquiry"
                        className="p-2 rounded-lg text-slate-500 hover:text-orange-700 hover:bg-orange-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 id="product-form-title" className="font-display text-lg font-bold text-slate-900">
                {draft.id ? 'Edit Product Deal' : 'Add New Product Deal'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close form"
                className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Form Fields */}
              <div className="lg:col-span-7 space-y-4">
                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-orange-50 border border-orange-200 text-sm text-orange-900"
                  >
                    {formError}
                  </div>
                )}

                <div>
                  <label htmlFor="deal-title" className="block text-sm font-medium text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    id="deal-title"
                    type="text"
                    maxLength={180}
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g. OnePlus 13R 5G (12GB RAM, 256GB)"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="deal-brand" className="block text-sm font-medium text-slate-700 mb-1">
                      Brand *
                    </label>
                    <input
                      id="deal-brand"
                      type="text"
                      maxLength={80}
                      value={draft.brand}
                      onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                      placeholder="e.g. OnePlus"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="deal-store" className="block text-sm font-medium text-slate-700 mb-1">
                      Store
                    </label>
                    <select
                      id="deal-store"
                      value={draft.store}
                      onChange={(e) =>
                        setDraft({ ...draft, store: e.target.value as StorePlatform })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      <option value="Amazon">Amazon</option>
                      <option value="Flipkart">Flipkart</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="deal-category" className="block text-sm font-medium text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      id="deal-category"
                      value={draft.category}
                      onChange={(e) => {
                        const nextCategory = e.target.value as DealCategory;
                        setDraft({
                          ...draft,
                          category: nextCategory,
                          imageUrl:
                            Object.values(CATEGORY_IMAGE_MAP).includes(draft.imageUrl)
                              ? CATEGORY_IMAGE_MAP[nextCategory]
                              : draft.imageUrl,
                        });
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {ALL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="deal-url" className="block text-sm font-medium text-slate-700 mb-1">
                    Product / Affiliate Link (https://...) *
                  </label>
                  <input
                    id="deal-url"
                    type="url"
                    maxLength={1000}
                    value={draft.affiliateUrl}
                    onChange={(e) => setDraft({ ...draft, affiliateUrl: e.target.value })}
                    placeholder="https://www.amazon.in/dp/... or https://www.flipkart.com/..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    required
                  />
                </div>

                {/* Pricing Mode Toggle */}
                <div className="pt-2">
                  <span className="block text-sm font-medium text-slate-700 mb-2">
                    Pricing Display Mode
                  </span>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, pricingMode: 'verified' })}
                      className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        draft.pricingMode === 'verified'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Verified Selling Price &amp; MRP
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, pricingMode: 'live_check' })}
                      className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        draft.pricingMode === 'live_check'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Check Live Price on Store
                    </button>
                  </div>
                </div>

                {draft.pricingMode === 'verified' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="deal-price" className="block text-sm font-medium text-slate-700 mb-1">
                        Selling Price (₹) *
                      </label>
                      <input
                        id="deal-price"
                        type="number"
                        min="1"
                        max="10000000"
                        value={draft.dealPrice}
                        onChange={(e) => setDraft({ ...draft, dealPrice: e.target.value })}
                        placeholder="e.g. 24999"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700"
                      />
                    </div>
                    <div>
                      <label htmlFor="deal-mrp" className="block text-sm font-medium text-slate-700 mb-1">
                        Official MRP (₹, optional)
                      </label>
                      <input
                        id="deal-mrp"
                        type="number"
                        min="1"
                        max="10000000"
                        value={draft.mrp}
                        onChange={(e) => setDraft({ ...draft, mrp: e.target.value })}
                        placeholder="e.g. 29999"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="deal-highlight" className="block text-sm font-medium text-slate-700 mb-1">
                    1-Line Spec Highlight
                  </label>
                  <input
                    id="deal-highlight"
                    type="text"
                    maxLength={200}
                    value={draft.highlight}
                    onChange={(e) => setDraft({ ...draft, highlight: e.target.value })}
                    placeholder="e.g. 120Hz AMOLED · 5000mAh Battery · Official Warranty"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div>
                  <label htmlFor="deal-description" className="block text-sm font-medium text-slate-700 mb-1">
                    Short Description
                  </label>
                  <textarea
                    id="deal-description"
                    rows={2}
                    maxLength={1200}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Key product details shoppers should know..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                {/* Image Upload + URL + Studio Presets */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="deal-image" className="block text-sm font-medium text-slate-700">
                      Product Image
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 cursor-pointer transition-colors">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{uploadingImage ? 'Processing...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        disabled={uploadingImage}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <input
                    id="deal-image"
                    type="text"
                    value={draft.imageUrl.startsWith('data:image/') ? '(Uploaded image ready)' : draft.imageUrl}
                    onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                    placeholder="https://... or upload an image file above"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setDraft({ ...draft, imageUrl: preset.url })}
                        className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer transition-colors ${
                          draft.imageUrl === preset.url
                            ? 'bg-blue-50 border-blue-400 text-blue-800 font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Flags */}
                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isBestDeal}
                      onChange={(e) => setDraft({ ...draft, isBestDeal: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-orange-700 focus:ring-orange-700"
                    />
                    <span>Best Deals</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isLatest}
                      onChange={(e) => setDraft({ ...draft, isLatest: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                    />
                    <span>Latest Deals</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isTrending}
                      onChange={(e) => setDraft({ ...draft, isTrending: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                    />
                    <span>Trending Products</span>
                  </label>
                </div>

                <div className="pt-4 flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingProduct || uploadingImage}
                    className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white transition-colors min-h-[44px] cursor-pointer"
                  >
                    {savingProduct
                      ? 'Saving to Firestore...'
                      : draft.id
                      ? 'Save Changes'
                      : 'Publish Product'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Right Live Preview Card */}
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold text-slate-500 mb-3">
                  Live Storefront Card Preview
                </p>
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="aspect-[4/3] w-full bg-slate-50">
                    <ProductImage
                      src={draft.imageUrl}
                      alt={draft.title || 'Preview product'}
                      category={draft.category}
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1.5">
                      <span
                        className={
                          draft.store === 'Amazon'
                            ? 'text-blue-700 font-semibold'
                            : 'text-orange-700 font-semibold'
                        }
                      >
                        {draft.store}
                      </span>
                      <span>·</span>
                      <span>{draft.category}</span>
                      {draft.isBestDeal && (
                        <>
                          <span>·</span>
                          <span className="text-orange-700 font-semibold">Best Deal</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900 line-clamp-2">
                      {draft.title.trim() || 'Your Product Name Appears Here'}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 truncate">
                      {draft.highlight.trim() || 'Key product highlight appears here'}
                    </p>
                    <div className="mt-4">
                      {draft.pricingMode === 'verified' && previewPrice > 0 ? (
                        <div className="mb-3 space-y-0.5">
                          <div className="flex items-baseline flex-wrap gap-2">
                            <span className="text-lg font-bold text-slate-900 tabular-nums">
                              {formatINR(previewPrice)}
                            </span>
                            {previewMrp > previewPrice && (
                              <span className="text-xs text-slate-500 line-through tabular-nums">
                                MRP {formatINR(previewMrp)}
                              </span>
                            )}
                          </div>
                          {previewDiscount.discountPercent > 0 && (
                            <p className="text-xs font-semibold text-orange-700 tabular-nums">
                              {previewDiscount.discountPercent}% Off · Save{' '}
                              {formatINR(previewDiscount.savings)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm font-semibold text-slate-900 mb-3">
                          Check Live Price on {draft.store}
                        </p>
                      )}
                      <div
                        className={`w-full py-2.5 px-4 rounded-lg text-center text-sm font-semibold text-white ${
                          draft.store === 'Amazon' ? 'bg-blue-700' : 'bg-orange-700'
                        }`}
                      >
                        Buy Now on {draft.store}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
