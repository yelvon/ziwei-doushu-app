// @ts-nocheck
import React, { useState } from 'react'
import { Button, Input, Picker, Switch, Text, View } from '@tarojs/components'
import { calculateGuiguzi } from '../../services/guiguzi'
import './index.css'

const genders = ['male', 'female']
const calendars = ['solar', 'lunar']
const SECTION_NAMES = ['基业', '兄弟', '行藏', '婚姻', '子息', '收成']
const PILLAR_NAMES = [
  ['year', '年柱'],
  ['month', '月柱'],
  ['day', '日柱'],
  ['hour', '时柱'],
]

export default function GuiguziPage() {
  const [form, setForm] = useState({
    gender: 'female',
    calendar: 'lunar',
    birth_date: '1994-04-15',
    birth_time: '11:30',
    is_leap_month: false,
  })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  function submit() {
    try {
      setError('')
      setResult(calculateGuiguzi(form))
    } catch (e) {
      setResult(null)
      setError(e.message || '推算失败，请检查输入')
    }
  }

  const lt = result?.liangtouqian

  return (
    <View className='gg-page'>
      <View className='gg-card'>
        <Text className='gg-eyebrow'>鬼谷子 · 两头钳</Text>
        <Text className='gg-title'>一人一诗定命格</Text>
        <Text className='gg-sub'>年干 + 时干锁定一百目，时支定条文</Text>
      </View>

      <View className='gg-card'>
        <Picker mode='selector' range={genders} onChange={(e) => setForm({ ...form, gender: genders[Number(e.detail.value)] })}>
          <Text className='gg-field'>性别：{form.gender === 'male' ? '男' : '女'}</Text>
        </Picker>
        <Picker mode='selector' range={calendars} onChange={(e) => setForm({ ...form, calendar: calendars[Number(e.detail.value)] })}>
          <Text className='gg-field'>历法：{form.calendar === 'solar' ? '公历' : '农历'}</Text>
        </Picker>
        <Input className='gg-input' value={form.birth_date} placeholder='出生日期 YYYY-MM-DD' onInput={(e) => setForm({ ...form, birth_date: e.detail.value })} />
        <Input className='gg-input' value={form.birth_time} placeholder='出生时间 HH:mm' onInput={(e) => setForm({ ...form, birth_time: e.detail.value })} />
        {form.calendar === 'lunar' && (
          <View className='gg-field'>
            <Text>闰月出生</Text>
            <Switch checked={form.is_leap_month} onChange={(e) => setForm({ ...form, is_leap_month: e.detail.value })} />
          </View>
        )}
        {error ? <Text className='gg-error'>{error}</Text> : null}
      </View>

      <Button type='primary' onClick={submit}>推算命格</Button>

      {result && (
        <View className='gg-card' style={{ marginTop: 18 }}>
          <Text className='gg-eyebrow'>鬼谷子 · 两头钳</Text>
          <Text className='gg-title'>{lt.ge_name || '条文待补'}</Text>
          <Text className='gg-sub'>
            {lt.key} · 第{lt.index}数{lt.hexagram ? ` · ${lt.hexagram}卦` : ''}
            {lt.hour ? ` · ${lt.hour.title}` : ''}
          </Text>
          <Text className='gg-sub'>
            公历{result.solar_date} · 农历{result.lunar_date.year}年{result.lunar_date.is_leap ? '闰' : ''}{result.lunar_date.month}月{result.lunar_date.day}日 · {result.birth_time} · {result.gender === 'male' ? '男命' : '女命'}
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

          {lt.poem && (
            <View className='gg-poem'>
              {lt.poem.split('\n').map((line, i) => (
                <Text key={i} className='gg-poem-line'>{line}</Text>
              ))}
              {lt.shuyun ? <Text className='gg-sub'>述云：{lt.shuyun}</Text> : null}
            </View>
          )}
          {lt.hour && (
            <Text className='gg-hour'>{lt.hour.pillar}时 · {lt.hour.title}：{lt.hour.note}</Text>
          )}
          {lt.data_missing && <Text className='gg-error'>该目条文数据缺失，未编造诗文。</Text>}

          {lt.judgement && (
            <View>
              <Text className='gg-h'>判断</Text>
              <Text className='gg-text'>{lt.judgement}</Text>
            </View>
          )}

          {lt.sections && (
            <View>
              <Text className='gg-h'>六项断辞</Text>
              {SECTION_NAMES.map((name) => (
                <View key={name}>
                  <Text className='gg-text'><Text style={{ fontWeight: 700 }}>{name}</Text>：{lt.sections[name] || '缺失'}</Text>
                </View>
              ))}
            </View>
          )}

          <Text className='gg-h'>大运（约{result.dayun.start_age}岁起运，{result.dayun.forward ? '顺行' : '逆行'}）</Text>
          {result.dayun.cycles.map((c) => (
            <Text key={c.pillar + c.year_start} className={`gg-cycle${c.current ? ' gg-cycle-current' : ''}`}>
              {c.pillar} {c.ten_god} · 约{Math.floor(c.age_start)}–{Math.floor(c.age_end)}岁 · {c.year_start}–{c.year_end}年{c.current ? ' · 当前' : ''}
            </Text>
          ))}

          <View className='gg-grid'>
            <View className='gg-cell'>
              <Text className='gg-cell-title'>喜用（简版）</Text>
              <Text className='gg-cell-text'>日主{result.elements.day_master}{result.elements.day_element}{result.elements.strength}，喜{result.elements.favorable.join('、')}，忌{result.elements.unfavorable.join('、')}</Text>
            </View>
            <View className='gg-cell'>
              <Text className='gg-cell-title'>五行</Text>
              <Text className='gg-cell-text'>{Object.entries(result.elements.counts).map(([e, n]) => `${e}${n}`).join(' · ')}</Text>
            </View>
            <View className='gg-cell'>
              <Text className='gg-cell-title'>婚姻</Text>
              <Text className='gg-cell-text'>{lt.sections?.['婚姻'] || '缺失'}</Text>
            </View>
            <View className='gg-cell'>
              <Text className='gg-cell-title'>子息</Text>
              <Text className='gg-cell-text'>{lt.sections?.['子息'] || '缺失'}</Text>
            </View>
          </View>

          <Text className='gg-foot'>传统命理条文解读 · 仅供参考</Text>
        </View>
      )}
    </View>
  )
}
