// @ts-nocheck
import React, { useEffect, useRef, useState } from 'react'
import { Button, Input, Switch, Text, View } from '@tarojs/components'
import { calculateGuiguzi } from '../../services/guiguzi'
import './index.css'

const SECTION_NAMES = ['基业', '兄弟', '行藏', '婚姻', '子息', '收成']
const SECTION_HINT = { 基业: '事业根基与财运', 兄弟: '手足与同辈缘分', 行藏: '进退时机与行事', 婚姻: '感情与配偶', 子息: '子女缘分', 收成: '晚年结果与归宿' }
const PILLAR_NAMES = [['year', '年柱'], ['month', '月柱'], ['day', '日柱'], ['hour', '时柱']]
const HOUR_BRANCH_ORDER = ['子', '寅', '辰', '午', '申', '戌']
const MODES = [['both', '对照'], ['orig', '原文'], ['plain', '白话']]

function splitSentences(text) {
  return (text || '').split(/[，。；\n]/).map((s) => s.trim()).filter(Boolean)
}

function Seg({ value, options, onChange, label }) {
  return (
    <View className='seg' role='radiogroup' aria-label={label}>
      {options.map(([v, text]) => (
        <Button key={v} className={`seg-btn${value === v ? ' seg-btn-on' : ''}`} aria-checked={value === v} onClick={() => onChange(v)}>{text}</Button>
      ))}
    </View>
  )
}

function Verse({ original, plain, mode }) {
  const lines = splitSentences(original)
  if (!lines.length) return <Text className='gg-text'>条文缺失，未编造诗文。</Text>
  return (
    <View>
      {lines.map((line, i) => (
        <View key={i} className='gg-verse'>
          {mode !== 'plain' && <Text className='gg-verse-orig'>{line}</Text>}
          {mode !== 'orig' && plain?.[i] && <Text className='gg-verse-plain'>{plain[i]}</Text>}
        </View>
      ))}
    </View>
  )
}

export default function GuiguziPage() {
  const [form, setForm] = useState({ gender: 'male', calendar: 'solar', birth_date: '2000-01-01', birth_time: '08:00', is_leap_month: false })
  const [result, setResult] = useState(null)
  const [interp, setInterp] = useState(null)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('both')
  const [openSection, setOpenSection] = useState('基业')
  const [busy, setBusy] = useState(false)
  const resultRef = useRef(null)

  useEffect(() => {
    if (result && typeof document !== 'undefined') {
      const el = document.getElementById('gg-result')
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [result])

  async function submit() {
    setBusy(true)
    try {
      setError('')
      const r = calculateGuiguzi(form)
      let data = interp
      if (!data) {
        const mod = await import('../../data/interpretations.json')
        data = mod.default || mod
        setInterp(data)
      }
      setResult(r)
    } catch (e) {
      setResult(null)
      setError((e.message || '推算失败') + '。请检查日期与时间格式后重试。')
    } finally {
      setBusy(false)
    }
  }

  const lt = result?.liangtouqian
  const it = result && interp ? interp[String(lt.index)] : null
  const hourIdx = lt?.hour ? HOUR_BRANCH_ORDER.indexOf(lt.hour.pillar[1]) : -1

  return (
    <View className='page'>
      <View className='hero'>
        <Text className='hero-seal'>鬼谷子 · 两头钳</Text>
        <Text className='hero-title'>一人一诗</Text>
        <Text className='hero-sub'>年干与时干锁定一百目 · 时支定条文</Text>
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
          <Button className='primary-btn' disabled={busy} onClick={submit}>{busy ? '推算中…' : '推算命格'}</Button>
        </View>
      </View>

      {!result && (
        <View className='card gg-empty'>
          <Text className='gg-empty-glyph'>钳</Text>
          <Text className='muted'>填好出生时间点「推算命格」，这里会出现你的四柱、格诗、六项断辞与逐句白话解读。出生信息只在你的设备上计算，不会上传。</Text>
        </View>
      )}

      {result && (
        <View id='gg-result' ref={resultRef} className='gg-result'>
          <View className='card gg-plate'>
            <Text className='gg-eyebrow'>{lt.key} · 第{lt.index}数{lt.hexagram ? ` · ${lt.hexagram}卦` : ''}</Text>
            <Text className='gg-ge'>{lt.ge_name || '条文待补'}</Text>
            <Text className='gg-meta'>
              公历 {result.solar_date} · 农历{result.lunar_date.year}年{result.lunar_date.is_leap ? '闰' : ''}{result.lunar_date.month}月{result.lunar_date.day}日 · {result.birth_time} · {result.gender === 'male' ? '男命' : '女命'}
            </Text>
            <View className='gg-pillars'>
              {PILLAR_NAMES.map(([name, label]) => (
                <View key={name} className={`gg-pillar${name === 'day' ? ' gg-pillar-day' : ''}`}>
                  <Text className='gg-pillar-label'>{label}</Text>
                  <Text className='gg-pillar-text'>{result.pillars[name].text}</Text>
                  <Text className='gg-pillar-god'>{result.pillars[name].ten_god}</Text>
                </View>
              ))}
            </View>
            {lt.hour && (
              <View className='gg-hour-box'>
                <Text className='gg-hour-title'>{lt.hour.pillar}时 · {lt.hour.title}</Text>
                <Text className='gg-hour-note'>{lt.hour.note}</Text>
                {mode !== 'orig' && it?.h?.[hourIdx] && <Text className='gg-verse-plain gg-hour-plain'>{it.h[hourIdx]}</Text>}
              </View>
            )}
          </View>

          <View className='card'>
            <View className='gg-card-head'>
              <Text className='gg-h'>格诗</Text>
              <View className='gg-mode'><Seg label='原文白话切换' value={mode} options={MODES} onChange={setMode} /></View>
            </View>
            <Verse original={lt.poem} plain={it?.p} mode={mode} />
            {lt.shuyun && (
              <View className='gg-shuyun'>
                <Text className='gg-shuyun-label'>述云</Text>
                <Verse original={lt.shuyun} plain={it?.s ? [it.s] : null} mode={mode} />
              </View>
            )}
            {lt.data_missing && <Text className='form-error'>该目条文数据缺失，未编造诗文。</Text>}
          </View>

          {lt.judgement && (
            <View className='card'>
              <Text className='gg-h'>判断</Text>
              {mode !== 'plain' && <Text className='gg-text'>{lt.judgement}</Text>}
              {mode !== 'orig' && it?.j && <Text className='gg-judge-plain'>{it.j}</Text>}
            </View>
          )}

          {lt.sections && (
            <View className='card'>
              <Text className='gg-h'>六项断辞</Text>
              {SECTION_NAMES.map((name) => {
                const open = openSection === name
                return (
                  <View key={name} className='gg-acc'>
                    <Button className='gg-acc-head' aria-expanded={open} onClick={() => setOpenSection(open ? '' : name)}>
                      <Text className='gg-acc-name'>{name}</Text>
                      <Text className='gg-acc-hint'>{SECTION_HINT[name]}</Text>
                      <Text className={`gg-acc-chev${open ? ' gg-acc-chev-open' : ''}`}>⌄</Text>
                    </Button>
                    {open && (
                      <View className='gg-acc-body'>
                        <Verse original={lt.sections[name]} plain={it?.x?.[name]} mode={mode} />
                      </View>
                    )}
                  </View>
                )
              })}
            </View>
          )}

          <View className='card'>
            <Text className='gg-h'>大运</Text>
            <Text className='muted'>约 {result.dayun.start_age} 岁起运 · {result.dayun.forward ? '顺行' : '逆行'} · 每步十年</Text>
            <View className='gg-dayun'>
              {result.dayun.cycles.map((c) => (
                <View key={c.pillar + c.year_start} className={`gg-cycle${c.current ? ' gg-cycle-current' : ''}`}>
                  {c.current && <Text className='gg-cycle-badge'>当前</Text>}
                  <Text className='gg-cycle-pillar'>{c.pillar}</Text>
                  <Text className='gg-cycle-god'>{c.ten_god}</Text>
                  <Text className='gg-cycle-age'>{Math.floor(c.age_start)}–{Math.floor(c.age_end)}岁</Text>
                  <Text className='gg-cycle-year'>{c.year_start}–{c.year_end}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className='gg-grid'>
            <View className='card gg-cell'>
              <Text className='gg-cell-title'>喜用五行</Text>
              <Text className='gg-cell-text'>日主{result.elements.day_master}{result.elements.day_element}{result.elements.strength}，喜{result.elements.favorable.join('、')}，忌{result.elements.unfavorable.join('、')}。</Text>
            </View>
            <View className='card gg-cell'>
              <Text className='gg-cell-title'>五行分布</Text>
              <Text className='gg-cell-text'>{Object.entries(result.elements.counts).map(([e, n]) => `${e} ${n}`).join(' · ')}</Text>
            </View>
            <View className='card gg-cell'>
              <Text className='gg-cell-title'>婚姻要点</Text>
              <Text className='gg-cell-text'>{(it?.x?.['婚姻'] || []).slice(0, 2).join('') || lt.sections?.['婚姻'] || '缺失'}</Text>
            </View>
            <View className='card gg-cell'>
              <Text className='gg-cell-title'>子息要点</Text>
              <Text className='gg-cell-text'>{(it?.x?.['子息'] || []).slice(0, 2).join('') || lt.sections?.['子息'] || '缺失'}</Text>
            </View>
          </View>

          <Text className='foot-note'>传统命理条文与白话解读 · 仅供文化参考{'\n'}人生大事请以现实判断为准</Text>
        </View>
      )}
    </View>
  )
}
