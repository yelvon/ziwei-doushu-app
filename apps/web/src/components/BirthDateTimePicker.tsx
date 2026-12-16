// @ts-nocheck
import React, { useState } from 'react'
import { Text, View } from '@tarojs/components'
import calendarData from '../data/calendar.json'

// 共用出生日期时间选择器（四页统一）
// 公历：原生 date/time 选择器（手机弹系统滚轮/日历，桌面可键入）
// 农历：年/月/日三段下拉（月份含该年实际闰月，日期按月大小动态限制）+ 原生 time
// 输出与既有 form 一致：birth_date 'YYYY-MM-DD'、birth_time 'HH:MM'、is_leap_month

const LUNAR = calendarData.lunar
const MONTH_NAMES = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月']
const DAY_NAMES = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const YEARS = Array.from({ length: 201 }, (_, i) => 1900 + i)

export function shichenOf(time) {
  const h = Number((time || '08:00').split(':')[0])
  const idx = Math.floor(((h + 1) % 24) / 2)
  const start = (idx * 2 + 23) % 24
  const end = (start + 2) % 24
  const p = (n) => String(n).padStart(2, '0')
  return { name: `${BRANCHES[idx]}时`, range: `${p(start)}:00–${p(end)}:00` }
}

function parseDate(s) {
  const [y, m, d] = (s || '2000-01-01').split('-').map(Number)
  return { y: y || 2000, m: m || 1, d: d || 1 }
}
const fmt = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`

function lunarMonthsOf(year) {
  const info = LUNAR[String(year)]
  return info ? info.months : []
}
function lunarDaysOf(year, month, isLeap) {
  const row = lunarMonthsOf(year).find(([m, leap]) => m === month && Boolean(leap) === isLeap)
  return row ? row[2] : 30
}

export default function BirthDateTimePicker({ calendar, birth_date, birth_time, is_leap_month, onChange }) {
  const [hint, setHint] = useState('')
  const { y, m, d } = parseDate(birth_date)
  const shichen = shichenOf(birth_time)

  function setLunar(nextY, nextM, nextLeap, nextD) {
    const months = lunarMonthsOf(nextY)
    let leap = nextLeap
    if (!months.some(([mm, lp]) => mm === nextM && Boolean(lp) === leap)) leap = false
    const maxDay = lunarDaysOf(nextY, nextM, leap)
    let day = nextD
    if (day > maxDay) {
      day = maxDay
      setHint(`农历${nextY}年${leap ? '闰' : ''}${MONTH_NAMES[nextM - 1]}只有${maxDay}天，已自动调整为${DAY_NAMES[day - 1]}。`)
    } else {
      setHint('')
    }
    onChange({ birth_date: fmt(nextY, nextM, day), is_leap_month: leap })
  }

  const timeField = (
    <View>
      <Text className='field-label'>出生时间</Text>
      <View className='dt-time-row'>
        <input
          className='dt-input dt-time'
          type='time'
          value={birth_time}
          aria-label='出生时间'
          onChange={(e) => { if (e.target.value) onChange({ birth_time: e.target.value }) }}
        />
        <View className='dt-shichen' aria-label={`对应时辰 ${shichen.name} ${shichen.range}`}>
          <Text className='dt-shichen-name'>{shichen.name}</Text>
          <Text className='dt-shichen-range'>{shichen.range}</Text>
        </View>
      </View>
    </View>
  )

  if (calendar !== 'lunar') {
    return (
      <View>
        <Text className='field-label'>出生日期（公历）</Text>
        <input
          className='dt-input'
          type='date'
          value={birth_date}
          min='1900-01-01'
          max='2100-12-31'
          aria-label='出生日期，公历'
          onChange={(e) => {
            if (e.target.value) { setHint(''); onChange({ birth_date: e.target.value, is_leap_month: false }) }
            else setHint('日期还没选完整，请把年月日都选好。')
          }}
        />
        {hint ? <Text className='dt-hint' aria-live='polite'>{hint}</Text> : null}
        {timeField}
      </View>
    )
  }

  const months = lunarMonthsOf(y)
  const maxDay = lunarDaysOf(y, m, is_leap_month)
  return (
    <View>
      <Text className='field-label'>出生日期（农历）</Text>
      <View className='dt-lunar-row'>
        <select
          className='dt-input dt-select dt-year'
          value={y}
          aria-label='农历年'
          onChange={(e) => setLunar(Number(e.target.value), m, is_leap_month, d)}
        >
          {YEARS.map((yy) => <option key={yy} value={yy}>{yy}年</option>)}
        </select>
        <select
          className='dt-input dt-select'
          value={`${m}-${is_leap_month ? 1 : 0}`}
          aria-label='农历月'
          onChange={(e) => {
            const [mm, lp] = e.target.value.split('-').map(Number)
            setLunar(y, mm, Boolean(lp), d)
          }}
        >
          {months.map(([mm, lp]) => (
            <option key={`${mm}-${lp}`} value={`${mm}-${lp}`}>{lp ? '闰' : ''}{MONTH_NAMES[mm - 1]}</option>
          ))}
        </select>
        <select
          className='dt-input dt-select'
          value={Math.min(d, maxDay)}
          aria-label='农历日'
          onChange={(e) => setLunar(y, m, is_leap_month, Number(e.target.value))}
        >
          {Array.from({ length: maxDay }, (_, i) => i + 1).map((dd) => (
            <option key={dd} value={dd}>{DAY_NAMES[dd - 1]}</option>
          ))}
        </select>
      </View>
      {hint ? <Text className='dt-hint' aria-live='polite'>{hint}</Text> : null}
      {timeField}
    </View>
  )
}
