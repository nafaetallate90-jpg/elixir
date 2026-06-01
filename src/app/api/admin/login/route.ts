import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json({ error: 'Credentials required' }, { status: 400 })
    }

    const admin = await db.admin.findUnique({
      where: { username },
    })

    if (!admin || admin.password !== password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // Simple session token (in production, use proper JWT)
    const token = Buffer.from(`${admin.id}:${admin.username}:${Date.now()}`).toString('base64')

    return NextResponse.json({
      success: true,
      admin: { id: admin.id, username: admin.username, name: admin.name },
      token,
    })
  } catch {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}
