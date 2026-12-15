// @ts-nocheck
import React, { useEffect, useState } from 'react'
import { Button, Input, Switch, Text, View } from '@tarojs/components'
import { calculateZiwei } from '../../services/ziwei'
import './index.css'

// 十二宫在 4×4 方盘中的位置（行, 列），中央 2×2 为命主信息
const CELL_POS = {
  5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4],
  4: [2, 1], 9: [2, 4],
  3: [3, 1], 10: [3, 4],
  2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4],
}
const PALACE_HINT = {
  命宫: '格局与性情', 兄弟: '手足与合伙', 夫妻: '感情与配偶', 子女: '子女与晚辈',
  财帛: '赚钱与理财', 疾厄: '体质与健康', 迁移: '外出与变动', 交友: '朋友与下属',
  官禄: '事业与工作', 田宅: '房产与家庭', 福德: '精神与福分', 父母: '长辈与文书',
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

function StarName({ star, major }) {
  return (
    <Text className={major ? 'zw-major' : undefined}>
      {star.name}
      {major && <Text className='zw-bright'>{star.brightness}</Text>}
      {star.sihua && <Text className={`zw-sihua${star.sihua === '忌' ? ' zw-sihua-ji' : ''}`}>化{star.sihua}</Text>}
    </Text>
  )
}

export default function ZiweiPage() {
  const [form, setForm] = useState({ gender: 'male', calendar: 'solar', birth_date: '2000-01-01', birth_time: '08:00', is_leap_month: false })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState('命宫')
  const [openPalace, setOpenPalace] = useState('')

  useEffect(() => {
    if (result && typeof document !== 'undefined') {
      const el = document.getElementById('zw-result')
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [result])

  function submit() {
    setBusy(true)
    try {
      setError('')
      const r = calculateZiwei(form)
      setSelected('命宫')
      setOpenPalace('')
      setResult(r)
    } catch (e) {
      setResult(null)
      setError((e.message || '排盘失败') + '。请检查日期与时间格式后重试。')
    } finally {
      setBusy(false)
    }
  }

  const sel = result?.palaces.find((p) => p.name === selected)
  const lunar = result?.lunar_date

  return (
    <View className='page'>
      <View className='hero'>
        <Text className='hero-seal'>紫微斗数 · 三合派</Text>
        <Text className='hero-title'>十二宫</Text>
        <Text className='hero-sub'>十四主星 · 生年四化 · 大限流转</Text>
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
          <Button className='primary-btn' disabled={busy} onClick={submit}>{busy ? '排盘中…' : '排命盘'}</Button>
        </View>
      </View>

      {!result && (
        <View className='card zw-empty'>
          <Text className='zw-empty-glyph'>紫</Text>
          <Text className='muted'>填好出生时间点「排命盘」，这里会出现你的十二宫命盘、十四主星、四化与逐宫白话解读。出生信息只在你的设备上计算，不会上传。</Text>
        </View>
      )}

      {result && (
        <View id='zw-result' className='zw-result'>
          <View className='card zw-plate-card'>
            <View className='zw-plate-head'>
              <Text className='zw-eyebrow'>{result.year_ganzhi}年 · {result.bureau}</Text>
              <Text className='zw-title'>命宫{result.ming_ganzhi}</Text>
              <Text className='zw-meta'>
                公历 {result.solar_date} · 农历{lunar.year}年{lunar.is_leap ? '闰' : ''}{lunar.month}月{lunar.day}日
                {lunar.leap_note ? `（${lunar.leap_note}）` : ''} · {result.birth_time} {result.hour_branch}时
                {result.late_zi ? '（晚子时按次日）' : ''} · {result.gender === 'male' ? '男命' : '女命'}
              </Text>
            </View>

            <View className='zw-grid' role='group' aria-label='十二宫命盘，点选宫位查看详解'>
              {result.palaces.map((p) => {
                const [row, col] = CELL_POS[p.branch_index]
                return (
                  <Button
                    key={p.name}
                    className={`zw-cell${p.is_ming ? ' zw-cell-ming' : ''}${selected === p.name ? ' zw-cell-on' : ''}`}
                    style={{ gridRow: row, gridColumn: col }}
                    aria-pressed={selected === p.name}
                    aria-label={`${p.name}，${p.ganzhi}，主星${p.major_stars.map((s) => s.name).join('、') || '无'}，大限${p.decade.age_start}到${p.decade.age_end}岁`}
                    onClick={() => setSelected(p.name)}
                  >
                    <View className='zw-cell-top'>
                      <Text className='zw-cell-name'>{p.name}</Text>
                      {p.is_shen && <Text className='zw-badge'>身</Text>}
                      {p.decade.current && <Text className='zw-badge zw-badge-ghost'>大限</Text>}
                    </View>
                    {p.major_stars.length
                      ? p.major_stars.map((s) => <StarName key={s.name} star={s} major />)
                      : <Text className='zw-empty-major'>无主星</Text>}
                    {p.minor_stars.length > 0 && (
                      <Text className='zw-minors'>
                        {p.minor_stars.map((s, i) => (
                          <Text key={s.name} className='zw-minor'>{i > 0 ? ' ' : ''}{s.name}{s.sihua ? <Text className={`zw-sihua${s.sihua === '忌' ? ' zw-sihua-ji' : ''}`}>化{s.sihua}</Text> : null}</Text>
                        ))}
                      </Text>
                    )}
                    <View className='zw-cell-foot'>
                      <Text className='zw-ganzhi'>{p.ganzhi}</Text>
                      <Text className={`zw-decade${p.decade.current ? ' zw-decade-now' : ''}`}>{p.decade.age_start}–{p.decade.age_end}岁</Text>
                    </View>
                  </Button>
                )
              })}
              <View className='zw-center'>
                <Text className='zw-center-bureau'>{result.bureau}</Text>
                <Text className='zw-center-line'>命主 <b>{result.soul_star}</b> · 身主 <b>{result.body_star}</b></Text>
                <Text className='zw-center-line'>身宫在{result.shen_palace}（{result.shen_branch}）· 紫微在{result.ziwei_branch}</Text>
                <Text className='zw-center-line'>
                  {result.current_decade
                    ? <>当前大限 <b>{result.current_decade.palace}</b> {result.current_decade.age_start}–{result.current_decade.age_end}岁</>
                    : <>尚未起限 · {result.bureau_number}岁起大限</>}
                </Text>
                <Text className='zw-center-line'>四柱 {result.pillars.year} {result.pillars.month} {result.pillars.day} {result.pillars.hour}</Text>
              </View>
            </View>
            <Text className='zw-hint'>点选任意宫位，下方查看该宫详解</Text>
          </View>

          {sel && (
            <View className='card'>
              <View className='zw-detail-head'>
                <Text className='zw-detail-name'>{sel.name}</Text>
                <Text className='zw-detail-meta'>
                  {sel.ganzhi} · 大限 {sel.decade.age_start}–{sel.decade.age_end} 虚岁
                  {sel.decade.current ? '（当前大限）' : ''}{sel.is_shen ? ' · 身宫' : ''}
                </Text>
              </View>
              <Text className='zw-stars-line'>
                主星：{sel.major_stars.length ? sel.major_stars.map((s) => `${s.name}${s.brightness}${s.sihua ? '化' + s.sihua : ''}`).join('、') : `无（借对宫${sel.opposite_name}）`}
                {sel.minor_stars.length ? `　辅星：${sel.minor_stars.map((s) => s.name + (s.sihua ? '化' + s.sihua : '')).join('、')}` : ''}
              </Text>
              <Text className='zw-text'>{sel.interpretation}</Text>
            </View>
          )}

          <View className='card'>
            <Text className='zw-h'>命格总评</Text>
            <Text className='zw-text'>{result.summary}</Text>
            {result.current_decade && (
              <Text className='zw-text' style={{ marginTop: 12 }}>{result.current_decade.interpretation}</Text>
            )}
          </View>

          <View className='card'>
            <Text className='zw-h'>生年四化</Text>
            {result.sihua.map((s) => (
              <View key={s.type} className='zw-sihua-row'>
                <Text className={`zw-sihua-tag${s.type === '忌' ? ' zw-sihua-tag-ji' : ''}`}>{s.type}</Text>
                <View className='zw-sihua-body'>
                  <Text className='zw-sihua-title'>{s.star}化{s.type} · 入{s.palace}（{s.branch}）</Text>
                  <Text className='zw-sihua-text'>{s.interpretation}</Text>
                </View>
              </View>
            ))}
          </View>

          <View className='card'>
            <Text className='zw-h'>十二宫逐宫解读</Text>
            {result.palaces.map((p) => {
              const open = openPalace === p.name
              return (
                <View key={p.name} className='zw-acc'>
                  <Button className='zw-acc-head' aria-expanded={open} onClick={() => { setOpenPalace(open ? '' : p.name); setSelected(p.name) }}>
                    <Text className='zw-acc-name'>{p.name}</Text>
                    <Text className='zw-acc-hint'>
                      {PALACE_HINT[p.name]} · {p.major_stars.map((s) => s.name).join('、') || '无主星'}
                    </Text>
                    <Text className={`zw-acc-chev${open ? ' zw-acc-chev-open' : ''}`}>⌄</Text>
                  </Button>
                  {open && (
                    <View className='zw-acc-body'>
                      <Text className='zw-text'>{p.interpretation}</Text>
                    </View>
                  )}
                </View>
              )
            })}
          </View>

          <View className='card'>
            <Text className='zw-h'>排盘口径</Text>
            <Text className='zw-notes'>{result.notes.join('\n')}</Text>
          </View>

          <Text className='foot-note'>传统命理条文与白话解读 · 仅供文化参考{'\n'}人生大事请以现实判断为准</Text>
        </View>
      )}
    </View>
  )
}
