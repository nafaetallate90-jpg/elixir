import { create } from 'zustand'

export type View = 'home' | 'product' | 'admin' | 'wishlist'
export type Lang = 'en' | 'ar'

interface StoreState {
  // Navigation
  currentView: View
  setView: (view: View) => void
  selectedProductId: string | null
  selectProduct: (id: string) => void
  
  // Language
  lang: Lang
  setLang: (l: Lang) => void
  dir: 'ltr' | 'rtl'
  
  // Filters
  searchQuery: string
  setSearchQuery: (q: string) => void
  filterType: string
  setFilterType: (t: string) => void
  filterSort: string
  setFilterSort: (s: string) => void
  filterPriceRange: [number, number]
  setFilterPriceRange: (r: [number, number]) => void
  
  // Wishlist
  wishlist: string[]
  toggleWishlist: (id: string) => void
  isInWishlist: (id: string) => boolean
  
  // Cart
  cart: { productId: string; quantity: number; size: string }[]
  addToCart: (productId: string, quantity: number, size: string) => void
  removeFromCart: (productId: string) => void
  clearCart: () => void
  
  // Admin
  isAdminLoggedIn: boolean
  adminToken: string | null
  adminLogin: (token: string) => void
  adminLogout: () => void
  
  // Buy modal
  showBuyModal: boolean
  buyModalProductId: string | null
  buyModalPackId: string | null
  openBuyModal: (productId: string, packId?: string) => void
  closeBuyModal: () => void
  
  // Mobile menu
  showMobileMenu: boolean
  setShowMobileMenu: (v: boolean) => void
  
  // Active section on homepage
  activeSection: string
  setActiveSection: (s: string) => void
}

export const useStore = create<StoreState>((set, get) => ({
  // Navigation
  currentView: 'home',
  setView: (view) => set({ currentView: view }),
  selectedProductId: null,
  selectProduct: (id) => set({ selectedProductId: id, currentView: 'product' }),
  
  // Language
  lang: 'ar',
  dir: 'rtl',
  setLang: (l) => set({ lang: l, dir: l === 'ar' ? 'rtl' : 'ltr' }),
  
  // Filters
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
  filterType: 'All',
  setFilterType: (t) => set({ filterType: t }),
  filterSort: 'createdAt',
  setFilterSort: (s) => set({ filterSort: s }),
  filterPriceRange: [0, 1000],
  setFilterPriceRange: (r) => set({ filterPriceRange: r }),
  
  // Wishlist
  wishlist: [],
  toggleWishlist: (id) => {
    const current = get().wishlist
    if (current.includes(id)) {
      set({ wishlist: current.filter(w => w !== id) })
    } else {
      set({ wishlist: [...current, id] })
    }
  },
  isInWishlist: (id) => get().wishlist.includes(id),
  
  // Cart
  cart: [],
  addToCart: (productId, quantity, size) => {
    const current = get().cart
    const existing = current.find(c => c.productId === productId && c.size === size)
    if (existing) {
      set({ cart: current.map(c => c.productId === productId && c.size === size ? { ...c, quantity: c.quantity + quantity } : c) })
    } else {
      set({ cart: [...current, { productId, quantity, size }] })
    }
  },
  removeFromCart: (productId) => set({ cart: get().cart.filter(c => c.productId !== productId) }),
  clearCart: () => set({ cart: [] }),
  
  // Admin
  isAdminLoggedIn: false,
  adminToken: null,
  adminLogin: (token) => set({ isAdminLoggedIn: true, adminToken: token }),
  adminLogout: () => set({ isAdminLoggedIn: false, adminToken: null, currentView: 'home' }),
  
  // Buy modal
  showBuyModal: false,
  buyModalProductId: null,
  buyModalPackId: null,
  openBuyModal: (productId, packId) => set({ 
    showBuyModal: true, 
    buyModalProductId: productId || null, 
    buyModalPackId: packId || null 
  }),
  closeBuyModal: () => set({ showBuyModal: false, buyModalProductId: null, buyModalPackId: null }),
  
  // Mobile menu
  showMobileMenu: false,
  setShowMobileMenu: (v) => set({ showMobileMenu: v }),
  
  // Active section
  activeSection: 'all',
  setActiveSection: (s) => set({ activeSection: s }),
}))
