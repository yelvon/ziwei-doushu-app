// @ts-nocheck
import React, { useState } from 'react'
import { Button, Input, Switch, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { createReport } from '../../services/api'

function Seg({ value, options, onChange, label }) {
  return (
    <View className='seg' role='radiogroup' aria-label={label}>
      {options.map(([v, text]) => (
        <Button key={v} className={`seg-btn${value === v ? ' seg-btn-on' : ''}`} aria-checked={value === v} onClick={() => onChange(v)}>{text}</Button>
      ))}
    </View>
  )
}

export default function InputPage() {
  const [birth, setBirth] = useState({
    gender: 'male', calendar: 'solar', birth_date: '2000-01-01', birth_time: '08:00',
    timezone: 'Asia/Shanghai', use_true_solar_time: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)

  async function submit() {
    setLoading(true)
    setError('')
    try {
      const report = await createReport(birth, 'deep')
      await Taro.navigateTo({ url: `/pages/report/index?id=${report.id}` })
    } catch (e) {
      setError('报告生成失败，紫微斗数服务暂时不可用。可以先试试鬼谷子两头钳，纯本地推算。')
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className='page'>
      <View className='hero'>
        <Text className='hero-seal'>东方命理 · 传统条文</Text>
        <Text className='hero-title'>观命</Text>
        <Text className='hero-sub'>紫微斗数 · 鬼谷子两头钳</Text>
        <View className='hero-rule' />
      </View>

      <Button className='entry' onClick={() => Taro.navigateTo({ url: '/pages/guiguzi/index' })}>
        <View className='entry-row'>
          <Text className='entry-glyph'>钳</Text>
          <View className='entry-main'>
            <Text className='entry-name'>鬼谷子两头钳</Text>
            <Text className='entry-desc'>一人一诗定命格：一百目格诗、六项断辞，逐句白话解读，本地即时推算。</Text>
          </View>
          <Text className='entry-arrow'>›</Text>
        </View>
      </Button>

      <Button className='entry' aria-expanded={showForm} onClick={() => setShowForm(!showForm)}>
        <View className='entry-row'>
          <Text className='entry-glyph'>紫</Text>
          <View className='entry-main'>
            <Text className='entry-name'>紫微斗数</Text>
            <Text className='entry-desc'>十二宫命盘与深度报告：主星、四化与规则证据，一次看清人生格局。</Text>
          </View>
          <Text className='entry-arrow'>{showForm ? '⌄' : '›'}</Text>
        </View>
      </Button>

      {showForm && (
        <View className='card'>
          <Text className='field-label'>姓名（可选）</Text>
          <Input className='text-input' placeholder='如 张三…' aria-label='姓名，可选' onInput={(e) => setBirth({ ...birth, name: e.detail.value })} />
          <Text className='field-label'>性别</Text>
          <Seg label='性别' value={birth.gender} options={[['male', '男命'], ['female', '女命']]} onChange={(v) => setBirth({ ...birth, gender: v })} />
          <Text className='field-label'>历法</Text>
          <Seg label='历法' value={birth.calendar} options={[['solar', '公历'], ['lunar', '农历']]} onChange={(v) => setBirth({ ...birth, calendar: v })} />
          <Text className='field-label'>出生日期</Text>
          <Input className='text-input' value={birth.birth_date} placeholder='如 2000-01-01…' aria-label='出生日期，年-月-日' onInput={(e) => setBirth({ ...birth, birth_date: e.detail.value })} />
          <Text className='field-label'>出生时间（24 小时制）</Text>
          <Input className='text-input' value={birth.birth_time} placeholder='如 08:00…' aria-label='出生时间，时:分' onInput={(e) => setBirth({ ...birth, birth_time: e.detail.value })} />
          <Text className='field-label'>出生地（可选）</Text>
          <Input className='text-input' placeholder='如 深圳…' aria-label='出生地，可选' onInput={(e) => setBirth({ ...birth, birth_place: e.detail.value })} />
          <View className='switch-row'>
            <Text className='field-label'>使用真太阳时</Text>
            <Switch checked={birth.use_true_solar_time} color='#d9b45b' aria-label='使用真太阳时' onChange={(e) => setBirth({ ...birth, use_true_solar_time: e.detail.value })} />
          </View>
          {error ? <Text className='form-error' aria-live='polite'>{error}</Text> : null}
          <View className='sticky-cta'>
            <Button className='primary-btn' disabled={loading} onClick={submit}>{loading ? '生成中…' : '生成报告'}</Button>
          </View>
        </View>
      )}

      <Text className='foot-note'>传统命理条文解读 · 仅供文化参考</Text>
    </View>
  )
}
