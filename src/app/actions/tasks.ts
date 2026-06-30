'use server'

import { createClient } from '@/lib/supabase/server'
import { decomposeGoal } from '@/lib/ai-engine'
import { revalidatePath } from 'next/cache'
import { auth } from '@/auth' // <-- We use NextAuth now!

export async function createTaskFromGoal(formData: FormData) {
  // 1. Verify Authentication via NextAuth
  const session = await auth()

  if (!session || !session.user) {
    throw new Error('Not authenticated')
  }

  const userId = session.user.id // Use the NextAuth User ID

  const supabase = await createClient()
  const goalText = formData.get('goal') as string

  // 2. Call the AI Engine
  const steps = await decomposeGoal(goalText)

  // 3. Save the Parent Task to Supabase
  const { data: parentTask, error: taskError } = await supabase
    .from('tasks')
    .insert({ 
      user_id: userId, 
      title: goalText,
      status: 'pending'
    })
    .select()
    .single()

  if (taskError) {
    console.error('Task Insert Error:', taskError)
    throw taskError
  }

  // 4. Save the Sub-tasks
  const subTasksToInsert = steps.map((step, index) => ({
    task_id: parentTask.id,
    description: step.step,
    duration_mins: step.duration_mins,
    order_index: index,
    is_completed: false
  }))

  const { error: subTaskError } = await supabase
    .from('sub_tasks')
    .insert(subTasksToInsert)

  if (subTaskError) {
    console.error('Sub-task Insert Error:', subTaskError)
    throw subTaskError
  }

  revalidatePath('/dashboard')
}