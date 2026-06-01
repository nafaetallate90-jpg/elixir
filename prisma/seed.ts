import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  // Create admin user (plain text for simplicity, will use bcrypt in app)
  await db.admin.upsert({
    where: { username: 'Bilalbardal07@gmail.com' },
    update: {},
    create: {
      username: 'Bilalbardal07@gmail.com',
      password: 'admin1234',
      name: 'Bilal',
    },
  })

  const products = [
    {
      name: 'Noir Éternel',
      price: 285,
      description: 'A captivating symphony of dark oud, smoky amber, and velvety musk that lingers like a midnight memory. Noir Éternel is crafted for those who command attention without uttering a word — an invisible crown of sophistication that transforms every entrance into an unforgettable moment. The deep, resinous heart notes unfold gradually, revealing layers of rare Laotian oud intertwined with Madagascan vanilla, creating a trail that is both mysterious and magnetic.',
      type: 'Men',
      sizes: '50ml,100ml',
      image: '/products/perfume-1.png',
      images: '/products/perfume-1.png',
      isBestSeller: true,
      isNewArrival: false,
      inStock: true,
    },
    {
      name: "Rose d'Or",
      price: 320,
      description: 'Where Bulgarian roses meet 24-karat gold dust in a bottle that redefines femininity. Rose d\'Or opens with a sparkling burst of pink pepper and fresh bergamot, blossoming into a heart of Grasse rose and precious saffron. The base reveals a warm fusion of sandalwood and creamy musk, leaving a luminous trail that whispers of garden parties at dawn and candlelit soirées. Each spray is a declaration of refined grace.',
      type: 'Women',
      sizes: '30ml,50ml,100ml',
      image: '/products/perfume-2.png',
      images: '/products/perfume-2.png',
      isBestSeller: true,
      isNewArrival: false,
      inStock: true,
    },
    {
      name: 'Obsidian Knight',
      price: 265,
      description: 'Bold, uncompromising, and effortlessly powerful — Obsidian Knight embodies the essence of modern masculinity. Opening with electrifying black pepper and crisp grapefruit, it evolves into a sophisticated blend of leather, vetiver, and cedarwood. The deep base of ambergris and tonka bean provides an addictive dry-down that commands respect in every boardroom and every midnight rendezvous.',
      type: 'Men',
      sizes: '50ml,100ml',
      image: '/products/perfume-3.png',
      images: '/products/perfume-3.png',
      isBestSeller: false,
      isNewArrival: true,
      inStock: true,
    },
    {
      name: 'Ambre Sacré',
      price: 350,
      description: 'A sacred journey through the ancient spice routes, captured in liquid gold. Ambre Sacré opens with the warmth of cinnamon and cardamom, weaving through a heart of amber absolute and rare myrrh. The intoxicating base of benzoin and patchouli creates an aura of timeless opulence, reminiscent of palaces bathed in lantern light. This is not merely a fragrance — it is a pilgrimage to the heart of luxury.',
      type: 'Unisex',
      sizes: '50ml,100ml',
      image: '/products/perfume-4.png',
      images: '/products/perfume-4.png',
      isBestSeller: true,
      isNewArrival: false,
      inStock: true,
    },
    {
      name: 'Lune Argentée',
      price: 295,
      description: 'Silver moonlight distilled into pure elegance. Lune Argentée is a masterful composition of iris pallida, white tea, and powdery musk that floats like moonbeams on bare skin. The ethereal opening of aldehydes and neroli gives way to a dreamy heart of orris butter and jasmine sambac, while the base of white cedar and cashmere musk wraps you in a gossamer veil of sophistication.',
      type: 'Women',
      sizes: '30ml,50ml,100ml',
      image: '/products/perfume-5.png',
      images: '/products/perfume-5.png',
      isBestSeller: false,
      isNewArrival: true,
      inStock: true,
    },
    {
      name: 'Violet Imperial',
      price: 380,
      description: 'Fit for royalty, Violet Imperial is an opulent fusion of French violet, Turkish rose, and regal oud that evokes the grandeur of forgotten empires. The opening sparkles with mandarin and pink peppercorn, leading to an extravagant heart where violet absolute dances with Damascus rose. A rich base of royal oud, aged sandalwood, and a whisper of leather creates a fragrance that crowns every occasion with majesty.',
      type: 'Unisex',
      sizes: '50ml,100ml',
      image: '/products/perfume-6.png',
      images: '/products/perfume-6.png',
      isBestSeller: false,
      isNewArrival: true,
      inStock: true,
    },
    {
      name: 'Duo Majesté',
      price: 520,
      description: 'The ultimate luxury gift set — two complementary fragrances that tell a complete story of elegance. His: a bold leather and tobacco composition with undertones of black amber. Hers: a radiant bouquet of white florals with a base of golden sandalwood. Together, they create a harmonious duet that celebrates the art of fine perfumery. Housed in a handcrafted velvet box with gold-embossed details.',
      type: 'Unisex',
      sizes: '2x50ml,2x100ml',
      image: '/products/perfume-7.png',
      images: '/products/perfume-7.png',
      isBestSeller: true,
      isNewArrival: false,
      inStock: true,
    },
    {
      name: "Sultan's Reserve",
      price: 450,
      description: 'An oriental masterpiece inspired by the grandeur of Moroccan palaces. Sultan\'s Reserve opens with an exotic blend of saffron, bergamot, and blackcurrant, unfolding into a rich heart of Taif rose, oud, and jasmine. The base is a lavish tapestry of amber, musk, and sandalwood that lingers for hours like the echo of distant desert winds. Each application is an invitation to a world of infinite luxury.',
      type: 'Men',
      sizes: '50ml,100ml',
      image: '/products/perfume-8.png',
      images: '/products/perfume-8.png',
      isBestSeller: false,
      isNewArrival: true,
      inStock: true,
    },
  ]

  for (let i = 0; i < products.length; i++) {
    const p = products[i]
    await db.product.upsert({
      where: { id: `prod-${i + 1}` },
      update: {},
      create: { id: `prod-${i + 1}`, ...p },
    })
  }

  console.log('Seed data created successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
