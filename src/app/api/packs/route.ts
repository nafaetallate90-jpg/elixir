import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    // Use $queryRaw to avoid any Prisma model caching issues
    const packs = await db.$queryRaw`
      SELECT p.*, 
        GROUP_CONCAT(pi.productId) as productIds
      FROM Pack p
      LEFT JOIN PackItem pi ON pi.packId = p.id
      GROUP BY p.id
      ORDER BY p.createdAt DESC
    `

    // Fetch items for each pack
    const packsWithItems = await Promise.all(packs.map(async (pack: any) => {
      if (!pack.productIds) return { ...pack, items: [] }
      const ids = pack.productIds.split(',')
      const items = await db.product.findMany({ where: { id: { in: ids } } })
      return { ...pack, items: items.map(p => ({ product: p })) }
    }))

    return NextResponse.json(packsWithItems)
  } catch (err) {
    console.error('PACKS ERROR:', err)
    return NextResponse.json({ error: 'Failed to fetch packs', details: String(err?.message || err) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { productIds, ...packData } = body

    // Use raw SQL
    const result: any = await db.$executeRaw`
      INSERT INTO Pack (id, name, price, description, image, inStock, createdAt, updatedAt)
      VALUES (lower(hex(randomblob(8))), '${packData.name.replace(/'/g, "''")}', ${parseFloat(packData.price)}, '${(packData.description || '').replace(/'/g, "''")}', '${packData.image || '/products/perfume-1.png'}', ${packData.inStock !== undefined ? 1 : 0}, datetime('now'), datetime('now'))
    `
    const packId = result[0].id

    if (productIds && productIds.length > 0) {
      for (const productId of productIds) {
        await db.$executeRaw`INSERT INTO PackItem (id, packId, productId) VALUES (lower(hex(randomblob(8))), '${packId}', '${productId}')`
      }
    }

    const pack = await db.$queryRaw`SELECT * FROM Pack WHERE id = '${packId}'`
    const items = productIds ? await db.product.findMany({ where: { id: { in: productIds } } }) : []

    return NextResponse.json({ ...pack[0], items: items.map(p => ({ product: p })) }, { status: 201 })
  } catch (err) {
    console.error('PACKS CREATE ERROR:', err)
    return NextResponse.json({ error: 'Failed to create pack', details: String(err?.message || err) }, { status: 500 })
  }
}
