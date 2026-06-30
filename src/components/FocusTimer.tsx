'use client'

import { useState, useEffect } from 'react'
import { completeTask } from '@/app/actions/execution'

interface FocusTimerProps {
  subTaskId: string
  title: string
  durationMins: number
  onComplete: () => void
}

export default function FocusTimer({ subTaskId, title, durationMins, onComplete }: FocusTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(durationMins * 60)
  const [isActive, setIsActive] = useState(false)
  const [isDone, setIsDone] = useState(false)

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (isActive && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft((s) => s - 1)
      }, 1000)
    } else if (secondsLeft === 0 && isActive) {
      handleComplete()
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isActive, secondsLeft])

  const handleComplete = async () => {
    setIsActive(false)
    setIsDone(true)
    await completeTask(subTaskId)
    setTimeout(() => onComplete(), 1500)
  }

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60)
    const secs = s % 60
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  if (isDone) {
    return (
      <div className="bg-green-900 text-white p-8 rounded-3xl shadow-2xl text-center mb-10 border-4 border-green-400">
        <h2 className="text-4xl mb-4">🎉</h2>
        <h3 className="text-2xl font-bold mb-2">Task Complete!</h3>
        <p className="text-green-300">+10 Momentum Points Awarded</p>
      </div>
    )
  }

  return (
    <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-2xl text-center mb-10 border-4 border-blue-500">
      <h2 className="text-sm uppercase tracking-widest text-blue-400 mb-2">🎯 Focus Mode Active</h2>
      <h3 className="text-2xl font-bold mb-6">{title}</h3>

      <div className="text-7xl font-mono font-black mb-8 tabular-nums text-white">
        {formatTime(secondsLeft)}
      </div>

      <div className="w-full bg-slate-700 rounded-full h-2 mb-8">
        <div
          className="bg-blue-500 h-2 rounded-full transition-all duration-1000"
          style={{ width: `${((durationMins * 60 - secondsLeft) / (durationMins * 60)) * 100}%` }}
        />
      </div>

      <div className="flex gap-4 justify-center">
        {!isActive ? (
          <button
            onClick={() => setIsActive(true)}
            className="bg-green-500 hover:bg-green-400 text-white px-8 py-3 rounded-full font-bold transition shadow-lg"
          >
            ▶ Start Session
          </button>
        ) : (
          <button
            onClick={() => setIsActive(false)}
            className="bg-red-500/20 text-red-400 border border-red-500/50 px-8 py-3 rounded-full font-bold"
          >
            ⏸ Pause
          </button>
        )}

        <button
          onClick={handleComplete}
          className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-full font-bold transition shadow-lg"
        >
          ✓ Mark Done Early
        </button>
      </div>
    </div>
  )
}