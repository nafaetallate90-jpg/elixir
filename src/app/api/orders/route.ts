import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const isPackOrder = !!body.packId

    let itemName = ''
    let itemPrice = 0

    if (isPackOrder) {
      const pack = await db.pack.findUnique({
        where: { id: body.packId },
        include: { items: { include: { product: true } } }
      })
      if (!pack) return NextResponse.json({ error: 'Pack not found' }, { status: 404 })
      itemName = pack.name
      itemPrice = pack.price
    } else {
      const product = await db.product.findUnique({
        where: { id: body.productId },
      })
      if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
      itemName = product.name
      itemPrice = product.price
    }

    const quantity = parseInt(body.quantity) || 1
    const total = itemPrice * quantity
    const now = new Date()
    const dateStr = now.toLocaleDateString('ar-MA', { year: 'numeric', month: 'long', day: 'numeric' })
    const timeStr = now.toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' })

    const order = await db.order.create({
      data: {
        fullName: body.fullName,
        city: body.city,
        phone: body.phone,
        address: body.address,
        quantity,
        size: isPackOrder ? 'Pack' : 'Default',
        paymentMethod: body.paymentMethod || 'Cash on Delivery',
        productId: body.productId || null,
        packId: body.packId || null,
      },
    })

    const message = encodeURIComponent(
      `✨ *ÉLIXIR PARFUME* ✨\n` +
      `━━━━━━━━━━━━━━━━━\n\n` +
      `🛍️ *طلب جديد*\n` +
      `📅 ${dateStr} | ⏰ ${timeStr}\n` +
      `━━━━━━━━━━━━━━━━━\n\n` +
      `👤 *الاسم:* ${body.fullName}\n` +
      `📱 *الهاتف:* ${body.phone}\n` +
      `📍 *المدينة:* ${body.city}\n` +
      `🏠 *العنوان:* ${body.address}\n\n` +
      `🛒 *تفاصيل الطلب:*\n` +
      `🧴 *المنتج:* ${itemName}\n\n` +
      `🔢 *الكمية:* ${quantity}\n` +
      `💰 *المبلغ:* ${total} درهم\n` +
      `💳 *الدفع:* ${body.paymentMethod === 'Bank Transfer' ? 'تحويل بنكي' : 'الدفع عند الاستلام'}\n\n` +
      `━━━━━━━━━━━━━━━━━\n` +
      `🆔 *رقم الطلب:* ${order.id}`
    )

    return NextResponse.json({
      order,
      whatsappUrl: `https://wa.me/212718225149?text=${message}`,
    }, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}
