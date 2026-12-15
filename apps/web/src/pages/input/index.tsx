// @ts-nocheck
import React, { useState } from 'react'
import { Button, Input, Picker, Switch, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { createReport } from '../../services/api'

const genders = ['male', 'female']
const calendars = ['solar', 'lunar']

export default function InputPage() {
  const [birth, setBirth] = useState({
    gender: 'male',
    calendar: 'solar',
    birth_date: '1990-05-17',
    birth_time: '08:30',
    timezone: 'Asia/Shanghai',
    use_true_solar_time: false,
  })
  const [loading, setLoading] = useState(false)

  async function submit() {
    setLoading(true)
    try {
      const report = await createReport(birth, 'deep')
      await Taro.navigateTo({ url: `/pages/report/index?id=${report.id}` })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className='page'>
      <View className='card'>
        <Text className='title'>紫微斗数深度报告</Text>
        <Text className='muted'>输入出生信息后生成命盘、规则证据和智能解读。</Text>
      </View>

      <View className='card'>
        <Input placeholder='姓名，可选' onInput={(event) => setBirth({ ...birth, name: event.detail.value })} />
        <Picker mode='selector' range={genders} onChange={(event) => setBirth({ ...birth, gender: genders[Number(event.detail.value)] })}>
          <Text>性别：{birth.gender === 'male' ? '男' : '女'}</Text>
        </Picker>
        <Picker mode='selector' range={calendars} onChange={(event) => setBirth({ ...birth, calendar: calendars[Number(event.detail.value)] })}>
          <Text>历法：{birth.calendar === 'solar' ? '公历' : '农历'}</Text>
        </Picker>
        <Input value={birth.birth_date} placeholder='出生日期 YYYY-MM-DD' onInput={(event) => setBirth({ ...birth, birth_date: event.detail.value })} />
        <Input value={birth.birth_time} placeholder='出生时间 HH:mm' onInput={(event) => setBirth({ ...birth, birth_time: event.detail.value })} />
        <Input placeholder='出生地，可选' onInput={(event) => setBirth({ ...birth, birth_place: event.detail.value })} />
        <View>
          <Text>使用真太阳时</Text>
          <Switch checked={birth.use_true_solar_time} onChange={(event) => setBirth({ ...birth, use_true_solar_time: event.detail.value })} />
        </View>
      </View>

      <Button loading={loading} type='primary' onClick={submit}>生成报告</Button>
      <Button style={{ marginTop: 12 }} onClick={() => Taro.navigateTo({ url: '/pages/guiguzi/index' })}>鬼谷子两头钳推算</Button>
    </View>
  )
}
