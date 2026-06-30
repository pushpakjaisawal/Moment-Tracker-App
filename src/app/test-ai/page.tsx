import { decomposeGoal } from '@/lib/ai-engine'

export default async function TestAIPage() {
  try {
    const steps = await decomposeGoal('Build a mobile app')
    
    return (
      <main className="p-10 max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-green-600">✅ AI Engine Working!</h1>
        <div className="space-y-4">
          {steps.map((step, i) => (
            <div key={i} className="p-4 bg-white rounded-lg shadow border border-slate-200">
              <div className="flex justify-between items-start">
                <p className="font-semibold text-slate-800">{step.step}</p>
                <span className={`text-xs px-2 py-1 rounded font-bold ${
                  step.priority === 'high' ? 'bg-red-100 text-red-700' :
                  step.priority === 'med' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-green-100 text-green-700'
                }`}>
                  {step.priority} • {step.duration_mins}m
                </span>
              </div>
            </div>
          ))}
        </div>
      </main>
    )
  } catch (error) {
    return (
      <main className="p-10 max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-red-600">❌ AI Engine Failed</h1>
        <pre className="bg-red-50 p-4 rounded-lg text-red-800">
          {JSON.stringify(error, null, 2)}
        </pre>
      </main>
    )
  }
}