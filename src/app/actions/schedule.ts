'use server'

import { createClient } from '@/lib/supabase/server'
import { auth } from '@/auth'
import { getCalendarEvents, findWhiteSpace, type TimeGap } from '@/lib/google-calendar'
import { revalidatePath } from 'next/cache'

export interface ScheduledTask {
  taskId: string
  taskTitle: string
  durationMins: number
  scheduledStart: Date
  scheduledEnd: Date
  gapIndex: number
}

export async function findOptimalSchedule(): Promise<ScheduledTask[]> {
  const supabase = await createClient()
  const session = await auth()
  
  if (!session || !session.user) {
    console.log('❌ Not authenticated')
    return []
  }

  const userId = session.user.id
  console.log('🔍 Finding schedule for user:', userId)

  // 1. Fetch all pending tasks with their sub-tasks
    const { data: tasks, error: tasksError } = await supabase
    .from('tasks')
    .select(`
      id,
      title,
      status,
      sub_tasks (
        id,
        description,
        duration_mins,
        is_completed
      )
    `)
    .eq('status', 'pending') // We removed the user_id filter!

  if (tasksError) {
    console.error('❌ Tasks fetch error:', tasksError)
    return []
  }

  console.log('✅ Found tasks:', tasks?.length || 0)
  if (tasks && tasks.length > 0) {
    console.log('📋 First task:', tasks[0])
  }

  if (!tasks || tasks.length === 0) {
    return []
  }

  // 2. Fetch calendar gaps for today
  if (!session.accessToken) {
    console.log('⚠️ No access token, using mock calendar')
  }

  const events = await getCalendarEvents(session.accessToken || '')
  const workDayStart = new Date()
  workDayStart.setHours(9, 0, 0, 0)
  const workDayEnd = new Date()
  workDayEnd.setHours(17, 0, 0, 0)
  
  const gaps = findWhiteSpace(events, workDayStart, workDayEnd)
  console.log('✅ Found calendar gaps:', gaps.length)
  console.log('📅 Gaps:', gaps.map(g => `${g.start.toLocaleTimeString()} - ${g.end.toLocaleTimeString()} (${g.durationMins}m)`))

  // 3. The Matching Algorithm: Fit tasks into gaps
  const scheduledTasks: ScheduledTask[] = []
  let gapIndex = 0

  // Flatten all sub-tasks from all tasks
  const allSubTasks = tasks.flatMap(task => 
    task.sub_tasks
      .filter((st: any) => !st.is_completed)
      .map((st: any) => ({
        id: st.id,
        title: st.description,
        durationMins: st.duration_mins,
        parentTaskId: task.id,
        parentTaskTitle: task.title
      }))
  )

  console.log('📝 Found incomplete sub-tasks:', allSubTasks.length)
  console.log('📝 Sub-tasks:', allSubTasks)

  // Sort tasks by priority (shorter tasks first for better fit)
  allSubTasks.sort((a, b) => a.durationMins - b.durationMins)

  // Greedy matching: fit each task into the first available gap that fits it
  for (const task of allSubTasks) {
    if (gapIndex >= gaps.length) {
      console.log('⚠️ Ran out of gaps')
      break
    }

    const gap = gaps[gapIndex]
    console.log(`🔍 Trying to fit "${task.title}" (${task.durationMins}m) into gap (${gap.durationMins}m)`)
    
    if (gap.durationMins >= task.durationMins) {
      console.log(`✅ Matched!`)
      scheduledTasks.push({
        taskId: task.id,
        taskTitle: task.title,
        durationMins: task.durationMins,
        scheduledStart: gap.start,
        scheduledEnd: new Date(gap.start.getTime() + task.durationMins * 60000),
        gapIndex
      })
      
      // Move to next gap (simple strategy: one task per gap)
      gapIndex++
    } else {
      console.log(`❌ Task too big for gap`)
    }
  }

  console.log('🎯 Final scheduled tasks:', scheduledTasks.length)
  return scheduledTasks
}