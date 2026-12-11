import { useState, useEffect } from 'react'
import dayjs, { type Dayjs } from 'dayjs'
import {
  convertTimestampToDate,
  convertDateToTimestamp,
  getCurrentTimezoneInfo,
  type TimestampUnit,
} from '@/tools/timestamp/utils/timestamp'

export function useTimestampConverter() {
  const [currentEpoch, setCurrentEpoch] = useState<number>(() => Math.floor(Date.now() / 1000))
  const [inputTimestamp, setInputTimestamp] = useState<string>(() =>
    String(Math.floor(Date.now() / 1000))
  )
  const [unit, setUnit] = useState<TimestampUnit>('auto')
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(() => dayjs())

  const tzInfo = getCurrentTimezoneInfo()

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentEpoch(Math.floor(Date.now() / 1000))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const convResult = convertTimestampToDate(inputTimestamp, unit)
  const dateResult = selectedDate ? convertDateToTimestamp(selectedDate.toDate()) : null

  const handleUseCurrentTime = () => {
    setInputTimestamp(String(Math.floor(Date.now() / 1000)))
    setUnit('s')
  }

  return {
    currentEpoch,
    inputTimestamp,
    setInputTimestamp,
    unit,
    setUnit,
    selectedDate,
    setSelectedDate,
    tzInfo,
    convResult,
    dateResult,
    handleUseCurrentTime,
  }
}
