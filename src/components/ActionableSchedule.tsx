'use client'

import { useState } from 'react'
import FocusTimer from './FocusTimer'

interface ScheduledTask {
  taskId: string
  taskTitle: string
  durationMins: number
  scheduledStart: string
  scheduledEnd: string
  gapIndex: number
}

export default function ActionableSchedule({ tasks }: { tasks: ScheduledTask[] }) {
  const [activeTask, setActiveTask] = useState<ScheduledTask | null>(null)

  if (activeTask) {
    return (
      <FocusTimer
        subTaskId={activeTask.taskId}
        title={activeTask.taskTitle}
        durationMins={activeTask.durationMins}
        onComplete={() => setActiveTask(null)}
      />
    )
  }

  return (
    <div className="space-y-3">
      {tasks.map((scheduled, i) => (
        <div key={i} className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold">
              {new Date(scheduled.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            <div>
              <p className="font-semibold text-slate-800">{scheduled.taskTitle}</p>
              <p className="text-sm text-slate-500">{scheduled.durationMins} minutes</p>
            </div>
          </div>
          <button
            onClick={() => setActiveTask(scheduled)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition"
          >
            ▶ Start Now
          </button>
        </div>
      ))}
    </div>
  )
}