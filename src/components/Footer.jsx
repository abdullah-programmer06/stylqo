import React from 'react';
import { MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { store, navigate, applyCatalogFilterAndScroll } = useStore();
  const { settings } = store;

  const rawWhatsapp = String(settings.whatsapp || settings.phone || '').replace(/\D/g, '');
  const waNumber = rawWhatsapp.startsWith('01') ? `88${rawWhatsapp}` : rawWhatsapp;

  return (
    <footer className="bg-stone-900 text-stone-300 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <span className="font-serif text-3xl font-semibold tracking-tight text-stone-50">
                {settings.brandName}
              </span>
            </div>
            <p className="text-sm text-stone-400 leading-relaxed max-w-md">
              {settings.brandDescription}
            </p>
            <div className="flex items-center gap-3 pt-2">
              {settings.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-full border border-stone-700 hover:border-stone-400 hover:text-stone-50 transition-colors"
                  aria-label="Facebook"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                </a>
              )}
              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-full border border-stone-700 hover:border-stone-400 hover:text-stone-50 transition-colors"
                  aria-label="Instagram"
                >
                  <svg className="w-4 h-4 stroke-current fill-none" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
              )}
              {settings.youtubeUrl && (
                <a
                  href={settings.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-full border border-stone-700 hover:border-stone-400 hover:text-stone-50 transition-colors"
                  aria-label="YouTube"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-100 mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => applyCatalogFilterAndScroll({ season: 'all', category: 'all' })}
                  className="hover:text-stone-50 transition-colors"
                >
                  All Apparel
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => applyCatalogFilterAndScroll({ season: 'winter' })}
                  className="hover:text-stone-50 transition-colors"
                >
                  Winter Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => applyCatalogFilterAndScroll({ season: 'summer' })}
                  className="hover:text-stone-50 transition-colors"
                >
                  Summer Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/orders')}
                  className="hover:text-stone-50 transition-colors"
                >
                  Order History
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hover:text-stone-50 transition-colors"
                >
                  Admin Portal
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-100 mb-4">
              Contact &amp; Atelier
            </h4>
            <ul className="space-y-3 text-sm text-stone-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-stone-500 shrink-0" />
                <span>{settings.location}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-stone-500 shrink-0" />
                <a href={`tel:${settings.phone}`} className="hover:text-stone-100 transition-colors">
                  {settings.phone}
                </a>
              </li>
              {(settings.whatsapp || settings.phone) && (
                <li className="flex items-center gap-2.5">
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <a
                    href={`https://wa.me/${waNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-emerald-300 transition-colors"
                  >
                    WhatsApp: {settings.whatsapp || settings.phone}
                  </a>
                </li>
              )}
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-stone-500 shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-stone-100 transition-colors">
                  {settings.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>{settings.copyrightText || `© ${new Date().getFullYear()} ${settings.brandName}. All rights reserved.`}</p>
          <p>{settings.footerNote || 'Cash on Delivery • Manual bKash & Nagad Accepted'}</p>
        </div>
      </div>
    </footer>
  );
}
