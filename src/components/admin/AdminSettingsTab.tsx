import React, { useState } from 'react';
import { Lock, Plus, RotateCcw, Ruler, Trash2 } from 'lucide-react';
import {
  DEFAULT_SIZE_GUIDE,
  getStoreSizeGuide,
  SizeGuideSection,
} from '../../data/products';
import { useStore } from '../../context/StoreContext';

interface AdminSettingsTabProps {
  onNotify: (msg: string) => void;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({ onNotify }) => {
  const {
    store,
    updateBrand,
    updateHero,
    updateSizeGuide,
    updateFabric,
    updateReel,
    uploadImageFile,
    changeAdminPassword,
  } = useStore();

  const sizeGuide = getStoreSizeGuide(store);

  const patchSection = (sectionIndex: number, patch: Partial<SizeGuideSection>) => {
    const nextSections = sizeGuide.sections.map((sec, i) =>
      i === sectionIndex ? { ...sec, ...patch } : sec
    );
    updateSizeGuide({ ...sizeGuide, sections: nextSections });
  };

  const updateEntry = (
    sectionIndex: number,
    entryIndex: number,
    field: 'size' | 'detail',
    value: string
  ) => {
    const targetSec = sizeGuide.sections[sectionIndex];
    const nextEntries = targetSec.entries.map((entry, idx) =>
      idx === entryIndex ? { ...entry, [field]: value } : entry
    );
    patchSection(sectionIndex, { entries: nextEntries });
  };

  const addEntry = (sectionIndex: number) => {
    const targetSec = sizeGuide.sections[sectionIndex];
    patchSection(sectionIndex, {
      entries: [...targetSec.entries, { size: 'New', detail: 'Details' }],
    });
  };

  const removeEntry = (sectionIndex: number, entryIndex: number) => {
    const targetSec = sizeGuide.sections[sectionIndex];
    patchSection(sectionIndex, {
      entries: targetSec.entries.filter((_, idx) => idx !== entryIndex),
    });
  };

  const addSection = () => {
    updateSizeGuide({
      ...sizeGuide,
      sections: [
        ...sizeGuide.sections,
        {
          id: `sec-${Date.now()}`,
          title: `${sizeGuide.sections.length + 1}. New Category Sizing`,
          description: '',
          entries: [{ size: 'M', detail: 'Standard Fit' }],
        },
      ],
    });
  };

  const removeSection = (sectionIndex: number) => {
    if (sizeGuide.sections.length <= 1) {
      onNotify('Kam se kam 1 Size Guide section rehna zaroori hai.');
      return;
    }
    updateSizeGuide({
      ...sizeGuide,
      sections: sizeGuide.sections.filter((_, idx) => idx !== sectionIndex),
    });
  };

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.trim().length < 6) {
      onNotify('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      onNotify('New passwords do not match.');
      return;
    }
    setPwLoading(true);
    try {
      const res = await changeAdminPassword(curPw, newPw);
      if (res.ok) {
        setCurPw('');
        setNewPw('');
        setConfirmPw('');
        onNotify(res.message || 'Admin password updated!');
      } else {
        onNotify(res.error || 'Could not update password.');
      }
    } finally {
      setPwLoading(false);
    }
  };

  const handleReelPhotoUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImageFile(file);
    updateReel(idx, { image: url });
    onNotify('Reel thumbnail updated!');
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Brand & Contact */}
        <div className="bg-white rounded-3xl border border-[#E5D7B7] p-6 space-y-4">
          <h3 className="font-display text-lg text-[#1A1611] border-b border-[#F2E9D6] pb-3">
            Brand &amp; Contact Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                Brand Name
              </label>
              <input
                type="text"
                value={store.brand.name}
                onChange={(e) => updateBrand({ name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                Arabic Callout
              </label>
              <input
                type="text"
                value={store.brand.arabicTitle}
                onChange={(e) => updateBrand({ arabicTitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                Instagram Handle
              </label>
              <input
                type="text"
                value={store.brand.handle}
                onChange={(e) => updateBrand({ handle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                WhatsApp Number (91...)
              </label>
              <input
                type="text"
                value={store.brand.whatsappNumber}
                onChange={(e) => updateBrand({ whatsappNumber: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                WhatsApp Display Text
              </label>
              <input
                type="text"
                value={store.brand.whatsappDisplay}
                onChange={(e) => updateBrand({ whatsappDisplay: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                Trade Mode
              </label>
              <input
                type="text"
                value={store.brand.tradeMode}
                onChange={(e) => updateBrand({ tradeMode: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                Shipping Banner
              </label>
              <input
                type="text"
                value={store.brand.shipping}
                onChange={(e) => updateBrand({ shipping: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                Store Address
              </label>
              <input
                type="text"
                value={store.brand.address}
                onChange={(e) => updateBrand({ address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="bg-white rounded-3xl border border-[#E5D7B7] p-6 space-y-4">
          <h3 className="font-display text-lg text-[#1A1611] border-b border-[#F2E9D6] pb-3">
            Hero Section Headlines
          </h3>
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Brand Tagline
                </label>
                <input
                  type="text"
                  value={store.brand.tagline}
                  onChange={(e) => updateBrand({ tagline: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Sub-Tagline
                </label>
                <input
                  type="text"
                  value={store.brand.subTagline}
                  onChange={(e) => updateBrand({ subTagline: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Headline Prefix
                </label>
                <input
                  type="text"
                  value={store.hero.headlinePrefix}
                  onChange={(e) => updateHero({ headlinePrefix: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Headline Gold Highlight
                </label>
                <input
                  type="text"
                  value={store.hero.headlineGold}
                  onChange={(e) => updateHero({ headlineGold: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                Subtitle Paragraph
              </label>
              <textarea
                rows={3}
                value={store.hero.subtitle}
                onChange={(e) => updateHero({ subtitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Top Reel Views Stat
                </label>
                <input
                  type="text"
                  value={store.brand.stats.topReelViews}
                  onChange={(e) =>
                    updateBrand({ stats: { ...store.brand.stats, topReelViews: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Followers Stat
                </label>
                <input
                  type="text"
                  value={store.brand.stats.followers}
                  onChange={(e) =>
                    updateBrand({ stats: { ...store.brand.stats, followers: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fabrics & Reels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-[#E5D7B7] p-6 space-y-4">
          <h3 className="font-display text-lg text-[#1A1611] border-b border-[#F2E9D6] pb-3">
            Luxury Fabrics
          </h3>
          <div className="space-y-3 text-xs">
            {store.fabrics.map((fab, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EAE0CA] space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={fab.name}
                    onChange={(e) => updateFabric(idx, { name: e.target.value })}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#E2D1AA] font-semibold"
                  />
                  <input
                    type="text"
                    value={fab.origin}
                    onChange={(e) => updateFabric(idx, { origin: e.target.value })}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#E2D1AA]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={fab.description}
                  onChange={(e) => updateFabric(idx, { description: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#E2D1AA]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-[#E5D7B7] p-6 space-y-4">
          <h3 className="font-display text-lg text-[#1A1611] border-b border-[#F2E9D6] pb-3">
            Instagram Lookbook Reels
          </h3>
          <div className="space-y-3 text-xs">
            {store.reels.map((reel, idx) => (
              <div
                key={reel.shortcode}
                className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EAE0CA] flex gap-3 items-start"
              >
                <div className="shrink-0 space-y-1">
                  <img
                    src={reel.image}
                    alt={reel.title}
                    className="w-16 h-24 rounded-xl object-cover border border-[#DFCCA2]"
                  />
                  <label className="block text-center text-[10px] font-semibold text-[#8E6A18] underline cursor-pointer">
                    Change
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleReelPhotoUpload(idx, e)}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={reel.title}
                    onChange={(e) => updateReel(idx, { title: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#E2D1AA]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={reel.views}
                      onChange={(e) => updateReel(idx, { views: e.target.value })}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#E2D1AA]"
                    />
                    <input
                      type="text"
                      value={reel.url}
                      onChange={(e) => updateReel(idx, { url: e.target.value })}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#E2D1AA]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Size Guide Editor */}
      <div className="bg-white rounded-3xl border border-[#E5D7B7] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2E9D6] pb-3">
          <div className="flex items-center gap-2">
            <Ruler className="w-4 h-4 text-[#B08727]" />
            <div>
              <h3 className="font-display text-lg text-[#1A1611]">Size Guide Editor</h3>
              <p className="text-[11px] text-[#756A58]">
                Customer Size Guide popup ke sizes, measurements aur sections yahan se edit karein
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addSection}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full btn-royal-gold text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Section</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateSizeGuide(DEFAULT_SIZE_GUIDE);
                onNotify('Size Guide defaults restored!');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF5EA] border border-[#D4B56A] text-xs font-semibold text-[#7D5C13] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
              Size Guide Heading
            </label>
            <input
              type="text"
              value={sizeGuide.title}
              onChange={(e) => updateSizeGuide({ ...sizeGuide, title: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
              Size Guide Subtitle
            </label>
            <input
              type="text"
              value={sizeGuide.subtitle}
              onChange={(e) => updateSizeGuide({ ...sizeGuide, subtitle: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
            />
          </div>
        </div>

        <div className="space-y-4">
          {sizeGuide.sections.map((section, sIdx) => (
            <div
              key={section.id}
              className="p-4 rounded-2xl bg-[#FDFBF7] border border-[#E6D7B6] space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={section.title}
                  onChange={(e) => patchSection(sIdx, { title: e.target.value })}
                  placeholder="Section Title"
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-white border border-[#E2D1AA] font-semibold text-[#1A1611]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addEntry(sIdx)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#D4B56A] text-[11px] font-semibold text-[#7D5C13] hover:bg-[#FAF5EA] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Size</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSection(sIdx)}
                    title="Delete Section"
                    className="p-2 rounded-full bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Description / Extra Sizing Note (Optional)
                </label>
                <input
                  type="text"
                  value={section.description || ''}
                  onChange={(e) => patchSection(sIdx, { description: e.target.value })}
                  placeholder="e.g. Taaj Cap Sizes: 21, 21.5, 22, 22.5 inches..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2D1AA]"
                />
              </div>

              {section.entries.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {section.entries.map((entry, eIdx) => (
                    <div
                      key={`${section.id}-edit-${eIdx}`}
                      className="flex items-center gap-1.5 bg-white p-2 rounded-xl border border-[#EAE0CA]"
                    >
                      <input
                        type="text"
                        value={entry.size}
                        onChange={(e) => updateEntry(sIdx, eIdx, 'size', e.target.value)}
                        placeholder="Size (50)"
                        className="w-20 px-2.5 py-1.5 rounded-lg bg-[#FDFBF7] border border-[#E2D1AA] font-bold text-center text-[#1A1611]"
                      />
                      <input
                        type="text"
                        value={entry.detail}
                        onChange={(e) => updateEntry(sIdx, eIdx, 'detail', e.target.value)}
                        placeholder={`5'2" – 5'4"`}
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#FDFBF7] border border-[#E2D1AA] text-[#5A5041]"
                      />
                      <button
                        type="button"
                        onClick={() => removeEntry(sIdx, eIdx)}
                        aria-label="Remove size"
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Admin Security: Change Password */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-3xl border border-[#E5D7B7] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2E9D6] pb-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#B08727]" />
            <h3 className="font-display text-lg text-[#1A1611]">Admin Security &amp; Password</h3>
          </div>
          <span className="text-[11px] text-[#756A58]">Minimum 6 characters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={curPw}
              onChange={(e) => setCurPw(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pwLoading}
          className="btn-royal-gold px-5 py-2 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
        >
          {pwLoading ? 'Updating...' : 'Update Admin Password'}
        </button>
      </form>
    </div>
  );
};
