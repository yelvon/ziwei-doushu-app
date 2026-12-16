// @ts-nocheck
import React, { useEffect, useState } from 'react'
import { Button, Text, View } from '@tarojs/components'
import BirthDateTimePicker from '../../components/BirthDateTimePicker'
import { calculateChenggu } from '../../services/chenggu'
import './index.css'

function Seg({ value, options, onChange, label }) {
  return (
    <View className='seg' role='radiogroup' aria-label={label}>
      {options.map(([v, text]) => (
        <Button key={v} className={`seg-btn${value === v ? ' seg-btn-on' : ''}`} aria-checked={value === v} onClick={() => onChange(v)}>{text}</Button>
      ))}
    </View>
  )
}

export default function ChengguPage() {
  const [form, setForm] = useState({ calendar: 'solar', birth_date: '2000-01-01', birth_time: '08:00', is_leap_month: false })
  const [result, setResult] = useState(null)
  const [interp, setInterp] = useState(null)
  const [mode, setMode] = useState('both')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (result && typeof document !== 'undefined') {
      const el = document.getElementById('cg-result')
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [result])

  async function submit() {
    setBusy(true)
    try {
      setError('')
      const r = calculateChenggu(form)
      setResult(r)
      const mod = await import('../../data/chenggu-interpretations.json')
      const all = mod.default || mod
      setInterp(all[String(r.total_qian)] || null)
    } catch (e) {
      setResult(null)
      setError((e.message || '称骨失败') + '。请检查出生日期与时间后重试。')
    } finally {
      setBusy(false)
    }
  }

  const lunar = result?.lunar_date
  const pos = result ? ((result.total_qian - 21) / 50) * 100 : 0

  return (
    <View className='page'>
      <View className='hero'>
        <Text className='hero-seal'>袁天罡 · 称骨歌</Text>
        <Text className='hero-title'>称骨</Text>
        <Text className='hero-sub'>年月日时各称一重 · 合看几两几钱</Text>
        <View className='hero-rule' />
      </View>

      <View className='card'>
        <Text className='field-label'>历法</Text>
        <Seg label='历法' value={form.calendar} options={[['solar', '公历'], ['lunar', '农历']]} onChange={(v) => setForm({ ...form, calendar: v })} />
        <BirthDateTimePicker calendar={form.calendar} birth_date={form.birth_date} birth_time={form.birth_time} is_leap_month={form.is_leap_month} onChange={(patch) => setForm({ ...form, ...patch })} />
        {error ? <Text className='form-error' aria-live='polite'>{error}</Text> : null}
        <View className='sticky-cta'>
          <Button className='primary-btn' disabled={busy} onClick={submit}>{busy ? '称骨中…' : '称一称'}</Button>
        </View>
      </View>

      {!result && (
        <View className='card cg-empty'>
          <Text className='cg-empty-glyph'>衡</Text>
          <Text className='muted'>填好出生时间点「称一称」，这里会出现四项骨重、总重在一杆秤上的位置、称骨歌与逐句白话解读。通行本不分男女，出生信息只在你的设备上计算，不会上传。</Text>
        </View>
      )}

      {result && (
        <View id='cg-result' className='cg-result'>
          <View className='card cg-plate'>
            <Text className='cg-eyebrow'>{result.level}之格 · 五十一档中第 {result.rank} 档</Text>
            <Text className='cg-total'>{result.total_weight}</Text>
            <Text className='cg-meta'>
              公历 {result.solar_date} · 农历{lunar.year}年{lunar.is_leap ? '闰' : ''}{lunar.month}月{lunar.day}日
              {' '}· {result.birth_time}{result.late_zi ? '（23 点后按次日子时）' : ''}
              {result.leap_note ? ` · ${result.leap_note}` : ''}
            </Text>

            <View className='cg-scale' role='img' aria-label={`总骨重${result.total_weight}，在二两一钱到七两一钱的秤杆上位于约百分之${Math.round(pos)}处，重于约百分之${result.percentile}的年月日时组合`}>
              <View className='cg-beam'>
                <View className='cg-beam-fill' style={{ width: `${pos}%` }} />
                <View className='cg-weight' style={{ left: `${pos}%` }}>
                  <View className='cg-weight-body' />
                  <View className='cg-weight-line' />
                </View>
              </View>
              <View className='cg-ticks'>
                <Text>二两一钱</Text><Text>三两</Text><Text>四两</Text><Text>五两</Text><Text>六两</Text><Text>七两一钱</Text>
              </View>
            </View>
            <Text className='cg-meta'>按全部年月日时组合等权估算，这个骨重重于约 {result.percentile}% 的组合。</Text>

            <View className='cg-parts'>
              {result.parts.map((p) => (
                <View key={p.key} className='cg-part'>
                  <Text className='cg-part-label'>{p.label}</Text>
                  <Text className='cg-part-basis'>{p.basis}</Text>
                  <Text className='cg-part-weight'>{p.weight}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className='card'>
            <View className='cg-song-head'>
              <Text className='cg-h'>称骨歌 · {result.total_weight}</Text>
              <View className='cg-mode' role='radiogroup' aria-label='原文白话切换'>
                {[['both', '对照'], ['orig', '原文'], ['plain', '白话']].map(([v, t]) => (
                  <Button key={v} className={`cg-mode-btn${mode === v ? ' cg-mode-on' : ''}`} aria-checked={mode === v} onClick={() => setMode(v)}>{t}</Button>
                ))}
              </View>
            </View>
            {result.song.lines.map((line, i) => (
              <View key={i} className='cg-line'>
                {mode !== 'plain' && <Text className='cg-line-orig'>{line}</Text>}
                {mode !== 'orig' && interp?.lines?.[i] && <Text className='cg-line-note'>解 · {interp.lines[i]}</Text>}
              </View>
            ))}
            {mode !== 'orig' && interp?.summary && (
              <View className='cg-summary'><Text>{interp.summary}</Text></View>
            )}
          </View>

          <View className='card'>
            <Text className='cg-h'>口径说明</Text>
            <Text className='muted'>
              称骨托名唐代袁天罡，实为后人托名的民俗简法：年、月、日、时各查一重相加，对一首称骨歌。
              本站年干支以农历正月初一换年（与八字立春换年不同，春节与立春之间出生者两边年重不同）；
              闰月上半月按本月、下半月按下一月；23 点后按次日子时。骨重表与歌诗经多源交叉核对，
              癸亥年取六钱、农历二十取一两五钱（各另有一说）；流传的七两二钱歌四表算不到，故未收。
              同年同月同日同时辰者骨重相同，歌写的是旧时一类处境，不是某一个人的定论，仅供传统文化参考。
            </Text>
          </View>
        </View>
      )}
    </View>
  )
}
