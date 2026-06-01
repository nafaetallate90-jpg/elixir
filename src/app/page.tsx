'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '@/store/useStore'
import { t } from '@/lib/translations'
import { Toaster } from 'sonner'
import {
  Search, Heart, ShoppingBag, Menu, X, Star, ArrowRight,
  ChevronLeft, ChevronRight, Plus, Minus, Trash2, Eye,
  Instagram, Mail, Phone, MapPin, Clock, Shield, Truck,
  Package, LogOut, Settings, BarChart3, Edit, ImagePlus,
  Filter, ChevronDown, Gem, Sparkles, Crown, Globe, ArrowLeft, Gift, Check, MessageCircle
} from 'lucide-react'

/* ─────────────── TYPES ─────────────── */
interface Product {
  id: string; name: string; price: number; description: string
  type: string; sizes: string; image: string; images: string
  isBestSeller: boolean; isNewArrival: boolean; inStock: boolean
}

interface Order {
  id: string; fullName: string; city: string; phone: string; address: string
  quantity: number; size: string; paymentMethod: string; status: string
  productId: string | null; product?: { name: string; image: string; price: number } | null
  packId: string | null; pack?: { name: string; image: string } | null
  createdAt: string
}

interface Pack {
  id: string; name: string; price: number; description: string; image: string
  inStock: boolean; createdAt: string
  items: { product: Product }[]
}

// Helper to normalize pack data (API returns 'items')
function normalizePack(pack: any): Pack {
  return {
    ...pack,
    products: pack.items || pack.products || [],
  }
}

/* ─────────────── MAIN PAGE ─────────────── */
export default function HomePage() {
  const store = useStore()
  const [products, setProducts] = useState<Product[]>([])
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [heroImageIndex, setHeroImageIndex] = useState(0)
  const [packs, setPacks] = useState<Pack[]>([])

  // Apply direction on lang change
  useEffect(() => {
    document.documentElement.lang = store.lang
    document.documentElement.dir = store.dir
  }, [store.lang, store.dir])

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (store.searchQuery) params.set('search', store.searchQuery)
      if (store.filterType !== 'All') params.set('type', store.filterType)
      if (store.filterSort) params.set('sort', store.filterSort)
      if (store.filterPriceRange[0] > 0) params.set('minPrice', String(store.filterPriceRange[0]))
      if (store.filterPriceRange[1] < 1000) params.set('maxPrice', String(store.filterPriceRange[1]))
      const res = await fetch(`/api/products?${params}`)
      const data = await res.json()
      setProducts(data)
    } catch { /* empty */ } finally { setLoading(false) }
  }, [store.searchQuery, store.filterType, store.filterSort, store.filterPriceRange])

  useEffect(() => { fetchProducts() }, [fetchProducts])
  useEffect(() => {
    if (store.selectedProductId) {
      fetch(`/api/products/${store.selectedProductId}`).then(r => r.json()).then(setSelectedProduct).catch(() => {})
    }
  }, [store.selectedProductId])

  // Fetch packs
  useEffect(() => {
    fetch('/api/packs').then(r => r.json()).then(data => setPacks(data.map(normalizePack))).catch(() => {})
  }, [])

  useEffect(() => {
    const interval = setInterval(() => setHeroImageIndex(i => (i + 1) % 3), 5000)
    return () => clearInterval(interval)
  }, [])

  const bestSellers = products.filter(p => p.isBestSeller)
  const newArrivals = products.filter(p => p.isNewArrival)
  const wishlistProducts = products.filter(p => store.wishlist.includes(p.id))
  const isRTL = store.lang === 'ar'

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F0E8]" dir={store.dir}>
      <Toaster position="top-center" richColors theme="dark" />
      <Header />
      <AnimatePresence>
        {store.showMobileMenu && <MobileMenu onClose={() => store.setShowMobileMenu(false)} />}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {store.currentView === 'home' && (
          <motion.main key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <HeroSection heroImageIndex={heroImageIndex} />
            <BrandStory />
            <PacksSection packs={packs} products={products} />
            <BestSellers products={bestSellers} loading={loading} />
            <NewArrivals products={newArrivals} loading={loading} />
            <AllProducts products={products} loading={loading} />
            <Features />
          </motion.main>
        )}
        {store.currentView === 'product' && selectedProduct && (
          <motion.main key="product" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="pt-20 pb-20">
            <ProductDetail product={selectedProduct} relatedProducts={products.filter(p => p.id !== selectedProduct.id).slice(0, 4)} />
          </motion.main>
        )}
        {store.currentView === 'wishlist' && (
          <motion.main key="wishlist" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="pt-20 pb-20">
            <WishlistPage products={wishlistProducts} loading={loading} />
          </motion.main>
        )}
        {store.currentView === 'admin' && (
          <motion.main key="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="pt-20 pb-20">
            <AdminPanel products={products} onRefresh={fetchProducts} />
          </motion.main>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {store.showBuyModal && (
          <BuyModal product={products.find(p => p.id === store.buyModalProductId)} pack={packs.find(p => p.id === store.buyModalPackId)} onClose={store.closeBuyModal} />
        )}
      </AnimatePresence>

      <Footer />
      <WhatsAppButton />
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   HEADER
   ═══════════════════════════════════════════════════════════════ */
function Header() {
  const store = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [logoClickCount, setLogoClickCount] = useState(0)
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
  }, [])

  useEffect(() => {
    if (logoClickCount >= 2) {
      store.setView('admin')
      setLogoClickCount(0)
    }
    if (logoClickCount === 1) {
      const timer = setTimeout(() => setLogoClickCount(0), 800)
      return () => clearTimeout(timer)
    }
  }, [logoClickCount])

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? 'glass border-b border-[#2A2A2A]/50' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <button onClick={() => { setLogoClickCount(prev => prev + 1) }} className="flex items-center gap-2 group">
            <Gem className="w-6 h-6 sm:w-7 sm:h-7 text-[#C9A96E] group-hover:rotate-12 transition-transform duration-300" />
            <span className="text-xl sm:text-2xl font-light tracking-[0.3em] text-gradient-gold">ÉLIXIR</span>
          </button>

          <nav className="hidden md:flex items-center gap-8">
            {[
              { label: t('home', store.lang), view: 'home' as const },
              { label: t('bestSellers', store.lang), action: () => document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' }) },
              { label: t('newArrivals', store.lang), action: () => document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth' }) },
              { label: t('collection', store.lang), action: () => document.getElementById('all-products')?.scrollIntoView({ behavior: 'smooth' }) },
            ].map((item) => (
              <button key={item.label} onClick={() => item.view ? store.setView(item.view) : item.action?.()} className="text-sm tracking-widest text-[#8A8A8A] hover:text-[#C9A96E] transition-colors duration-300 uppercase">
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Toggle */}
            <button onClick={() => store.setLang(store.lang === 'ar' ? 'en' : 'ar')} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[#2A2A2A] text-xs text-[#8A8A8A] hover:text-[#C9A96E] hover:border-[#C9A96E]/30 transition-all duration-300" title={store.lang === 'ar' ? 'English' : 'العربية'}>
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{store.lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {/* Search */}
            <div className="hidden sm:flex items-center bg-[#1A1A1A] border border-[#2A2A2A] rounded-full px-4 py-2 w-48 focus-within:w-64 focus-within:border-[#C9A96E]/50 transition-all duration-300">
              <Search className="w-4 h-4 text-[#8A8A8A] mr-2 flex-shrink-0" />
              <input type="text" placeholder={t('search', store.lang)} value={store.searchQuery} onChange={(e) => store.setSearchQuery(e.target.value)} className="bg-transparent text-sm outline-none w-full text-[#F5F0E8] placeholder:text-[#555]" />
              {store.searchQuery && (
                <button onClick={() => store.setSearchQuery('')} className="text-[#8A8A8A] hover:text-[#C9A96E]"><X className="w-3 h-3" /></button>
              )}
            </div>

            <button onClick={() => store.setView('wishlist')} className="relative p-2 text-[#8A8A8A] hover:text-[#C9A96E] transition-colors duration-300">
              <Heart className="w-5 h-5" />
              {store.wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#C9A96E] text-[#0A0A0A] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">{store.wishlist.length}</span>
              )}
            </button>

            <button onClick={() => store.setShowMobileMenu(true)} className="md:hidden p-2 text-[#8A8A8A] hover:text-[#C9A96E] transition-colors">
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

/* ═══════════════════════════════════════════════════════════════
   MOBILE MENU
   ═══════════════════════════════════════════════════════════════ */
function MobileMenu({ onClose }: { onClose: () => void }) {
  const store = useStore()

  return (
    <motion.div initial={{ opacity: 0, x: store.dir === 'rtl' ? '-100%' : '100%' }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: store.dir === 'rtl' ? '-100%' : '100%' }} transition={{ type: 'spring', damping: 25 }} className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={`absolute top-0 bottom-0 w-72 bg-[#0A0A0A] border-[#2A2A2A] p-6 ${store.dir === 'rtl' ? 'right-0 border-l' : 'left-0 border-r'}`}>
        <div className="flex justify-between items-center mb-10">
          <span className="text-lg tracking-[0.3em] text-gradient-gold">ÉLIXIR</span>
          <button onClick={onClose} className="text-[#8A8A8A] hover:text-[#C9A96E]"><X className="w-6 h-6" /></button>
        </div>

        {/* Language Toggle */}
        <button onClick={() => store.setLang(store.lang === 'ar' ? 'en' : 'ar')} className="flex items-center gap-2 w-full py-3 mb-4 px-3 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[#8A8A8A] hover:text-[#C9A96E] text-sm transition-colors">
          <Globe className="w-4 h-4" />
          {store.lang === 'ar' ? 'English' : 'العربية'}
        </button>

        {/* Mobile Search */}
        <div className="flex items-center bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 mb-6">
          <Search className="w-4 h-4 text-[#8A8A8A] ml-2" />
          <input type="text" placeholder={t('search', store.lang)} value={store.searchQuery} onChange={(e) => { store.setSearchQuery(e.target.value); onClose() }} className="bg-transparent text-sm outline-none w-full text-[#F5F0E8] placeholder:text-[#555]" />
        </div>

        {[
          { label: t('home', store.lang), icon: <Gem className="w-4 h-4" />, view: 'home' as const },
          { label: t('wishlist', store.lang), icon: <Heart className="w-4 h-4" />, view: 'wishlist' as const },
        ].map((item) => (
          <button key={item.label} onClick={() => { store.setView(item.view); onClose() }} className={`flex items-center gap-3 w-full py-3 text-sm tracking-wider transition-colors duration-300 ${store.currentView === item.view ? 'text-[#C9A96E]' : 'text-[#8A8A8A] hover:text-[#F5F0E8]'}`}>
            {item.icon} {item.label}
            {item.label === t('wishlist', store.lang) && store.wishlist.length > 0 && (
              <span className="mr-auto bg-[#C9A96E] text-[#0A0A0A] text-[10px] font-bold px-2 py-0.5 rounded-full">{store.wishlist.length}</span>
            )}
          </button>
        ))}

        <div className="gold-divider my-6" />

        <a href="https://www.instagram.com/aw_parfume_officiel?igsh=MWt4ZGQwOWY3MGptZQ%3D%3D&utm_source=qr" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-3 text-sm text-[#8A8A8A] hover:text-[#C9A96E] transition-colors">
          <Instagram className="w-4 h-4" /> Instagram
        </a>
        <a href="https://www.tiktok.com/@aw_parfume.offici" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-3 text-sm text-[#8A8A8A] hover:text-[#C9A96E] transition-colors">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78 2.92 2.92 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
          TikTok
        </a>
        <a href="mailto:moroccomorocco489@gmail.com" className="flex items-center gap-3 py-3 text-sm text-[#8A8A8A] hover:text-[#C9A96E] transition-colors">
          <Mail className="w-4 h-4" /> {t('contact', store.lang)}
        </a>
      </div>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   HERO SECTION
   ═══════════════════════════════════════════════════════════════ */
function HeroSection({ heroImageIndex }: { heroImageIndex: number }) {
  const store = useStore()
  const heroImages = ['/hero-banner.png', '/products/perfume-1.png', '/products/perfume-8.png']

  return (
    <section className="relative h-screen min-h-[600px] max-h-[900px] overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div key={heroImageIndex} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5 }} className="absolute inset-0">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroImages[heroImageIndex]})` }} />
        </motion.div>
      </AnimatePresence>
      <div className="hero-overlay absolute inset-0" />
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#C9A96E]/30 to-transparent" />

      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-4">
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.3 }}>
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-px bg-[#C9A96E]/50" />
            <span className="text-[#C9A96E] text-xs sm:text-sm tracking-[0.5em] uppercase">{t('luxuryFragrances', store.lang)}</span>
            <div className="w-12 h-px bg-[#C9A96E]/50" />
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extralight tracking-[0.1em] mb-4 sm:mb-6">
            <span className="text-gradient-gold">{t('discoverYour', store.lang)}</span>
            <br />
            <span className="text-[#F5F0E8]">{t('essence', store.lang)}</span>
          </h1>

          <p className="text-[#8A8A8A] text-sm sm:text-base md:text-lg max-w-xl mx-auto mb-8 sm:mb-10 leading-relaxed font-light">
            {t('heroSubtitle', store.lang)}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => document.getElementById('all-products')?.scrollIntoView({ behavior: 'smooth' })} className="btn-gold px-8 py-3 sm:px-10 sm:py-4 rounded-full text-sm sm:text-base tracking-widest uppercase">
              {t('exploreCollection', store.lang)}
            </motion.button>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' })} className="px-8 py-3 sm:px-10 sm:py-4 rounded-full text-sm sm:text-base tracking-widest uppercase border border-[#C9A96E]/30 text-[#C9A96E] hover:bg-[#C9A96E]/10 transition-all duration-300">
              {t('bestSellersBtn', store.lang)}
            </motion.button>
          </div>
        </motion.div>
      </div>

      <motion.div animate={{ y: [0, 10, 0] }} transition={{ duration: 2, repeat: Infinity }} className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <span className="text-[#555] text-[10px] tracking-[0.3em] uppercase">{t('scroll', store.lang)}</span>
        <ChevronDown className="w-4 h-4 text-[#555]" />
      </motion.div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   BRAND STORY
   ═══════════════════════════════════════════════════════════════ */
function BrandStory() {
  const store = useStore()
  return (
    <section className="py-16 sm:py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0A] via-[#0D0D0D] to-[#0A0A0A]" />
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
          <Crown className="w-10 h-10 sm:w-12 sm:h-12 text-[#C9A96E] mx-auto mb-6 opacity-60" />
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extralight tracking-wider mb-6 sm:mb-8">
            {t('theArtOf', store.lang)} <span className="text-gradient-gold">{t('luxury', store.lang)}</span>
          </h2>
          <div className="gold-divider w-24 mx-auto mb-8" />
          <p className="text-[#8A8A8A] text-sm sm:text-base leading-relaxed max-w-2xl mx-auto mb-4" style={{ direction: store.dir, textAlign: 'justify' }}>
            {t('brandP1', store.lang)}
          </p>
          <p className="text-[#8A8A8A] text-sm sm:text-base leading-relaxed max-w-2xl mx-auto" style={{ direction: store.dir, textAlign: 'justify' }}>
            {t('brandP2', store.lang)}
          </p>
        </motion.div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   PRODUCT CARD
   ═══════════════════════════════════════════════════════════════ */
function ProductCard({ product, index }: { product: Product; index: number }) {
  const store = useStore()
  const isWished = store.wishlist.includes(product.id)

  return (
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: index * 0.1 }} className="group relative">
      <div className="luxury-card border border-[#2A2A2A] rounded-xl overflow-hidden bg-[#1A1A1A] h-full flex flex-col">
        <div className="relative aspect-square overflow-hidden bg-[#111] cursor-pointer" onClick={() => store.selectProduct(product.id)}>
          <img src={product.image} alt={product.name} className="w-full h-full object-cover img-zoom" loading="lazy" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center">
            <motion.div initial={{ scale: 0.8, opacity: 0 }} whileHover={{ scale: 1 }} className="flex gap-3">
              <button className="p-3 bg-white/10 backdrop-blur-md rounded-full hover:bg-[#C9A96E] hover:text-[#0A0A0A] transition-all duration-300 text-white"><Eye className="w-5 h-5" /></button>
              <button onClick={(e) => { e.stopPropagation(); store.openBuyModal(product.id) }} className="p-3 bg-white/10 backdrop-blur-md rounded-full hover:bg-[#C9A96E] hover:text-[#0A0A0A] transition-all duration-300 text-white"><ShoppingBag className="w-5 h-5" /></button>
            </motion.div>
          </div>
          <div className="absolute top-3 start-3 flex flex-col gap-2">
            {product.isBestSeller && (
              <span className="bg-[#C9A96E] text-[#0A0A0A] text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wider uppercase flex items-center gap-1"><Star className="w-3 h-3 fill-current" /> {t('bestSeller', store.lang)}</span>
            )}
            {product.isNewArrival && (
              <span className="bg-white/10 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wider uppercase flex items-center gap-1"><Sparkles className="w-3 h-3" /> {t('new', store.lang)}</span>
            )}
            {!product.inStock && (
              <span className="bg-red-500/80 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wider uppercase">{t('soldOut', store.lang)}</span>
            )}
          </div>
          <button onClick={(e) => { e.stopPropagation(); store.toggleWishlist(product.id) }} className={`absolute top-3 end-3 p-2 rounded-full backdrop-blur-md transition-all duration-300 ${isWished ? 'bg-[#C9A96E] text-[#0A0A0A]' : 'bg-white/10 text-white hover:bg-white/20'}`}>
            <Heart className={`w-4 h-4 ${isWished ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="p-4 sm:p-5 flex flex-col flex-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-[#C9A96E] tracking-[0.2em] uppercase font-medium">{product.type}</span>
            <div className="flex items-center gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 text-[#C9A96E] fill-current" />)}</div>
          </div>
          <h3 className="text-base sm:text-lg font-light tracking-wider mb-2 cursor-pointer hover:text-[#C9A96E] transition-colors duration-300" onClick={() => store.selectProduct(product.id)}>{product.name}</h3>
          <p className="text-[#555] text-xs mb-4 line-clamp-2 flex-1 leading-relaxed">{product.description.substring(0, 100)}...</p>
          <div className="flex items-center justify-between mt-auto pt-3 border-t border-[#2A2A2A]">
            <div>
              <span className="text-lg sm:text-xl font-light text-[#C9A96E]">{product.price} DH</span>
            </div>
            <button onClick={() => store.openBuyModal(product.id)} disabled={!product.inStock} className="text-xs tracking-wider text-[#C9A96E] hover:text-[#E8D5A3] transition-colors uppercase flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed">
              {t('buyNow', store.lang)} {store.dir === 'rtl' ? <ArrowLeft className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   PACKS SECTION
   ═══════════════════════════════════════════════════════════════ */
function PacksSection({ packs, products }: { packs: Pack[]; products: Product[] }) {
  const store = useStore()
  if (packs.length === 0) return null

  return (
    <section id="packs" className="py-16 sm:py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0A] via-[#141210] to-[#0A0A0A]" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10 sm:mb-14">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-px bg-[#C9A96E]/50" />
            <Gift className="w-5 h-5 text-[#C9A96E]" />
            <div className="w-12 h-px bg-[#C9A96E]/50" />
          </div>
          <span className="text-[#C9A96E] text-xs tracking-[0.5em] uppercase">{t('specialPacks', store.lang)}</span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extralight tracking-wider mt-2">
            {store.lang === 'ar' ? 'باقات' : 'Packs'} <span className="text-gradient-gold">{store.lang === 'ar' ? 'مميزة' : 'Spéciaux'}</span>
          </h2>
          <p className="text-[#8A8A8A] text-sm mt-3 max-w-lg mx-auto">{t('specialPacksSubtitle', store.lang)}</p>
          <div className="gold-divider w-20 mx-auto mt-6" />
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {packs.map((pack, i) => (
            <motion.div
              key={pack.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.15 }}
              className="group"
            >
              <div className="luxury-card border border-[#C9A96E]/20 rounded-2xl overflow-hidden bg-gradient-to-b from-[#1A1710] to-[#141414] h-full flex flex-col relative">
                {/* Pack badge */}
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#C9A96E] to-transparent" />
                
                <div className="p-6 sm:p-8 flex flex-col h-full">
                  {/* Pack icon */}
                  <div className="w-16 h-16 rounded-2xl bg-[#C9A96E]/10 border border-[#C9A96E]/20 flex items-center justify-center mb-5 group-hover:bg-[#C9A96E]/20 transition-colors duration-500">
                    <Gift className="w-8 h-8 text-[#C9A96E]" />
                  </div>

                  {/* Pack name */}
                  <h3 className="text-xl sm:text-2xl font-light tracking-wider mb-2 text-gradient-gold">{pack.name}</h3>
                  
                  {pack.description && (
                    <p className="text-[#8A8A8A] text-xs leading-relaxed mb-4">{pack.description}</p>
                  )}

                  {/* Products in pack */}
                  <div className="flex-1 mb-6">
                    <p className="text-[10px] text-[#C9A96E] tracking-widest uppercase mb-3">{t('packContains', store.lang)}</p>
                    <div className="space-y-2">
                      {pack.products.map((pp) => (
                        <div key={pp.product.id} className="flex items-center gap-3 bg-[#0A0A0A]/50 rounded-lg px-3 py-2">
                          <img src={pp.product.image} alt="" className="w-10 h-10 rounded-lg object-cover border border-[#2A2A2A]" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-[#F5F0E8] truncate">{pp.product.name}</p>
                            <p className="text-[10px] text-[#555]">{pp.product.type}</p>
                          </div>
                          <Check className="w-4 h-4 text-[#C9A96E] flex-shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Price and action */}
                  <div className="pt-4 border-t border-[#2A2A2A] flex items-center justify-between">
                    <div>
                      <span className="text-2xl sm:text-3xl font-light text-[#C9A96E]">{pack.price}</span>
                      <span className="text-sm text-[#8A8A8A] ms-1">{t('dh', store.lang)}</span>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => store.openBuyModal('', pack.id)}
                      disabled={!pack.inStock}
                      className="btn-gold px-5 py-2.5 rounded-full text-xs tracking-widest uppercase flex items-center gap-2 disabled:opacity-30"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {pack.inStock ? t('buyNow', store.lang) : t('soldOut', store.lang)}
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   BEST SELLERS
   ═══════════════════════════════════════════════════════════════ */
function BestSellers({ products, loading }: { products: Product[]; loading: boolean }) {
  const store = useStore()
  if (loading) return <LoadingGrid />
  if (products.length === 0) return null
  return (
    <section id="best-sellers" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10 sm:mb-14">
          <span className="text-[#C9A96E] text-xs tracking-[0.5em] uppercase">{t('mostLoved', store.lang)}</span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extralight tracking-wider mt-2">{t('bestSellersTitle', store.lang)} <span className="text-gradient-gold">{t('bestSellers', store.lang)}</span></h2>
          <div className="gold-divider w-20 mx-auto mt-4" />
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">{products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   NEW ARRIVALS
   ═══════════════════════════════════════════════════════════════ */
function NewArrivals({ products, loading }: { products: Product[]; loading: boolean }) {
  const store = useStore()
  if (loading) return <LoadingGrid />
  if (products.length === 0) return null
  return (
    <section id="new-arrivals" className="py-16 sm:py-24 bg-gradient-to-b from-[#0A0A0A] via-[#0D0D0D] to-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10 sm:mb-14">
          <span className="text-[#C9A96E] text-xs tracking-[0.5em] uppercase">{t('justLanded', store.lang)}</span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extralight tracking-wider mt-2">{t('newArrivalsTitle', store.lang)} <span className="text-gradient-gold">{t('newArrivals', store.lang)}</span></h2>
          <div className="gold-divider w-20 mx-auto mt-4" />
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">{products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   ALL PRODUCTS
   ═══════════════════════════════════════════════════════════════ */
function AllProducts({ products, loading }: { products: Product[]; loading: boolean }) {
  const store = useStore()
  const [showFilters, setShowFilters] = useState(false)
  const typeLabels: Record<string, string> = { All: store.lang === 'ar' ? 'الكل' : 'All', Men: store.lang === 'ar' ? 'رجالي' : 'Men', Women: store.lang === 'ar' ? 'نسائي' : 'Women', Unisex: store.lang === 'ar' ? 'مشترك' : 'Unisex' }

  return (
    <section id="all-products" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10 sm:mb-14">
          <span className="text-[#C9A96E] text-xs tracking-[0.5em] uppercase">{t('ourCollection', store.lang)}</span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extralight tracking-wider mt-2">{t('fullCollection', store.lang)} <span className="text-gradient-gold">{t('collection', store.lang)}</span></h2>
          <div className="gold-divider w-20 mx-auto mt-4" />
        </motion.div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-[#2A2A2A]">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {['All', 'Men', 'Women', 'Unisex'].map((type) => (
              <button key={type} onClick={() => store.setFilterType(type)} className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 ${store.filterType === type ? 'bg-[#C9A96E] text-[#0A0A0A] font-semibold' : 'bg-[#1A1A1A] text-[#8A8A8A] border border-[#2A2A2A] hover:border-[#C9A96E]/30 hover:text-[#F5F0E8]'}`}>
                {typeLabels[type]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <select value={store.filterSort} onChange={(e) => store.setFilterSort(e.target.value)} className="bg-[#1A1A1A] border border-[#2A2A2A] text-[#8A8A8A] text-xs sm:text-sm rounded-lg px-3 py-2 outline-none focus:border-[#C9A96E]/50 appearance-none cursor-pointer">
              <option value="createdAt">{t('newest', store.lang)}</option>
              <option value="price-asc">{t('priceLowHigh', store.lang)}</option>
              <option value="price-desc">{t('priceHighLow', store.lang)}</option>
              <option value="name">{t('nameAZ', store.lang)}</option>
            </select>
            <button onClick={() => setShowFilters(!showFilters)} className="sm:hidden flex items-center gap-2 px-3 py-2 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-[#8A8A8A] text-sm"><Filter className="w-4 h-4" /> {t('filters', store.lang)}</button>
          </div>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mb-6">
              <div className="bg-[#1A1A1A] rounded-lg p-4 border border-[#2A2A2A]">
                <div className="flex items-center gap-4">
                  <span className="text-xs text-[#8A8A8A]">{t('priceRange', store.lang)}</span>
                  <input type="range" min={0} max={1000} step={50} value={store.filterPriceRange[1]} onChange={(e) => store.setFilterPriceRange([0, parseInt(e.target.value)])} className="flex-1 accent-[#C9A96E]" />
                  <span className="text-xs text-[#C9A96E] font-medium">0 - {store.filterPriceRange[1]} DH</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-[#555] text-xs mb-6 tracking-wider">
          {products.length} {t('perfumesFound', store.lang)}
          {store.searchQuery && ` ${t('forQuery', store.lang)} "${store.searchQuery}"`}
        </p>

        {loading ? <LoadingGrid /> : products.length === 0 ? (
          <div className="text-center py-20">
            <Gem className="w-16 h-16 text-[#2A2A2A] mx-auto mb-4" />
            <p className="text-[#555] text-sm">{t('noResults', store.lang)}</p>
            <button onClick={() => { store.setFilterType('All'); store.setSearchQuery(''); store.setFilterPriceRange([0, 1000]) }} className="mt-4 text-[#C9A96E] text-sm hover:underline">{t('clearFilters', store.lang)}</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">{products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
        )}
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   PRODUCT DETAIL
   ═══════════════════════════════════════════════════════════════ */
function ProductDetail({ product, relatedProducts }: { product: Product; relatedProducts: Product[] }) {
  const store = useStore()
  const selectedSize = ''
  const [quantity, setQuantity] = useState(1)
  const [imageLoaded, setImageLoaded] = useState(false)
  const isWished = store.wishlist.includes(product.id)
  const ArrowIcon = store.dir === 'rtl' ? ArrowRight : ArrowLeft

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2 text-xs text-[#555] mb-8">
        <button onClick={() => store.setView('home')} className="hover:text-[#C9A96E] transition-colors">{t('home', store.lang)}</button>
        {store.dir === 'rtl' ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        <span className="text-[#C9A96E]">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12">
        <motion.div initial={{ opacity: 0, x: store.dir === 'rtl' ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="relative">
          <div className="aspect-square rounded-2xl overflow-hidden bg-[#111] border border-[#2A2A2A] relative group">
            {!imageLoaded && <div className="absolute inset-0 bg-[#1A1A1A] animate-pulse" />}
            <img src={product.image} alt={product.name} className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setImageLoaded(true)} />
            {product.isBestSeller && <div className="absolute top-4 start-4 bg-[#C9A96E] text-[#0A0A0A] text-xs font-bold px-3 py-1.5 rounded-full tracking-wider uppercase flex items-center gap-1"><Star className="w-3 h-3 fill-current" /> {t('bestSeller', store.lang)}</div>}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: store.dir === 'rtl' ? -20 : 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="flex flex-col">
          <span className="text-[#C9A96E] text-xs tracking-[0.3em] uppercase mb-2">{product.type}</span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extralight tracking-wider mb-4">{product.name}</h1>
          <div className="flex items-center gap-2 mb-6">
            <div className="flex items-center gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 text-[#C9A96E] fill-current" />)}</div>
            <span className="text-[#555] text-xs">5.0 · {t('exceptional', store.lang)}</span>
          </div>
          <div className="flex items-baseline gap-2 mb-6">
            <span className="text-3xl sm:text-4xl font-light text-[#C9A96E]">{product.price} DH</span>
          </div>
          <div className="gold-divider mb-6" />
          <p className="text-[#8A8A8A] text-sm leading-relaxed mb-8" style={{ direction: store.dir, textAlign: 'justify' }}>{product.description}</p>

          <div className="space-y-5 mb-8">
            <div>
              <label className="text-xs text-[#555] tracking-wider uppercase mb-3 block">{t('type', store.lang)}</label>
              <div className="flex gap-2">
                {['Men', 'Women', 'Unisex'].map((tp) => (
                  <span key={tp} className={`px-4 py-2 rounded-full text-xs tracking-wider transition-all duration-300 ${product.type === tp ? 'bg-[#C9A96E] text-[#0A0A0A] font-semibold' : 'bg-[#1A1A1A] text-[#555] border border-[#2A2A2A]'}`}>
                    {tp === 'Men' ? (store.lang === 'ar' ? 'رجالي' : 'Men') : tp === 'Women' ? (store.lang === 'ar' ? 'نسائي' : 'Women') : (store.lang === 'ar' ? 'مشترك' : 'Unisex')}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-[#555] tracking-wider uppercase mb-3 block">{t('quantity', store.lang)}</label>
              <div className="flex items-center gap-0 border border-[#2A2A2A] rounded-full w-fit">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-3 text-[#8A8A8A] hover:text-[#C9A96E] transition-colors"><Minus className="w-4 h-4" /></button>
                <span className="w-12 text-center text-sm font-medium">{quantity}</span>
                <button onClick={() => setQuantity(quantity + 1)} className="p-3 text-[#8A8A8A] hover:text-[#C9A96E] transition-colors"><Plus className="w-4 h-4" /></button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-8">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => store.openBuyModal(product.id)} disabled={!product.inStock} className="btn-gold flex-1 py-4 rounded-full text-sm tracking-widest uppercase flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed">
              <ShoppingBag className="w-4 h-4" /> {product.inStock ? t('buyNow', store.lang) : t('soldOut', store.lang)}
            </motion.button>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => store.toggleWishlist(product.id)} className={`px-6 py-4 rounded-full text-sm tracking-widest uppercase border transition-all duration-300 flex items-center justify-center gap-2 ${isWished ? 'border-[#C9A96E] bg-[#C9A96E]/10 text-[#C9A96E]' : 'border-[#2A2A2A] text-[#8A8A8A] hover:border-[#C9A96E]/30 hover:text-[#F5F0E8]'}`}>
              <Heart className={`w-4 h-4 ${isWished ? 'fill-current' : ''}`} /> {isWished ? t('wishlisted', store.lang) : t('wishlistBtn', store.lang)}
            </motion.button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: <Truck className="w-4 h-4" />, label: t('freeDelivery', store.lang) },
              { icon: <Shield className="w-4 h-4" />, label: t('authentic', store.lang) },
              { icon: <Package className="w-4 h-4" />, label: t('giftWrapped', store.lang) },
            ].map((badge) => (
              <div key={badge.label} className="flex flex-col items-center gap-1.5 py-3 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A]">
                <span className="text-[#C9A96E]">{badge.icon}</span>
                <span className="text-[10px] text-[#555] tracking-wider">{badge.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {relatedProducts.length > 0 && (
        <div className="mt-16 sm:mt-24">
          <h3 className="text-2xl sm:text-3xl font-extralight tracking-wider text-center mb-8 sm:mb-10">
            {t('youMayAlso', store.lang)} <span className="text-gradient-gold">{t('like', store.lang)}</span>
          </h3>
          <div className="gold-divider w-16 mx-auto mb-10" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">{relatedProducts.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
        </div>
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   WISHLIST PAGE
   ═══════════════════════════════════════════════════════════════ */
function WishlistPage({ products, loading }: { products: Product[]; loading: boolean }) {
  const store = useStore()
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <Heart className="w-10 h-10 text-[#C9A96E] mx-auto mb-4" />
        <h2 className="text-3xl sm:text-4xl font-extralight tracking-wider">{t('myWishlist', store.lang)} <span className="text-gradient-gold">{t('wishlist', store.lang)}</span></h2>
        <div className="gold-divider w-20 mx-auto mt-4" />
      </div>
      {loading ? <LoadingGrid /> : products.length === 0 ? (
        <div className="text-center py-20">
          <Heart className="w-16 h-16 text-[#2A2A2A] mx-auto mb-4" />
          <p className="text-[#555] text-sm mb-2">{t('wishlistEmpty', store.lang)}</p>
          <p className="text-[#555] text-xs">{t('browseCollection', store.lang)}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">{products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   BUY MODAL
   ═══════════════════════════════════════════════════════════════ */
function BuyModal({ product, pack, onClose }: { product: Product | undefined; pack?: Pack; onClose: () => void }) {
  const store = useStore()
  const [form, setForm] = useState({ fullName: '', city: '', phone: '', address: '', quantity: '1', size: '100ml', paymentMethod: 'Cash on Delivery' })
  const [submitting, setSubmitting] = useState(false)
  const [whatsappUrl, setWhatsappUrl] = useState('')
  const [orderSuccess, setOrderSuccess] = useState(false)
  const isPack = !!pack

  if (!product && !pack) return null
  const sizes = product?.sizes.split(',') || []
  const itemPrice = isPack ? pack!.price : product!.price
  const itemName = isPack ? pack!.name : product!.name
  const currency = 'DH'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const body: any = { ...form, currency: 'MAD' }
      if (isPack) { body.packId = pack!.id } else { body.productId = product!.id }
      const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (data.whatsappUrl) {
        setWhatsappUrl(data.whatsappUrl)
        setOrderSuccess(true)
      } else {
        onClose()
      }
    } catch {
      const { toast } = await import('sonner')
      toast.error(t('orderFailed', store.lang))
    } finally { setSubmitting(false) }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-[#141414] border border-[#2A2A2A] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">

        {orderSuccess ? (
          <>
            <div className="p-8 sm:p-10 text-center space-y-6">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5 }} className="w-20 h-20 mx-auto rounded-full bg-[#25D366]/10 flex items-center justify-center">
                <MessageCircle className="w-10 h-10 text-[#25D366]" />
              </motion.div>
              <div>
                <h3 className="text-xl font-light tracking-wider text-[#C9A96E] mb-2">
                  {store.lang === 'ar' ? 'تم تسجيل طلبك بنجاح!' : 'Order Placed Successfully!'}
                </h3>
                <p className="text-sm text-[#8A8A8A] leading-relaxed">
                  {store.lang === 'ar'
                    ? 'اضغط على الزر أدناه لتأكيد طلبك عبر واتساب. الرسالة ستكون جاهزة ومحضّرة، فقط اضغط إرسال.'
                    : 'Click the button below to confirm your order via WhatsApp. The message will be ready, just press send.'}
                </p>
              </div>
              <motion.a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-3 w-full py-4 rounded-full bg-[#25D366] text-white font-medium text-sm tracking-wider uppercase hover:bg-[#20BD5A] transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                {store.lang === 'ar' ? 'تأكيد الطلب عبر واتساب' : 'Confirm Order via WhatsApp'}
              </motion.a>
              <button onClick={onClose} className="text-xs text-[#555] hover:text-[#C9A96E] transition-colors tracking-wider">
                {store.lang === 'ar' ? 'العودة للمتجر' : 'Back to Store'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="sticky top-0 bg-[#141414] border-b border-[#2A2A2A] p-4 sm:p-6 flex items-center justify-between rounded-t-2xl z-10">
              <div>
                <h3 className="text-lg font-light tracking-wider">{t('placeOrder', store.lang)}</h3>
                <p className="text-xs text-[#555] mt-0.5">{isPack ? `🎁 ${pack!.name} · ${pack!.price} DH` : `🧴 ${product!.name}`}</p>
              </div>
              <button onClick={onClose} className="text-[#8A8A8A] hover:text-[#C9A96E] transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
              <div>
                <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('fullName', store.lang)} *</label>
                <input required type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder={t('enterFullName', store.lang)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('city', store.lang)} *</label>
                  <input required type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" />
                </div>
                <div>
                  <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('phone', store.lang)} *</label>
                  <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder={t('phonePlaceholder', store.lang)} />
                </div>
              </div>
              <div>
                <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('exactAddress', store.lang)} *</label>
                <input required type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder={t('addressPlaceholder', store.lang)} />
              </div>
              <div>
                <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('quantity', store.lang)}</label>
                <input type="number" min="1" max="10" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8]" />
              </div>
              <div>
                <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('paymentMethod', store.lang)}</label>
                <div className="flex gap-3">
                  {[
                    { val: 'Cash on Delivery', label: t('cashOnDelivery', store.lang) },
                    { val: 'Bank Transfer', label: t('bankTransfer', store.lang) },
                  ].map((method) => (
                    <button key={method.val} type="button" onClick={() => setForm({ ...form, paymentMethod: method.val })} className={`flex-1 py-3 rounded-lg text-xs tracking-wider transition-all duration-300 ${form.paymentMethod === method.val ? 'bg-[#C9A96E]/10 border border-[#C9A96E] text-[#C9A96E]' : 'bg-[#1A1A1A] border border-[#2A2A2A] text-[#555] hover:border-[#C9A96E]/30'}`}>{method.label}</button>
                  ))}
                </div>
              </div>
              <div className="bg-[#1A1A1A] rounded-lg p-4 border border-[#2A2A2A]">
                <div className="flex justify-between text-sm mb-2"><span className="text-[#8A8A8A]">{isPack ? t('specialPacks', store.lang) : t('product', store.lang)}</span><span>{itemName}</span></div>
                {isPack && pack!.products.map((pp) => (
                  <div key={pp.product.id} className="flex justify-between text-xs text-[#555] mb-1"><span>• {pp.product.name}</span></div>
                ))}
                <div className="flex justify-between text-sm mb-2"><span className="text-[#8A8A8A]">{t('quantity', store.lang)}</span><span>{form.quantity}</span></div>
                <div className="gold-divider my-2" />
                <div className="flex justify-between text-sm font-medium"><span>{t('total', store.lang)}</span><span className="text-[#C9A96E]">{itemPrice * parseInt(form.quantity || '1')} {currency}</span></div>
              </div>
              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} type="submit" disabled={submitting} className="btn-gold w-full py-4 rounded-full text-sm tracking-widest uppercase flex items-center justify-center gap-2 disabled:opacity-50">
                {submitting ? <span className="animate-pulse">{t('processing', store.lang)}</span> : <><ShoppingBag className="w-4 h-4" /> {t('placeOrderWA', store.lang)}</>}
              </motion.button>
              <p className="text-[10px] text-[#555] text-center">{t('orderSentNote', store.lang)}</p>
            </form>
          </>
        )}
      </motion.div>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   ADMIN PANEL
   ═══════════════════════════════════════════════════════════════ */
function AdminPanel({ products, onRefresh }: { products: Product[]; onRefresh: () => void }) {
  const store = useStore()
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'packs' | 'orders' | 'add' | 'addPack'>('dashboard')
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editForm, setEditForm] = useState<any>({})
  const [addForm, setAddForm] = useState({ name: '', price: '', description: '', type: 'Unisex', sizes: '50ml,100ml', image: '/products/perfume-1.png', images: '/products/perfume-1.png', isBestSeller: false, isNewArrival: true, inStock: true })
  const [adding, setAdding] = useState(false)
  const [packFormData, setPackFormData] = useState({ name: '', price: '', description: '', image: '/products/perfume-1.png', inStock: true, selectedProductIds: '' })
  const [packAdding, setPackAdding] = useState(false)
  const [allPacks, setAllPacks] = useState<any[]>([])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials) })
      const data = await res.json()
      if (data.success) { store.adminLogin(data.token); setLoginError(''); loadDashboard() } else setLoginError(t('invalidCredentials', store.lang))
    } catch { setLoginError(t('loginFailed', store.lang)) }
  }

  const loadDashboard = async () => {
    try {
      const [dashRes, ordersRes, packsRes] = await Promise.all([fetch('/api/admin/dashboard'), fetch('/api/admin/orders'), fetch('/api/packs')])
      setDashboardData(await dashRes.json())
      setOrders(await ordersRes.json())
      setAllPacks((await packsRes.json()).map(normalizePack))
    } catch { /* empty */ }
  }

  useEffect(() => { if (store.isAdminLoggedIn) loadDashboard() }, [store.isAdminLoggedIn])

  const handleDeleteProduct = async (id: string) => {
    if (!confirm(t('confirmDelete', store.lang))) return
    try { await fetch(`/api/products/${id}`, { method: 'DELETE' }); onRefresh(); loadDashboard() } catch { /* empty */ }
  }

  const handleToggleStock = async (product: Product) => {
    try { await fetch(`/api/products/${product.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...product, inStock: !product.inStock }) }); onRefresh(); loadDashboard() } catch { /* empty */ }
  }

  const handleUpdateOrderStatus = async (id: string, status: string) => {
    try { await fetch('/api/admin/orders', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); loadDashboard() } catch { /* empty */ }
  }

  const openEditModal = (product: Product) => { setEditingProduct(product); setEditForm({ ...product, price: String(product.price) }) }
  const handleSaveEdit = async () => {
    if (!editingProduct) return
    try { await fetch(`/api/products/${editingProduct.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) }); setEditingProduct(null); onRefresh(); loadDashboard() } catch { /* empty */ }
  }

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault(); setAdding(true)
    try {
      const res = await fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(addForm) })
      if (res.ok) {
        setAddForm({ name: '', price: '', description: '', type: 'Unisex', sizes: '50ml,100ml', image: '/products/perfume-1.png', images: '/products/perfume-1.png', isBestSeller: false, isNewArrival: true, inStock: true })
        onRefresh(); loadDashboard(); setActiveTab('products')
        const { toast } = await import('sonner'); toast.success(t('productAdded', store.lang))
      }
    } catch { /* empty */ } finally { setAdding(false) }
  }

  const handleImageUpload = async (file: File) => {
    // Show preview immediately using base64
    const reader = new FileReader()
    reader.onload = (e) => {
      const b64 = e.target?.result as string
      if (b64) {
        setAddForm(f => ({ ...f, image: b64, images: b64 }))
        setPackFormData(f => ({ ...f, image: b64 }))
        if (editingProduct) setEditForm(f => ({ ...f, image: b64, images: b64 }))
      }
    }
    reader.readAsDataURL(file)
    // Upload to server - save to public/uploads/ for persistence
    try {
      const fd = new FormData(); fd.append('image', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      if (res.ok) {
        const data = await res.json()
        if (data.url) {
          // Override base64 with persistent server URL
          setAddForm(f => ({ ...f, image: data.url, images: data.url }))
          setPackFormData(f => ({ ...f, image: data.url }))
          if (editingProduct) setEditForm(f => ({ ...f, image: data.url, images: data.url }))
        }
      }
    } catch {
      // Server upload failed - base64 from FileReader is already set as fallback
      console.log('Server upload failed, using base64 fallback')
    }
  }

  const handleDeletePack = async (id: string) => {
    if (!confirm(t('confirmDelete', store.lang))) return
    try { await fetch(`/api/packs/${id}`, { method: 'DELETE' }); loadDashboard() } catch { /* empty */ }
  }

  const handleAddPack = async (e: React.FormEvent) => {
    e.preventDefault(); setPackAdding(true)
    try {
      const productIds = packFormData.selectedProductIds.split(',').filter(Boolean).map(s => s.trim())
      const res = await fetch('/api/packs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...packFormData, price: parseFloat(packFormData.price), productIds })
      })
      if (res.ok) {
        setPackFormData({ name: '', price: '', description: '', image: '/products/perfume-1.png', inStock: true, selectedProductIds: '' })
        loadDashboard(); setActiveTab('packs')
        const { toast } = await import('sonner'); toast.success(store.lang === 'ar' ? 'تمت إضافة الباقة!' : 'Pack added!')
      }
    } catch { /* empty */ } finally { setPackAdding(false) }
  }

  const statusLabels: Record<string, string> = {
    Pending: store.lang === 'ar' ? 'قيد الانتظار' : 'Pending',
    Confirmed: store.lang === 'ar' ? 'مؤكد' : 'Confirmed',
    Shipped: store.lang === 'ar' ? 'تم الشحن' : 'Shipped',
    Delivered: store.lang === 'ar' ? 'تم التوصيل' : 'Delivered',
    Cancelled: store.lang === 'ar' ? 'ملغي' : 'Cancelled',
  }

  if (!store.isAdminLoggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 pt-20">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-[#141414] border border-[#2A2A2A] rounded-2xl p-6 sm:p-8">
          <div className="text-center mb-8">
            <Shield className="w-12 h-12 text-[#C9A96E] mx-auto mb-4" />
            <h2 className="text-2xl font-light tracking-wider">{t('adminLogin', store.lang)} <span className="text-gradient-gold">{t('login', store.lang)}</span></h2>
            <p className="text-[#555] text-xs mt-2">{t('enterCredentials', store.lang)}</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('username', store.lang)}</label>
              <input type="text" value={credentials.username} onChange={(e) => setCredentials({ ...credentials, username: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder="admin" />
            </div>
            <div>
              <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('password', store.lang)}</label>
              <input type="password" value={credentials.password} onChange={(e) => setCredentials({ ...credentials, password: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder="••••••••" />
            </div>
            {loginError && <p className="text-red-400 text-xs text-center">{loginError}</p>}
            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} type="submit" className="btn-gold w-full py-3 rounded-full text-sm tracking-widest uppercase">{t('login', store.lang)}</motion.button>
          </form>
          <p className="text-[10px] text-[#555] text-center mt-6">{t('defaultCreds', store.lang)}</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-light tracking-wider"><span className="text-gradient-gold">{t('adminLogin', store.lang)}</span> {t('dashboard', store.lang)}</h2>
          <p className="text-[#555] text-xs mt-1">{t('manageStore', store.lang)}</p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setActiveTab('addPack')} className="btn-gold px-4 py-2 rounded-full text-xs tracking-widest uppercase flex items-center gap-2"><Plus className="w-4 h-4" /> {t('addNewPack', store.lang)}</motion.button>
          <button onClick={() => store.adminLogout()} className="p-2 text-[#8A8A8A] hover:text-red-400 transition-colors border border-[#2A2A2A] rounded-full" title={t('login', store.lang)}><LogOut className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="flex gap-1 mb-8 bg-[#1A1A1A] rounded-xl p-1 border border-[#2A2A2A] overflow-x-auto">
        {[
          { id: 'dashboard' as const, label: t('dashboard', store.lang), icon: <BarChart3 className="w-4 h-4" /> },
          { id: 'products' as const, label: t('products', store.lang), icon: <Package className="w-4 h-4" /> },
          { id: 'packs' as const, label: t('specialPacks', store.lang), icon: <Gift className="w-4 h-4" /> },
          { id: 'orders' as const, label: t('orders', store.lang), icon: <ShoppingBag className="w-4 h-4" /> },
          { id: 'add' as const, label: t('addNew', store.lang), icon: <Plus className="w-4 h-4" /> },
          { id: 'addPack' as const, label: t('addNewPack', store.lang), icon: <Plus className="w-4 h-4" /> },
        ].map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs tracking-wider transition-all duration-300 whitespace-nowrap ${activeTab === tab.id ? 'bg-[#C9A96E] text-[#0A0A0A] font-semibold' : 'text-[#8A8A8A] hover:text-[#F5F0E8]'}`}>{tab.icon} {tab.label}</button>
        ))}
      </div>

      {activeTab === 'dashboard' && dashboardData && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: t('totalProducts', store.lang), value: dashboardData.totalProducts, icon: <Package className="w-5 h-5" />, color: 'text-[#C9A96E]' },
              { label: t('totalPacks', store.lang), value: dashboardData.totalPacks, icon: <Gift className="w-5 h-5" />, color: 'text-purple-400' },
              { label: t('totalOrders', store.lang), value: dashboardData.totalOrders, icon: <ShoppingBag className="w-5 h-5" />, color: 'text-emerald-400' },
              { label: t('inStock', store.lang), value: dashboardData.inStock, icon: <Shield className="w-5 h-5" />, color: 'text-blue-400' },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3"><span className={stat.color}>{stat.icon}</span><span className="text-[10px] text-[#555] tracking-wider uppercase">{stat.label}</span></div>
                <span className="text-2xl sm:text-3xl font-light text-[#F5F0E8]">{stat.value}</span>
              </div>
            ))}
          </div>
          {orders.length > 0 && (
            <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl overflow-hidden">
              <div className="p-4 border-b border-[#2A2A2A]"><h3 className="text-sm tracking-wider font-medium">{t('recentOrders', store.lang)}</h3></div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="border-b border-[#2A2A2A]"><th className="text-start p-3 text-[#555] font-medium">{t('customer', store.lang)}</th><th className="text-start p-3 text-[#555] font-medium">{t('productCol', store.lang)}</th><th className="text-start p-3 text-[#555] font-medium">{t('phone', store.lang)}</th><th className="text-start p-3 text-[#555] font-medium">{t('status', store.lang)}</th><th className="text-start p-3 text-[#555] font-medium">{t('date', store.lang)}</th></tr></thead>
                  <tbody>{orders.slice(0, 10).map((order) => (
                    <tr key={order.id} className="border-b border-[#2A2A2A]/50 hover:bg-[#141414] transition-colors">
                      <td className="p-3 text-[#F5F0E8]">{order.fullName}</td>
                      <td className="p-3 text-[#8A8A8A]">{order.product?.name || 'N/A'}</td>
                      <td className="p-3 text-[#8A8A8A]">{order.phone}</td>
                      <td className="p-3">
                        <select value={order.status} onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)} className={`text-[10px] px-2 py-1 rounded-full border outline-none cursor-pointer ${order.status === 'Pending' ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' : order.status === 'Shipped' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : order.status === 'Delivered' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
                          {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </td>
                      <td className="p-3 text-[#555]">{new Date(order.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {activeTab === 'products' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead><tr className="border-b border-[#2A2A2A]"><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('productCol', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium hidden sm:table-cell">{t('type', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('price', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium hidden md:table-cell">{t('status', store.lang)}</th><th className="text-end p-3 sm:p-4 text-[#555] font-medium">{t('actions', store.lang)}</th></tr></thead>
                <tbody>{products.map((product) => (
                  <tr key={product.id} className="border-b border-[#2A2A2A]/50 hover:bg-[#141414] transition-colors">
                    <td className="p-3 sm:p-4"><div className="flex items-center gap-3"><img src={product.image} alt="" className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg object-cover" /><span className="text-[#F5F0E8] font-light">{product.name}</span></div></td>
                    <td className="p-3 sm:p-4 text-[#8A8A8A] hidden sm:table-cell">{product.type}</td>
                    <td className="p-3 sm:p-4 text-[#C9A96E]">{product.price} DH</td>
                    <td className="p-3 sm:p-4 hidden md:table-cell"><span className={`text-[10px] px-2.5 py-1 rounded-full ${product.inStock ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{product.inStock ? t('inStock', store.lang) : t('outOfStock', store.lang)}</span></td>
                    <td className="p-3 sm:p-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEditModal(product)} className="p-2 text-[#8A8A8A] hover:text-[#C9A96E] transition-colors rounded-lg hover:bg-[#2A2A2A]" title={t('edit', store.lang)}><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleToggleStock(product)} className={`p-2 rounded-lg transition-colors ${product.inStock ? 'text-[#8A8A8A] hover:text-red-400 hover:bg-red-500/10' : 'text-[#8A8A8A] hover:text-emerald-400 hover:bg-emerald-500/10'}`} title={product.inStock ? t('markOutOfStock', store.lang) : t('markInStock', store.lang)}>{product.inStock ? <X className="w-4 h-4" /> : <Shield className="w-4 h-4" />}</button>
                        <button onClick={() => handleDeleteProduct(product.id)} className="p-2 text-[#8A8A8A] hover:text-red-400 hover:bg-red-500/10 transition-colors rounded-lg" title={t('delete', store.lang)}><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'orders' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead><tr className="border-b border-[#2A2A2A]"><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('customer', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium hidden sm:table-cell">{t('productCol', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('cityCol', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium hidden md:table-cell">{t('payment', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('status', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium hidden lg:table-cell">{t('date', store.lang)}</th></tr></thead>
                <tbody>{orders.map((order) => (
                  <tr key={order.id} className="border-b border-[#2A2A2A]/50 hover:bg-[#141414] transition-colors">
                    <td className="p-3 sm:p-4"><div><p className="text-[#F5F0E8]">{order.fullName}</p><p className="text-[#555] text-[10px]">{order.phone}</p></div></td>
                    <td className="p-3 sm:p-4 text-[#8A8A8A] hidden sm:table-cell">{order.product?.name}</td>
                    <td className="p-3 sm:p-4 text-[#8A8A8A]">{order.city}</td>
                    <td className="p-3 sm:p-4 text-[#555] text-[10px] hidden md:table-cell">{order.paymentMethod}</td>
                    <td className="p-3 sm:p-4">
                      <select value={order.status} onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)} className={`text-[10px] px-2 py-1 rounded-full border outline-none cursor-pointer ${order.status === 'Pending' ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' : order.status === 'Shipped' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : order.status === 'Delivered' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : order.status === 'Cancelled' ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-purple-500/10 border-purple-500/30 text-purple-400'}`}>
                        {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                    <td className="p-3 sm:p-4 text-[#555] hidden lg:table-cell">{new Date(order.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}</tbody>
              </table>
              {orders.length === 0 && <div className="text-center py-12 text-[#555] text-sm">{t('noOrdersYet', store.lang)}</div>}
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'add' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="max-w-2xl mx-auto bg-[#141414] border border-[#2A2A2A] rounded-2xl p-4 sm:p-6">
            <h3 className="text-lg font-light tracking-wider mb-6"><span className="text-gradient-gold">{t('addNew', store.lang)}</span> {t('addProduct', store.lang)}</h3>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('productName', store.lang)} *</label><input required value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" /></div>
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('price', store.lang)} (DH) *</label><input required type="number" value={addForm.price} onChange={(e) => setAddForm({ ...addForm, price: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder="299" /></div>
              </div>
              <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('descriptionField', store.lang)} *</label><textarea required rows={4} value={addForm.description} onChange={(e) => setAddForm({ ...addForm, description: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555] resize-none" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('type', store.lang)}</label><select value={addForm.type} onChange={(e) => setAddForm({ ...addForm, type: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8]"><option value="Men">Men</option><option value="Women">Women</option><option value="Unisex">Unisex</option></select></div>
              </div>
              <div>
                <label className="text-xs text-[#555] tracking-wider uppercase mb-2 block">{store.lang === 'ar' ? 'صورة المنتج' : 'Product Image'}</label>
                {addForm.image && addForm.image !== '/products/perfume-1.png' && (
                  <div className="mb-3 flex items-center gap-3 bg-[#0A0A0A] rounded-xl p-3 border border-[#2A2A2A]">
                    <img src={addForm.image} alt="Preview" className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-[#2A2A2A]" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#C9A96E] mb-1">{store.lang === 'ar' ? 'تم رفع الصورة' : 'Image uploaded'}</p>
                      <button type="button" onClick={() => setAddForm({ ...addForm, image: '/products/perfume-1.png', images: '/products/perfume-1.png' })} className="text-[10px] text-red-400 hover:text-red-300 underline">{store.lang === 'ar' ? 'حذف الصورة' : 'Remove'}</button>
                    </div>
                  </div>
                )}
                <label className="flex flex-col items-center justify-center w-full py-8 bg-[#0A0A0A]/50 border-2 border-dashed border-[#C9A96E]/30 rounded-xl cursor-pointer hover:border-[#C9A96E]/60 hover:bg-[#C9A96E]/5 transition-all duration-300 group active:scale-[0.98]">
                  <div className="w-14 h-14 rounded-full bg-[#C9A96E]/10 flex items-center justify-center mb-3 group-hover:bg-[#C9A96E]/20 transition-colors">
                    <ImagePlus className="w-7 h-7 text-[#C9A96E]" />
                  </div>
                  <span className="text-sm text-[#C9A96E] font-medium mb-1">{store.lang === 'ar' ? 'اضغط هنا لاختيار صورة' : 'Tap to choose image'}</span>
                  <span className="text-[11px] text-[#555]">JPG, PNG, WebP</span>
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleImageUpload(e.target.files[0]) }} />
                </label>
              </div>
              <div className="flex items-center gap-6">
                {[
                  { label: t('bestSeller', store.lang), key: 'isBestSeller' as const },
                  { label: t('new', store.lang), key: 'isNewArrival' as const },
                  { label: t('inStock', store.lang), key: 'inStock' as const },
                ].map((toggle) => (
                  <label key={toggle.key} className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={addForm[toggle.key] as boolean} onChange={(e) => setAddForm({ ...addForm, [toggle.key]: e.target.checked })} className="accent-[#C9A96E] w-4 h-4" /><span className="text-xs text-[#8A8A8A]">{toggle.label}</span></label>
                ))}
              </div>
              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} type="submit" disabled={adding} className="btn-gold w-full py-3 rounded-full text-sm tracking-widest uppercase flex items-center justify-center gap-2 disabled:opacity-50">
                {adding ? t('processing', store.lang) : <><Plus className="w-4 h-4" /> {t('addProduct', store.lang)}</>}
              </motion.button>
            </form>
          </div>
        </motion.div>
      )}

      {/* Packs Tab */}
      {activeTab === 'packs' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead><tr className="border-b border-[#2A2A2A]"><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('packName', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('packContains', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('packPrice', store.lang)}</th><th className="text-start p-3 sm:p-4 text-[#555] font-medium">{t('status', store.lang)}</th><th className="text-end p-3 sm:p-4 text-[#555] font-medium">{t('actions', store.lang)}</th></tr></thead>
                <tbody>{allPacks.map((pack) => (
                  <tr key={pack.id} className="border-b border-[#2A2A2A]/50 hover:bg-[#141414] transition-colors">
                    <td className="p-3 sm:p-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-[#C9A96E]/10 border border-[#C9A96E]/20 flex items-center justify-center"><Gift className="w-5 h-5 text-[#C9A96E]" /></div><span className="text-[#F5F0E8] font-light">{pack.name}</span></div></td>
                    <td className="p-3 sm:p-4 text-[#8A8A8A]">{pack.products?.length || 0} {store.lang === 'ar' ? 'عطور' : 'items'}</td>
                    <td className="p-3 sm:p-4 text-[#C9A96E]">{pack.price} DH</td>
                    <td className="p-3 sm:p-4"><span className={`text-[10px] px-2.5 py-1 rounded-full ${pack.inStock ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{pack.inStock ? t('inStock', store.lang) : t('outOfStock', store.lang)}</span></td>
                    <td className="p-3 sm:p-4 text-end">
                      <button onClick={() => handleDeletePack(pack.id)} className="p-2 text-[#8A8A8A] hover:text-red-400 hover:bg-red-500/10 transition-colors rounded-lg" title={t('delete', store.lang)}><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
              {allPacks.length === 0 && <div className="text-center py-12 text-[#555] text-sm">{store.lang === 'ar' ? 'لا توجد باقات بعد.' : 'No packs yet.'}</div>}
            </div>
          </div>
        </motion.div>
      )}

      {/* Add Pack Tab */}
      {activeTab === 'addPack' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="max-w-2xl mx-auto bg-[#141414] border border-[#2A2A2A] rounded-2xl p-4 sm:p-6">
            <h3 className="text-lg font-light tracking-wider mb-6"><span className="text-gradient-gold">{t('addNew', store.lang)}</span> {t('specialPacks', store.lang)}</h3>
            <form onSubmit={handleAddPack} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('packName', store.lang)} *</label><input required value={packFormData.name} onChange={(e) => setPackFormData({ ...packFormData, name: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder={store.lang === 'ar' ? 'مثلاً: باقة 3 عطور' : 'e.g. Pack of 3 Perfumes'} /></div>
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('packPrice', store.lang)} *</label><input required type="number" value={packFormData.price} onChange={(e) => setPackFormData({ ...packFormData, price: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder="150" /></div>
              </div>
              <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('descriptionField', store.lang)}</label><textarea rows={2} value={packFormData.description} onChange={(e) => setPackFormData({ ...packFormData, description: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555] resize-none" placeholder={store.lang === 'ar' ? 'وصف الباقة...' : 'Pack description...'} /></div>
              <div>
                <label className="text-xs text-[#555] tracking-wider uppercase mb-2 block">{store.lang === 'ar' ? 'صورة الباقة' : 'Pack Image'}</label>
                {packFormData.image && packFormData.image !== '/products/perfume-1.png' && (
                  <div className="mb-3 flex items-center gap-3 bg-[#0A0A0A] rounded-xl p-3 border border-[#2A2A2A]">
                    <img src={packFormData.image} alt="Pack preview" className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-[#2A2A2A]" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#C9A96E] mb-1">{store.lang === 'ar' ? 'تم رفع الصورة' : 'Image uploaded'}</p>
                      <button type="button" onClick={() => setPackFormData({ ...packFormData, image: '/products/perfume-1.png' })} className="text-[10px] text-red-400 hover:text-red-300 underline">{store.lang === 'ar' ? 'حذف الصورة' : 'Remove'}</button>
                    </div>
                  </div>
                )}
                <label className="flex flex-col items-center justify-center w-full py-8 bg-[#0A0A0A]/50 border-2 border-dashed border-[#C9A96E]/30 rounded-xl cursor-pointer hover:border-[#C9A96E]/60 hover:bg-[#C9A96E]/5 transition-all duration-300 group active:scale-[0.98]">
                  <div className="w-14 h-14 rounded-full bg-[#C9A96E]/10 flex items-center justify-center mb-3 group-hover:bg-[#C9A96E]/20 transition-colors">
                    <ImagePlus className="w-7 h-7 text-[#C9A96E]" />
                  </div>
                  <span className="text-sm text-[#C9A96E] font-medium mb-1">{store.lang === 'ar' ? 'اضغط هنا لاختيار صورة الباقة' : 'Tap to choose pack image'}</span>
                  <span className="text-[11px] text-[#555]">JPG, PNG, WebP</span>
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleImageUpload(e.target.files[0]) }} />
                </label>
              </div>
              <div>
                <label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('selectProducts', store.lang)}</label>
                <input value={packFormData.selectedProductIds} onChange={(e) => setPackFormData({ ...packFormData, selectedProductIds: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 transition-colors text-[#F5F0E8] placeholder:text-[#555]" placeholder={store.lang === 'ar' ? 'ادخل Product IDs مفصولين بفاصلة (،)' : 'Enter Product IDs separated by commas'} />
                <p className="text-[10px] text-[#555] mt-1">{store.lang === 'ar' ? 'يمكنك تجيب Product IDs من تبويحة المنتجات' : 'You can find Product IDs from the Products tab'}</p>
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={packFormData.inStock} onChange={(e) => setPackFormData({ ...packFormData, inStock: e.target.checked })} className="accent-[#C9A96E] w-4 h-4" /><span className="text-xs text-[#8A8A8A]">{t('inStock', store.lang)}</span></label>
              </div>
              <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} type="submit" disabled={packAdding} className="btn-gold w-full py-3 rounded-full text-sm tracking-widest uppercase flex items-center justify-center gap-2 disabled:opacity-50">
                {packAdding ? t('processing', store.lang) : <><Gift className="w-4 h-4" /> {t('addNewPack', store.lang)}</>}
              </motion.button>
            </form>
          </div>
        </motion.div>
      )}

      <AnimatePresence>
        {editingProduct && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setEditingProduct(null)} />
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="relative bg-[#141414] border border-[#2A2A2A] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
              <div className="flex items-center justify-between mb-6"><h3 className="text-lg font-light tracking-wider"><span className="text-gradient-gold">{t('edit', store.lang)}</span> {t('productCol', store.lang)}</h3><button onClick={() => setEditingProduct(null)} className="text-[#8A8A8A] hover:text-[#C9A96E]"><X className="w-5 h-5" /></button></div>
              <div className="space-y-4">
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('productName', store.lang)}</label><input value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 text-[#F5F0E8]" /></div>
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('price', store.lang)} (DH)</label><input type="number" value={editForm.price || ''} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 text-[#F5F0E8]" /></div>
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('descriptionField', store.lang)}</label><textarea rows={3} value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 text-[#F5F0E8] resize-none" /></div>
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('type', store.lang)}</label><select value={editForm.type || ''} onChange={(e) => setEditForm({ ...editForm, type: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 text-[#F5F0E8]"><option value="Men">Men</option><option value="Women">Women</option><option value="Unisex">Unisex</option></select></div>
                <div><label className="text-xs text-[#555] tracking-wider uppercase mb-1.5 block">{t('imageURL', store.lang)}</label><input value={editForm.image || ''} onChange={(e) => setEditForm({ ...editForm, image: e.target.value, images: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#C9A96E]/50 text-[#F5F0E8]" /></div>
                <div className="flex items-center gap-6">
                  {[
                    { label: t('bestSeller', store.lang), key: 'isBestSeller' as const },
                    { label: t('new', store.lang), key: 'isNewArrival' as const },
                    { label: t('inStock', store.lang), key: 'inStock' as const },
                  ].map((toggle) => (
                    <label key={toggle.key} className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={editForm[toggle.key] as boolean} onChange={(e) => setEditForm({ ...editForm, [toggle.key]: e.target.checked })} className="accent-[#C9A96E] w-4 h-4" /><span className="text-xs text-[#8A8A8A]">{toggle.label}</span></label>
                  ))}
                </div>
                <div className="flex gap-3">
                  <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} onClick={handleSaveEdit} className="btn-gold flex-1 py-3 rounded-full text-sm tracking-widest uppercase">{t('saveChanges', store.lang)}</motion.button>
                  <button onClick={() => setEditingProduct(null)} className="px-6 py-3 rounded-full text-sm tracking-widest uppercase border border-[#2A2A2A] text-[#8A8A8A] hover:text-[#F5F0E8] transition-colors">{t('cancel', store.lang)}</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   FEATURES
   ═══════════════════════════════════════════════════════════════ */
function Features() {
  const store = useStore()
  const features = [
    { icon: <Truck className="w-6 h-6" />, title: t('freeDelivery', store.lang), desc: t('freeDeliveryDesc', store.lang) },
    { icon: <Shield className="w-6 h-6" />, title: t('authentic', store.lang), desc: t('authenticDesc', store.lang) },
    { icon: <Package className="w-6 h-6" />, title: t('giftPackaging', store.lang), desc: t('giftPackagingDesc', store.lang) },
    { icon: <Clock className="w-6 h-6" />, title: t('support247', store.lang), desc: t('supportDesc', store.lang) },
  ]
  return (
    <section className="py-16 sm:py-24 bg-gradient-to-b from-[#0A0A0A] via-[#0D0D0D] to-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {features.map((feature, i) => (
            <motion.div key={feature.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }} className="text-center group">
              <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full border border-[#2A2A2A] flex items-center justify-center text-[#C9A96E] group-hover:border-[#C9A96E]/50 group-hover:bg-[#C9A96E]/5 transition-all duration-500">{feature.icon}</div>
              <h3 className="text-sm tracking-wider font-medium mb-2">{feature.title}</h3>
              <p className="text-[#555] text-xs leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════
   FOOTER
   ═══════════════════════════════════════════════════════════════ */
function Footer() {
  const store = useStore()
  const footerLinks = {
    collection: [t('type', store.lang) === 'النوع' ? 'رجالي' : 'Men', t('type', store.lang) === 'النوع' ? 'نسائي' : 'Women', t('type', store.lang) === 'النوع' ? 'مشترك' : 'Unisex', t('bestSeller', store.lang), t('new', store.lang)].map((l, i) => ({ label: [store.lang === 'ar' ? 'رجالي' : 'Men', store.lang === 'ar' ? 'نسائي' : 'Women', store.lang === 'ar' ? 'مشترك' : 'Unisex', store.lang === 'ar' ? 'الأكثر مبيعاً' : 'Best Sellers', store.lang === 'ar' ? 'وصل حديثاً' : 'New Arrivals'][i], key: i })),
    info: [
      { label: t('aboutUs', store.lang), key: 'about' },
      { label: t('shipping', store.lang), key: 'ship' },
      { label: t('returns', store.lang), key: 'returns' },
      { label: t('privacyPolicy', store.lang), key: 'privacy' },
      { label: t('termsOfService', store.lang), key: 'terms' },
    ],
  }

  return (
    <footer className="bg-[#070707] border-t border-[#1A1A1A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12">
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2 mb-4"><Gem className="w-6 h-6 text-[#C9A96E]" /><span className="text-xl tracking-[0.3em] text-gradient-gold">ÉLIXIR</span></div>
            <p className="text-[#555] text-xs leading-relaxed max-w-xs">{t('brandDesc', store.lang)}</p>
            <div className="flex items-center gap-3 mt-6">
              <a href="https://www.instagram.com/aw_parfume_officiel?igsh=MWt4ZGQwOWY3MGptZQ%3D%3D&utm_source=qr" target="_blank" rel="noopener noreferrer" className="p-2 border border-[#2A2A2A] rounded-full text-[#8A8A8A] hover:text-[#C9A96E] hover:border-[#C9A96E]/30 transition-all duration-300"><Instagram className="w-4 h-4" /></a>
              <a href="https://www.tiktok.com/@aw_parfume.offici" target="_blank" rel="noopener noreferrer" className="p-2 border border-[#2A2A2A] rounded-full text-[#8A8A8A] hover:text-[#C9A96E] hover:border-[#C9A96E]/30 transition-all duration-300"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78 2.92 2.92 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg></a>
              <a href="mailto:moroccomorocco489@gmail.com" className="p-2 border border-[#2A2A2A] rounded-full text-[#8A8A8A] hover:text-[#C9A96E] hover:border-[#C9A96E]/30 transition-all duration-300"><Mail className="w-4 h-4" /></a>
              <a href="tel:0718225149" className="p-2 border border-[#2A2A2A] rounded-full text-[#8A8A8A] hover:text-[#C9A96E] hover:border-[#C9A96E]/30 transition-all duration-300"><Phone className="w-4 h-4" /></a>
            </div>
          </div>
          <div>
            <h4 className="text-xs tracking-[0.3em] uppercase text-[#C9A96E] mb-4">{t('collection', store.lang)}</h4>
            <ul className="space-y-2">{[
              { label: store.lang === 'ar' ? 'رجالي' : 'Men', key: 'm' },
              { label: store.lang === 'ar' ? 'نسائي' : 'Women', key: 'w' },
              { label: store.lang === 'ar' ? 'مشترك' : 'Unisex', key: 'u' },
              { label: t('bestSeller', store.lang), key: 'bs' },
              { label: t('new', store.lang), key: 'na' },
            ].map((link) => <li key={link.key}><span className="text-[#555] text-xs hover:text-[#F5F0E8] transition-colors cursor-pointer">{link.label}</span></li>)}</ul>
          </div>
          <div>
            <h4 className="text-xs tracking-[0.3em] uppercase text-[#C9A96E] mb-4">{t('contact', store.lang)}</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-[#555] text-xs"><Phone className="w-3 h-3" /><a href="tel:0718225149" className="hover:text-[#F5F0E8] transition-colors">+212 718 225 149</a></li>
              <li className="flex items-center gap-2 text-[#555] text-xs"><Mail className="w-3 h-3" /><a href="mailto:moroccomorocco489@gmail.com" className="hover:text-[#F5F0E8] transition-colors">moroccomorocco489@gmail.com</a></li>
              <li className="flex items-start gap-2 text-[#555] text-xs"><MapPin className="w-3 h-3 mt-0.5" /><span>{t('morocco', store.lang)}</span></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs tracking-[0.3em] uppercase text-[#C9A96E] mb-4">{t('info', store.lang)}</h4>
            <ul className="space-y-2">{footerLinks.info.map((link) => <li key={link.key}><span className="text-[#555] text-xs hover:text-[#F5F0E8] transition-colors cursor-pointer">{link.label}</span></li>)}</ul>
          </div>
        </div>
        <div className="gold-divider mt-10 sm:mt-14 mb-6" />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-[#555]">
          <span>&copy; {new Date().getFullYear()} ÉLIXIR. {t('allRightsReserved', store.lang)}</span>
          <span>{t('craftedWith', store.lang)}</span>
        </div>
      </div>
    </footer>
  )
}

/* ═══════════════════════════════════════════════════════════════
   WHATSAPP BUTTON
   ═══════════════════════════════════════════════════════════════ */
function WhatsAppButton() {
  return (
    <motion.a href="https://wa.me/212718225149" target="_blank" rel="noopener noreferrer" className="fixed bottom-6 left-6 z-50 w-14 h-14 bg-[#25D366] rounded-full flex items-center justify-center shadow-lg shadow-[#25D366]/20 hover:shadow-[#25D366]/40 transition-all duration-300 group" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} animate={{ y: [0, -5, 0] }} transition={{ y: { duration: 3, repeat: Infinity, ease: 'easeInOut' } }}>
      <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
      <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-ping" />
      <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full" />
    </motion.a>
  )
}

/* ═══════════════════════════════════════════════════════════════
   LOADING GRID
   ═══════════════════════════════════════════════════════════════ */
function LoadingGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="border border-[#2A2A2A] rounded-xl overflow-hidden bg-[#1A1A1A] animate-pulse">
          <div className="aspect-square bg-[#222]" />
          <div className="p-5 space-y-3"><div className="h-3 bg-[#222] rounded w-16" /><div className="h-4 bg-[#222] rounded w-3/4" /><div className="h-3 bg-[#222] rounded w-full" /><div className="h-4 bg-[#222] rounded w-1/3 mt-4" /></div>
        </div>
      ))}
    </div>
  )
}
