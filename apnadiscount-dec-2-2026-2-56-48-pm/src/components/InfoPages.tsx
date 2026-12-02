import { CheckCircle2, FileText, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ContactMessage, PageView } from '../types/deal';

interface AboutPageProps {
  onNavigate: (page: PageView) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
        About ApnaDiscount
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight text-balance">
        Helping Indian shoppers find genuine deals without the clutter
      </h1>
      <p className="mt-5 text-base text-slate-600 leading-relaxed">
        ApnaDiscount is a straightforward shopping deals and affiliate discovery platform focused on everyday products from Amazon India and Flipkart across Mobiles, Laptops, TVs, Electronics, Home Appliances, Fashion, and Accessories.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 pt-10 border-t border-slate-200">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            No Fake Discounts or Reviews
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Many coupon sites show invented MRPs, artificial 90% off tags, or copy-pasted star ratings. ApnaDiscount calculates discounts strictly from verified MRP and selling prices, or invites shoppers to check the live price directly on the store page.
          </p>
        </div>

        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            How Affiliate Links Support Us
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            When you click a Buy Now button and complete an eligible purchase on Amazon India or Flipkart, ApnaDiscount may earn a small referral commission. You pay the exact same merchant price—never a single rupee extra.
          </p>
        </div>
      </div>

      <div className="mt-10 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Have a deal tip or price correction?
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Reach out to our curation team anytime or read our affiliate transparency commitments.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors cursor-pointer min-h-[44px]"
          >
            Contact Us
          </button>
          <button
            type="button"
            onClick={() => onNavigate('disclosure')}
            className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer min-h-[44px]"
          >
            Read Affiliate Disclosure
          </button>
        </div>
      </div>
    </div>
  );
}

interface ContactPageProps {
  onSubmitMessage: (msg: Omit<ContactMessage, 'id' | 'createdAt' | 'resolved'>) => Promise<void>;
}

export function ContactPage({ onSubmitMessage }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<ContactMessage['topic']>('Suggest a Deal');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email address, and message.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitMessage({
        name: name.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
      });
      setName('');
      setEmail('');
      setTopic('Suggest a Deal');
      setMessage('');
      setSubmitted(true);
    } catch {
      setError('Unable to send your message right now. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
            Contact ApnaDiscount
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight text-balance">
            Get in touch with our team
          </h1>
          <p className="mt-4 text-sm text-slate-600 leading-relaxed">
            Spotted an expired offer, want to suggest a genuine Amazon or Flipkart deal, or have a partnership question? Send us a message and our curation team will review it.
          </p>

          <div className="mt-8 space-y-5 pt-6 border-t border-slate-200 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Email Support</p>
                <p className="text-slate-600">support@apnadiscount.in</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-orange-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Location</p>
                <p className="text-slate-600">Bengaluru, Karnataka, India</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            {submitted ? (
              <div className="py-6 text-center">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Message received
                </h2>
                <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                  Thank you for writing to ApnaDiscount. Your inquiry has been securely saved for our review team.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-6 px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors cursor-pointer min-h-[44px]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Send a Message
                </h2>

                {error && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg bg-orange-50 border border-orange-200 text-sm text-orange-900"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rohan Sharma"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as ContactMessage['topic'])}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <option value="Suggest a Deal">Suggest a Deal</option>
                    <option value="Report Price Change">Report Price Change</option>
                    <option value="Business Inquiry">Business Inquiry</option>
                    <option value="General Question">General Question</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share a product link, price update, or question..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-6 py-3 text-sm font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white transition-colors min-h-[44px] cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Submit Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage({ onNavigate }: { onNavigate: (page: PageView) => void }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 mb-3">
        <ShieldCheck className="w-4 h-4" />
        <span>Privacy &amp; Data Protection</span>
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight text-balance">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm text-slate-500">Effective Date: December 2026</p>

      <div className="mt-8 space-y-8 text-sm text-slate-600 leading-relaxed border-t border-slate-200 pt-8">
        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            1. Information We Collect
          </h2>
          <p>
            You can browse all product deals on ApnaDiscount without creating an account or logging in. When you submit a message through our Contact Us form, we store your name, email address, topic, and message securely in our database solely to review and respond to your inquiry.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            2. Restricted Inquiry Access
          </h2>
          <p>
            Customer contact inquiries are private and protected by database security rules. Only authorized ApnaDiscount administrators can view or respond to submitted inquiries.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            3. Affiliate Links &amp; Outbound Merchant Cookies
          </h2>
          <p>
            When you click a &ldquo;Buy Now&rdquo; button, you are redirected to Amazon India or Flipkart with an affiliate referral parameter. Once you leave ApnaDiscount, cookies, checkout, and data handling are governed exclusively by Amazon India&apos;s or Flipkart&apos;s own privacy policies. Read our full{' '}
            <button
              type="button"
              onClick={() => onNavigate('disclosure')}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Affiliate Disclosure
            </button>
            .
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            4. Payment Information
          </h2>
          <p>
            ApnaDiscount never processes orders, credit cards, UPI payments, or shipping addresses. All purchases happen directly on official Amazon India or Flipkart websites.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            5. Contact for Privacy Requests
          </h2>
          <p>
            For questions regarding this Privacy Policy or to request removal of a submitted inquiry, reach us at support@apnadiscount.in.
          </p>
        </section>
      </div>
    </div>
  );
}

export function AffiliateDisclosurePage({ onNavigate }: { onNavigate: (page: PageView) => void }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex items-center gap-2 text-xs font-semibold text-orange-700 mb-3">
        <FileText className="w-4 h-4" />
        <span>Transparency &amp; Compliance</span>
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight text-balance">
        Affiliate Disclosure
      </h1>
      <p className="mt-3 text-sm text-slate-500">Last Updated: December 2026</p>

      <div className="mt-8 space-y-8 text-sm text-slate-600 leading-relaxed border-t border-slate-200 pt-8">
        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            1. Amazon Associates &amp; Flipkart Affiliate Participation
          </h2>
          <p>
            ApnaDiscount participates in affiliate advertising programs, including the Amazon Associates Program (Amazon.in) and the Flipkart Affiliate Program. These programs provide a way for independent deal platforms to earn referral fees by linking to verified products on Amazon India and Flipkart.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            2. Zero Extra Cost to Shoppers
          </h2>
          <p>
            Clicking a &ldquo;Buy Now on Amazon&rdquo; or &ldquo;Buy Now on Flipkart&rdquo; link never increases your product price. You receive the exact same merchant pricing, bank discounts, warranty coverage, and return policies as visiting Amazon or Flipkart directly.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            3. Honest Pricing &amp; No Fabricated Reviews
          </h2>
          <p>
            ApnaDiscount never displays invented discounts, inflated MRPs, or fake product ratings and reviews. Where a selling price and MRP are shown, the discount percentage is calculated strictly from those two numbers. Because e-commerce prices change frequently, shoppers should always verify the live price on the destination store before placing an order.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            4. Questions or Corrections
          </h2>
          <p>
            If you spot an outdated price or have questions about how affiliate links work on ApnaDiscount, please reach out via our{' '}
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Contact Us
            </button>{' '}
            page or review our{' '}
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Privacy Policy
            </button>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
