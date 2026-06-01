import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const totalProducts = await db.product.count()
    const totalPacks = await db.pack.count()
    const totalOrders = await db.order.count()
    const pendingOrders = await db.order.count({ where: { status: 'Pending' } })
    const bestSellers = await db.product.count({ where: { isBestSeller: true } })
    const inStock = await db.product.count({ where: { inStock: true } })
    const outOfStock = await db.product.count({ where: { inStock: false } })
    
    const recentOrders = await db.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { 
        product: { select: { name: true, image: true } },
        pack: { select: { name: true, image: true } }
      },
    })

    return NextResponse.json({
      totalProducts,
      totalPacks,
      totalOrders,
      pendingOrders,
      bestSellers,
      inStock,
      outOfStock,
      recentOrders,
    })
  } catch {
    return NextResponse.json({ error: 'Failed to fetch dashboard' }, { status: 500 })
  }
}
