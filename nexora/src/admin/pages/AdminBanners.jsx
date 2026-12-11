import { useState } from 'react'
import { Plus, Trash2, Save } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'
import ImageUploader from '../../components/common/ImageUploader'
import { BANNER_IMAGES } from '../../assets/images'

export default function AdminBanners() {
  const {
    banners,
    updateAnnouncement,
    updateHeroSlide,
    addHeroSlide,
    deleteHeroSlide,
    updatePromoBanner,
  } = useProducts()

  const [announcementDraft, setAnnouncementDraft] = useState(null)
  const [promoDraft, setPromoDraft] = useState(null)
  const announcementText = announcementDraft ?? (banners.announcement || '')
  const setAnnouncementText = (val) => setAnnouncementDraft(val)
  const promoForm = promoDraft ?? (banners.promoBanner || {})
  const setPromoForm = (val) => setPromoDraft(val)
  const [newSlide, setNewSlide] = useState({
    eyebrow: 'LIMITED OFFER',
    headline: '',
    description: '',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    image: BANNER_IMAGES.hero1,
  })

  const handleAddSlide = (e) => {
    e.preventDefault()
    if (!newSlide.headline.trim()) return
    addHeroSlide(newSlide)
    setNewSlide({
      eyebrow: 'NEW DROP',
      headline: '',
      description: '',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      image: BANNER_IMAGES.hero2,
    })
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
          Offers & Banner Management
        </h2>
        <p className="text-sm text-[#667085]">
          Customize the announcement bar, hero slider banners, and setup promotional banner live.
        </p>
      </div>

      {/* Announcement Bar */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-3">
        <h3 className="text-base font-bold text-[#101828]">Announcement Bar</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-4 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <button
            type="button"
            onClick={() => updateAnnouncement(announcementText)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Save className="h-4 w-4" />
            Save Message
          </button>
        </div>
      </div>

      {/* Hero Slides */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-[#101828]">
          Homepage Hero Slides ({banners.heroSlides.length})
        </h3>
        {banners.heroSlides.map((slide, idx) => (
          <div
            key={slide.id}
            className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Slide #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => deleteHeroSlide(slide.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EF4444] hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#101828] mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  value={slide.headline}
                  onChange={(e) =>
                    updateHeroSlide(slide.id, { headline: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <ImageUploader
                  label="Banner Image (Uploaded to ImgBB)"
                  value={slide.image}
                  onChange={(url) => updateHeroSlide(slide.id, { image: url })}
                  context="banners"
                  placeholder="Upload banner image or paste URL"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#101828] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={slide.description}
                  onChange={(e) =>
                    updateHeroSlide(slide.id, { description: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101828] mb-1">
                  CTA Button Text
                </label>
                <input
                  type="text"
                  value={slide.ctaText}
                  onChange={(e) =>
                    updateHeroSlide(slide.id, { ctaText: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101828] mb-1">
                  CTA Destination Route
                </label>
                <input
                  type="text"
                  value={slide.ctaLink}
                  onChange={(e) =>
                    updateHeroSlide(slide.id, { ctaLink: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        ))}

        {/* Add New Hero Slide */}
        <form
          onSubmit={handleAddSlide}
          className="rounded-2xl border border-dashed border-[#2563EB]/40 bg-blue-50/30 p-5 space-y-3"
        >
          <h4 className="text-sm font-bold text-[#101828]">Add New Promotional Slide</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Headline *"
              value={newSlide.headline}
              onChange={(e) =>
                setNewSlide({ ...newSlide, headline: e.target.value })
              }
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            />
            <div className="sm:col-span-2">
              <ImageUploader
                label="Slide Image (Uploaded to ImgBB)"
                value={newSlide.image}
                onChange={(url) => setNewSlide((prev) => ({ ...prev, image: url }))}
                context="banners"
                placeholder="Upload slide image or paste URL"
              />
              <p> This is testing</p>
            </div>
            <input
              type="text"
              placeholder="Description"
              value={newSlide.description}
              onChange={(e) =>
                setNewSlide({ ...newSlide, description: e.target.value })
              }
              className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="CTA Text"
              value={newSlide.ctaText}
              onChange={(e) =>
                setNewSlide({ ...newSlide, ctaText: e.target.value })
              }
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="CTA Route (/shop)"
              value={newSlide.ctaLink}
              onChange={(e) =>
                setNewSlide({ ...newSlide, ctaLink: e.target.value })
              }
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Add Banner Slide
          </button>
        </form>
      </div>

      {/* Mid-page Promotional Banner */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h3 className="text-base font-bold text-[#101828]">
          Mid-Page Promotional Banner
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={promoForm.headline || ''}
            onChange={(e) =>
              setPromoForm({ ...promoForm, headline: e.target.value })
            }
            placeholder="Heading"
            className="rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={promoForm.ctaText || ''}
            onChange={(e) =>
              setPromoForm({ ...promoForm, ctaText: e.target.value })
            }
            placeholder="CTA Text"
            className="rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={promoForm.description || ''}
            onChange={(e) =>
              setPromoForm({ ...promoForm, description: e.target.value })
            }
            placeholder="Description"
            className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
          />
          <div className="sm:col-span-2">
            <ImageUploader
              label="Promo Banner Image (Uploaded to ImgBB)"
              value={promoForm.image || ''}
              onChange={(url) => setPromoForm({ ...promoForm, image: url })}
              context="banners"
              placeholder="Upload promotional banner image"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => updatePromoBanner(promoForm)}
          className="rounded-xl bg-[#101828] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2563EB]"
        >
          Update Promo Banner
        </button>
      </div>
    </div>
  )
}
