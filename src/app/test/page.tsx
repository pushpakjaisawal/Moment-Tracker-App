import { createClient } from '@/lib/supabase/server'

export default async function TestPage() {
  // 1. Initialize the client (this pulls the cookies automatically)
  const supabase = await createClient()

  // 2. Ask Supabase for the current user
  const { data, error } = await supabase.auth.getUser()

  return (
    <main className="p-10 max-w-2xl mx-auto font-mono">
      <h1 className="text-3xl font-bold mb-6 text-blue-600">Database Connection Test</h1>
      
      <div className="p-6 bg-slate-900 text-green-400 rounded-lg shadow-xl">
        <h2 className="text-xl font-bold mb-4 text-white">Raw Supabase Response:</h2>
        <pre className="whitespace-pre-wrap break-words text-sm">
          {JSON.stringify({ user: data.user, error: error?.message }, null, 2)}
        </pre>
      </div>

      <div className="mt-8 p-4 border-2 border-dashed border-slate-300 rounded-lg">
        <p className="font-bold text-slate-700">Architectural Status:</p>
        {data.user ? (
          <p className="text-green-600 font-bold mt-2">✅ SUCCESS: Authenticated as {data.user.email}</p>
        ) : (
          <p className="text-yellow-600 font-bold mt-2">⚠️ UNAUTHENTICATED: Connection works, but no user logged in.</p>
        )}
      </div>
    </main>
  )
}