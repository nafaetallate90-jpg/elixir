import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const pack = await db.pack.findUnique({
      where: { id },
      include: { items: { include: { product: true } } }
    })
    if (!pack) return NextResponse.json({ error: 'Pack not found' }, { status: 404 })
    return NextResponse.json(pack)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch pack' }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { productIds, ...packData } = body

    const pack = await db.pack.update({
      where: { id },
      data: {
        name: packData.name,
        price: parseFloat(packData.price),
        description: packData.description,
        image: packData.image,
        inStock: packData.inStock,
      },
    })

    if (productIds && Array.isArray(productIds)) {
      await db.packItem.deleteMany({ where: { packId: id } })
      if (productIds.length > 0) {
        await db.packItem.createMany({
          data: productIds.map((productId: string) => ({ packId: id, productId }))
        })
      }
    }

    return NextResponse.json(pack)
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to update pack' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.pack.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete pack' }, { status: 500 })
  }
}
