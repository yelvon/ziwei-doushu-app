// @ts-nocheck
import React, { useEffect, useState } from 'react'
import { Button, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { getReport } from '../../services/api'

const sectionLabels = {
  personality: '性格与命宫',
  career: '事业发展',
  wealth: '财帛资源',
  annual: '流年重点',
}

export default function ReportPage() {
  const router = useRouter()
  const [report, setReport] = useState(null)

  useEffect(() => {
    const reportId = router.params.id
    if (!reportId) return
    getReport(reportId)
      .then(setReport)
      .catch(() => Taro.showToast({ title: '报告加载失败', icon: 'none' }))
  }, [router.params.id])

  if (!report) {
    return <View className='page'><Text>正在生成报告...</Text></View>
  }

  return (
    <View className='page'>
      <View className='card'>
        <Text className='title'>紫微斗数深度报告</Text>
        <Text className='muted'>规则版本：{report.rules_version} / Prompt：{report.prompt_version}</Text>
      </View>
      {Object.entries(report.sections).map(([scope, content]) => (
        <View className='card' key={scope}>
          <Text className='title'>{sectionLabels[scope] || scope}</Text>
          <Text>{content}</Text>
        </View>
      ))}
      <View className='card'>
        <Text className='muted'>{report.disclaimer}</Text>
      </View>
      <Button onClick={() => Taro.navigateTo({ url: `/pages/chart/index?id=${report.id}` })}>查看命盘</Button>
    </View>
  )
}
