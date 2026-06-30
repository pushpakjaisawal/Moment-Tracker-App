import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

// CRITICAL: The function MUST be named 'proxy' in Next.js 16
export function proxy(request: NextRequest) {
  // Delegate to our modularized logic
  return updateSession(request)
}

// The matcher configuration remains exactly the same
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}