import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const bestSeller = searchParams.get('bestSeller')
    const newArrival = searchParams.get('newArrival')
    const search = searchParams.get('search')
    const minPrice = searchParams.get('minPrice')
    const maxPrice = searchParams.get('maxPrice')
    const sort = searchParams.get('sort') || 'createdAt'

    const where: Record<string, unknown> = {}

    if (type && type !== 'All') where.type = type
    if (bestSeller === 'true') where.isBestSeller = true
    if (newArrival === 'true') where.isNewArrival = true
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ]
    }
    if (minPrice || maxPrice) {
      where.price = {}
      if (minPrice) where.price = { ...where.price, gte: parseFloat(minPrice) }
      if (maxPrice) where.price = { ...where.price, lte: parseFloat(maxPrice) }
    }

    const orderBy: Record<string, string> = {}
    if (sort === 'price-asc') orderBy.price = 'asc'
    else if (sort === 'price-desc') orderBy.price = 'desc'
    else if (sort === 'name') orderBy.name = 'asc'
    else orderBy.createdAt = 'desc'

    const products = await db.product.findMany({
      where,
      orderBy,
    })

    return NextResponse.json(products)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const product = await db.product.create({
      data: {
        name: body.name,
        price: parseFloat(body.price),
        description: body.description,
        type: body.type || 'Unisex',
        sizes: body.sizes || '50ml,100ml',
        image: body.image || '/products/perfume-1.png',
        images: body.images || body.image || '/products/perfume-1.png',
        isBestSeller: body.isBestSeller || false,
        isNewArrival: body.isNewArrival || true,
        inStock: body.inStock !== undefined ? body.inStock : true,
      },
    })
    return NextResponse.json(product, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}
