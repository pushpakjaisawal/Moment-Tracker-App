import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { createTaskFromGoal } from '@/app/actions/tasks'
import { auth } from '@/auth'
import { getCalendarEvents, findWhiteSpace } from '@/lib/google-calendar'
import { findOptimalSchedule } from '@/app/actions/schedule'
import ActionableSchedule from '@/components/ActionableSchedule'

export default async function DashboardPage() {
  const supabase = await createClient()
  const session = await auth()

  if (!session || !session.user) {
    redirect('/api/auth/signin')
  }

  const userId = session.user.id

  // 1. Fetch existing tasks
  // 1. Fetch existing tasks (TEMP: Fetch ALL tasks for debugging)
console.log('📥 Fetching tasks. Current user ID:', userId)
const { data: tasks, error: tasksError } = await supabase
  .from('tasks')
  .select(`*, sub_tasks (*)`)
  // .eq('user_id', userId)  // TEMPORARILY COMMENTED OUT
  .order('created_at', { ascending: false })

if (tasks) {
  console.log('✅ Tasks fetched:', tasks.length)
  console.log('📋 First task user_id:', tasks[0]?.user_id)
  console.log('🔑 Your NextAuth user ID:', userId)
}

  if (tasksError) console.error('Tasks fetch error:', tasksError)
  console.log('✅ Tasks fetched:', tasks?.length || 0)

    // 2. Fetch user profile for momentum score
    // 2. Fetch user profile for momentum score
  const { data: profile } = await supabase
    .from('profiles')
    .select('momentum_score')
    .eq('id', userId)  // ✅ Reuse the existing userId from line 15
    .single()

  console.log('📊 Profile data:', profile)
  // 3. Fetch Calendar Gaps
  console.log('📅 Fetching calendar events...')
  let calendarGaps = []
  if (session.accessToken) {
    console.log('🔑 Access token found, fetching from Google...')
    try {
      const events = await getCalendarEvents(session.accessToken)
      const workDayStart = new Date()
      workDayStart.setHours(9, 0, 0, 0)
      const workDayEnd = new Date()
      workDayEnd.setHours(17, 0, 0, 0)
      calendarGaps = findWhiteSpace(events, workDayStart, workDayEnd)
      console.log('✅ Calendar gaps found:', calendarGaps.length)
    } catch (error) {
      console.error('❌ Calendar fetch failed:', error)
    }
  } else {
    console.log('⚠️ No access token, using mock calendar directly...')
    // Force mock if no token
    const events = await getCalendarEvents('')
    const workDayStart = new Date()
    workDayStart.setHours(9, 0, 0, 0)
    const workDayEnd = new Date()
    workDayEnd.setHours(17, 0, 0, 0)
    calendarGaps = findWhiteSpace(events, workDayStart, workDayEnd)
    console.log('✅ Mock calendar gaps found:', calendarGaps.length)
  }

  // 4. Fetch AI Schedule
  console.log('🤖 Fetching AI schedule...')
  let scheduledTasks = []
  try {
    scheduledTasks = await findOptimalSchedule()
    console.log('✅ Scheduled tasks found:', scheduledTasks.length)
    console.log('📋 Scheduled tasks data:', JSON.stringify(scheduledTasks, null, 2))
  } catch (error) {
    console.error('❌ Scheduling failed:', error)
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">
              Momentum AI
            </h1>
            <p className="text-slate-500 mt-2">
              Welcome back
            </p>
          </div>
          <div className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-right">
            <p className="text-3xl font-black">{profile?.momentum_score || 0}</p>
            <p className="text-xs uppercase tracking-widest text-slate-400">Momentum Pts</p>
          </div>
        </div>

        {/* DEBUG INFO */}
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-sm">
          <p><strong>Debug Info:</strong></p>
          <p>Tasks: {tasks?.length || 0}</p>
          <p>Calendar Gaps: {calendarGaps.length}</p>
          <p>Scheduled Tasks: {scheduledTasks.length}</p>
        </div>

        {/* AI Suggested Schedule */}
        {scheduledTasks.length > 0 ? (
          <div className="mb-10 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl shadow-xl p-6 border border-blue-200">
            <h2 className="text-xl font-bold text-slate-800 mb-2">
              🎯 AI-Suggested Schedule
            </h2>
            <p className="text-slate-600 mb-6 text-sm">
              I matched your tasks to your available time slots:
            </p>
            <ActionableSchedule tasks={JSON.parse(JSON.stringify(scheduledTasks))} />
          </div>
        ) : (
          <div className="mb-10 bg-yellow-50 border border-yellow-200 rounded-2xl p-6 text-center">
            <p className="text-yellow-800">
              No AI schedule yet. Create a task to see suggestions!
            </p>
          </div>
        )}

        {/* Calendar Gaps */}
        {calendarGaps.length > 0 ? (
          <div className="mb-10 bg-white rounded-2xl shadow-xl p-6 border border-slate-200">
            <h2 className="text-xl font-bold text-slate-800 mb-4">
              📅 Available Time Slots Today
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {calendarGaps.map((gap, i) => (
                <div key={i} className="p-4 bg-green-50 border border-green-200 rounded-xl">
                  <p className="font-bold text-green-800">
                    {gap.start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {gap.end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className="text-sm text-green-600">{gap.durationMins} minutes available</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-10 bg-yellow-50 border border-yellow-200 rounded-2xl p-6 text-center">
            <p className="text-yellow-800">
              No calendar gaps found.
            </p>
          </div>
        )}

        {/* Goal Input */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200 mb-10">
          <h2 className="text-2xl font-bold text-slate-800 mb-4">
            What is your major goal?
          </h2>
          <form action={createTaskFromGoal} className="space-y-4">
            <textarea
              name="goal"
              required
              rows={3}
              className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-black"
              placeholder="Example: Build a portfolio website..."
            />
            <button
              type="submit"
              className="bg-slate-900 text-white font-bold py-3 px-8 rounded-xl hover:bg-slate-800 transition shadow-lg"
            >
              Decompose & Save
            </button>
          </form>
        </div>

        {/* Existing Tasks */}
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-slate-800">Your Execution Pipeline</h3>

          {(!tasks || tasks.length === 0) ? (
            <div className="text-slate-500 italic bg-white p-6 rounded-xl border border-dashed border-slate-300 text-center">
              No tasks yet. Decompose a goal to get started.
            </div>
          ) : (
            tasks.map((task: any) => (
              <div key={task.id} className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
                <div className="p-6 bg-slate-900 text-white">
                  <h4 className="text-xl font-bold">{task.title}</h4>
                  <p className="text-slate-400 text-sm mt-1">
                    {task.sub_tasks?.length || 0} micro-steps
                  </p>
                </div>
                <div className="p-6 space-y-3">
                  {task.sub_tasks?.map((sub: any, index: number) => (
                    <div key={sub.id} className={`flex items-center justify-between p-4 rounded-lg border ${sub.is_completed ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-100'}`}>
                      <div className="flex items-center gap-4">
                        <span className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${sub.is_completed ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                          {sub.is_completed ? '✓' : index + 1}
                        </span>
                        <p className={`font-medium ${sub.is_completed ? 'text-green-700 line-through' : 'text-slate-800'}`}>{sub.description}</p>
                      </div>
                      <span className="text-sm font-mono text-slate-500">{sub.duration_mins}m</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </main>
  )
}