// @ts-nocheck
import React from 'react'
import { Text, View } from '@tarojs/components'

export function ChartGrid({ chart }) {
  return (
    <View>
      <View className='card'>
        <Text className='title'>命宫：{chart.life_palace}</Text>
        <Text>身宫：{chart.body_palace}</Text>
      </View>
      {chart.palaces.map((palace) => (
        <View className='card' key={palace.name}>
          <Text className='title'>{palace.name}（{palace.branch}）</Text>
          {palace.stars.map((star) => (
            <Text key={`${palace.name}-${star.name}`}>
              {star.name}{star.transformation ? ` ${star.transformation}` : ''}　
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
}
