// @ts-nocheck
import React, { useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { ChartGrid } from '../../components/ChartGrid'
import { getReport } from '../../services/api'

export default function ChartPage() {
  const router = useRouter()
  const [chart, setChart] = useState(null)

  useEffect(() => {
    const reportId = router.params.id
    if (!reportId) return
    getReport(reportId)
      .then((report) => setChart(report.input_snapshot))
      .catch(() => Taro.showToast({ title: '命盘加载失败', icon: 'none' }))
  }, [router.params.id])

  return (
    <View className='page'>
      {chart ? <ChartGrid chart={chart} /> : <Text>正在加载命盘...</Text>}
    </View>
  )
}
