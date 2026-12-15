// @ts-nocheck
import React, { useEffect, useState } from 'react'
import { Button, Input, Switch, Text, View } from '@tarojs/components'
import { calculateBazi } from '../../services/bazi'
import './index.css'

const PILLAR_ORDER = [
  ['year', '年柱'], ['month', '月柱'], ['day', '日柱'], ['hour', '时柱'],
]
const ELEMENT_ORDER = ['木', '火', '土', '金', '水']

function Seg({ value, options, onChange, label }) {
  return (
    <View className='seg' role='radiogroup' aria-label={label}>
      {options.map(([v, text]) => (
        <Button key={v} className={`seg-btn${value === v ? ' seg-btn-on' : ''}`} aria-checked={value === v} onClick={() => onChange(v)}>{text}</Button>
      ))}
    </View>
  )
}

export default function BaziPage() {
  const [form, setForm] = useState({ gender: 'male', calendar: 'solar', birth_date: '2000-01-01', birth_time: '08:00', is_leap_month: false })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (result && typeof document !== 'undefined') {
      const el = document.getElementById('bz-result')
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [result])

  function submit() {
    setBusy(true)
    try {
      setError('')
      setResult(calculateBazi(form))
    } catch (e) {
      setResult(null)
      setError((e.message || '排盘失败') + '。请检查日期与时间格式后重试。')
    } finally {
      setBusy(false)
    }
  }

  const lunar = result?.lunar_date

  return (
    <View className='page'>
      <View className='hero'>
        <Text className='hero-seal'>子平八字 · 四柱命理</Text>
        <Text className='hero-title'>八字</Text>
        <Text className='hero-sub'>五行十神 · 格局喜忌 · 大运流年</Text>
        <View className='hero-rule' />
      </View>

      <View className='card'>
        <Text className='field-label'>性别</Text>
        <Seg label='性别' value={form.gender} options={[['male', '男命'], ['female', '女命']]} onChange={(v) => setForm({ ...form, gender: v })} />
        <Text className='field-label'>历法</Text>
        <Seg label='历法' value={form.calendar} options={[['solar', '公历'], ['lunar', '农历']]} onChange={(v) => setForm({ ...form, calendar: v })} />
        <Text className='field-label'>出生日期</Text>
        <Input className='text-input' value={form.birth_date} placeholder='如 2000-01-01…' aria-label='出生日期，年-月-日' onInput={(e) => setForm({ ...form, birth_date: e.detail.value })} />
        <Text className='field-label'>出生时间（24 小时制）</Text>
        <Input className='text-input' value={form.birth_time} placeholder='如 08:00…' aria-label='出生时间，时:分' onInput={(e) => setForm({ ...form, birth_time: e.detail.value })} />
        {form.calendar === 'lunar' && (
          <View className='switch-row'>
            <Text className='field-label'>闰月出生</Text>
            <Switch checked={form.is_leap_month} color='#d9b45b' aria-label='闰月出生' onChange={(e) => setForm({ ...form, is_leap_month: e.detail.value })} />
          </View>
        )}
        {error ? <Text className='form-error' aria-live='polite'>{error}</Text> : null}
        <View className='sticky-cta'>
          <Button className='primary-btn' disabled={busy} onClick={submit}>{busy ? '排盘中…' : '排八字'}</Button>
        </View>
      </View>

      {!result && (
        <View className='card bz-empty'>
          <Text className='bz-empty-glyph'>字</Text>
          <Text className='muted'>填好出生时间点「排八字」，这里会出现四柱命盘、五行强弱、格局喜忌、大运流年与白话解读。出生信息只在你的设备上计算，不会上传。</Text>
        </View>
      )}

      {result && (
        <View id='bz-result' className='bz-result'>
          <View className='card bz-plate-card'>
            <View className='bz-head'>
              <Text className='bz-eyebrow'>日主 {result.day_master}{result.day_element} · {result.pattern.name}</Text>
              <Text className='bz-title'>{PILLAR_ORDER.map(([k]) => result.pillars[k].text).join(' ')}</Text>
              <Text className='bz-meta'>
                公历 {result.solar_date} · 农历{lunar.year}年{lunar.is_leap ? '闰' : ''}{lunar.month}月{lunar.day}日
                {' '}· {result.birth_time}{result.late_zi ? '（晚子时不换日）' : ''} · {result.gender === 'male' ? '男命' : '女命'}
              </Text>
            </View>
            <View className='bz-pillars' role='group' aria-label='四柱命盘'>
              {PILLAR_ORDER.map(([key, label]) => {
                const p = result.pillars[key]
                return (
                  <View key={key} className={`bz-pillar${key === 'day' ? ' bz-pillar-day' : ''}`}>
                    <Text className='bz-pillar-label'>{label}</Text>
                    <Text className='bz-god'>{p.ten_god}</Text>
                    <Text className='bz-ganzhi'>{p.text}</Text>
                    <View className='bz-hidden'>
                      {p.hidden.map((h) => (
                        <Text key={h.stem} className='bz-hidden-line'><b>{h.stem}</b> {h.ten_god}</Text>
                      ))}
                    </View>
                    <Text className='bz-nayin'>纳音 {p.nayin}{'\n'}空亡 {p.kong_wang.join('')}</Text>
                  </View>
                )
              })}
            </View>
          </View>

          <View className='card'>
            <Text className='bz-h'>五行分布</Text>
            {ELEMENT_ORDER.map((e) => (
              <View key={e} className='bz-el-row'>
                <Text className='bz-el-name'>{e}</Text>
                <View className='bz-el-track' role='img' aria-label={`${e}占${result.elements.percent[e]}%`}>
                  <View className='bz-el-fill' style={{ width: `${result.elements.percent[e]}%` }} />
                </View>
                <Text className='bz-el-num'>{result.elements.counts[e]} · {result.elements.percent[e]}%</Text>
              </View>
            ))}
            <Text className='bz-small'>{result.elements.note}</Text>
          </View>

          <View className='card'>
            <Text className='bz-h'>日主强弱与喜忌</Text>
            <View className='bz-score'>
              <Text className='bz-score-num'>{result.strength.score}</Text>
              <Text className='bz-score-level'>{result.strength.level}</Text>
              <Text className='bz-meta'>月令{result.strength.month_relation}日主
                {result.strength.root_pillars.length ? ` · 根气在${result.strength.root_pillars.join('、')}` : ' · 地支无根'}</Text>
            </View>
            <View className='bz-parts'>
              <View className='bz-part'><Text className='bz-part-name'>得令</Text><Text className='bz-part-num'>{result.strength.de_ling}<Text className='bz-part-max'> / 40</Text></Text></View>
              <View className='bz-part'><Text className='bz-part-name'>得地</Text><Text className='bz-part-num'>{result.strength.de_di}<Text className='bz-part-max'> / 35</Text></Text></View>
              <View className='bz-part'><Text className='bz-part-name'>得势</Text><Text className='bz-part-num'>{result.strength.de_shi}<Text className='bz-part-max'> / 25</Text></Text></View>
            </View>
            <View className='bz-tags'>
              <Text className='bz-tag-label'>喜用</Text>
              {result.favorable.favorable.map((e) => <Text key={e} className='bz-tag'>{e}</Text>)}
              <Text className='bz-tag-label'>忌</Text>
              {result.favorable.unfavorable.map((e) => <Text key={e} className='bz-tag bz-tag-bad'>{e}</Text>)}
              {result.favorable.tiaohou && <Text className='bz-tag-label'>调候 {result.favorable.tiaohou}</Text>}
            </View>
            <Text className='bz-text'>{result.favorable.reason}</Text>
            <Text className='bz-small'>{result.strength.note}{result.favorable.note}</Text>
          </View>

          <View className='card'>
            <Text className='bz-h'>格局 · {result.pattern.name}</Text>
            <Text className='bz-meta' style={{ marginBottom: 8 }}>{result.pattern.basis}</Text>
            <Text className='bz-text'>{result.pattern.text}</Text>
            {result.shensha.length > 0 && (
              <View style={{ marginTop: 16 }}>
                <Text className='bz-h' style={{ fontSize: 16 }}>常用神煞</Text>
                <View className='bz-shensha'>
                  {result.shensha.map((s) => (
                    <View key={s.name} className='bz-sha'>
                      <Text className='bz-sha-name'>{s.name}</Text>
                      <Text className='bz-sha-where'>在{s.pillars.join('、')}</Text>
                      <Text className='bz-sha-text'>{s.text}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          <View className='card'>
            <Text className='bz-h'>大运 · {result.dayun.start_age_years}岁{result.dayun.start_age_months}个月起运（{result.dayun.forward ? '顺行' : '逆行'}）</Text>
            <View className='bz-scroll' role='group' aria-label='十步大运，可横向滑动'>
              {result.dayun.cycles.map((c) => (
                <View key={c.pillar + c.age_start} className={`bz-cycle${c.current ? ' bz-cycle-now' : ''}`}>
                  <Text className='bz-cycle-gz'>{c.pillar}</Text>
                  <Text className='bz-cycle-god'>{c.ten_god}</Text>
                  <Text className='bz-cycle-age'>{c.age_start}–{c.age_end}岁{'\n'}{c.year_start}–{c.year_end}年</Text>
                  {c.current && <Text className='bz-badge'>当前大运</Text>}
                  <Text className='bz-cycle-text'>{c.interpretation}</Text>
                </View>
              ))}
            </View>
            <Text className='bz-h' style={{ marginTop: 8 }}>流年</Text>
            <View className='bz-years'>
              {result.liunian.map((y) => (
                <View key={y.year} className={`bz-year${y.current ? ' bz-year-now' : ''}`}>
                  <Text className='bz-year-num'>{y.year}年{y.current ? ' · 今年' : ''}</Text>
                  <Text className='bz-year-gz'>{y.pillar}</Text>
                  <Text className='bz-year-god'>{y.ten_god} · {y.element}</Text>
                  <Text className={`bz-year-tag${y.tag === '忌神' ? ' bz-year-tag-bad' : y.tag === '平' ? ' bz-year-tag-flat' : ''}`}>{y.tag}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className='card'>
            <Text className='bz-h'>命格总评</Text>
            <Text className='bz-text'>{result.interpretation.summary}</Text>
          </View>
          <View className='card'>
            <Text className='bz-h'>事业财运</Text>
            <Text className='bz-text'>{result.interpretation.career}</Text>
          </View>
          <View className='card'>
            <Text className='bz-h'>婚姻感情</Text>
            <Text className='bz-text'>{result.interpretation.love}</Text>
          </View>
          <View className='card'>
            <Text className='bz-h'>健康提醒</Text>
            <Text className='bz-text'>{result.interpretation.health}</Text>
          </View>
          <View className='card'>
            <Text className='bz-h'>当前运势</Text>
            <Text className='bz-text'>{result.interpretation.current}</Text>
          </View>

          <View className='card'>
            <Text className='bz-h'>排盘口径</Text>
            <Text className='bz-notes'>{result.notes.join('\n')}</Text>
          </View>

          <Text className='foot-note'>传统命理条文与白话解读 · 仅供文化参考{'\n'}人生大事请以现实判断为准</Text>
        </View>
      )}
    </View>
  )
}
