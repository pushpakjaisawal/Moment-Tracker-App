'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { auth } from '@/auth'

export async function completeTask(subTaskId: string) {
  console.log('🎯 [EXECUTION] Starting completeTask for subTask:', subTaskId)
  
  const session = await auth()
  const userId = session?.user?.id || 'dev-user-1'
  
  console.log('👤 [EXECUTION] User ID:', userId)

  const supabase = await createClient()

  // 1. Mark Sub-task as completed
  console.log('📝 [EXECUTION] Updating sub_task...')
  const { error: subError } = await supabase
    .from('sub_tasks')
    .update({ is_completed: true })
    .eq('id', subTaskId)

  if (subError) {
    console.error('❌ [EXECUTION] Sub-task update failed:', subError)
    throw subError
  }
  console.log('✅ [EXECUTION] Sub-task marked complete')

  // 2. Check if profile exists
  console.log('📊 [EXECUTION] Checking profile...')
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  console.log('📊 [EXECUTION] Existing profile:', existingProfile)

  if (!existingProfile) {
    console.log('➕ [EXECUTION] Creating new profile...')
    const { data: newProfile, error: createError } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        momentum_score: 10,
        current_streak: 1
      })
      .select()
      .single()
    
    if (createError) {
      console.error('❌ [EXECUTION] Profile creation failed:', createError)
    } else {
      console.log('✅ [EXECUTION] Profile created:', newProfile)
    }
  } else {
    console.log('🔄 [EXECUTION] Updating existing profile...')
    const newScore = (existingProfile.momentum_score || 0) + 10
    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update({ 
        momentum_score: newScore,
        current_streak: (existingProfile.current_streak || 0) + 1
      })
      .eq('id', userId)
      .select()
      .single()
    
    if (updateError) {
      console.error('❌ [EXECUTION] Profile update failed:', updateError)
    } else {
      console.log('✅ [EXECUTION] Profile updated. New score:', updatedProfile?.momentum_score)
    }
  }

  console.log(' [EXECUTION] Complete!')
  revalidatePath('/dashboard')
}