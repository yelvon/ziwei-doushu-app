// @ts-nocheck
import React from 'react'
import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

export default function InputPage() {
  return (
    <View className='page'>
      <View className='hero'>
        <Text className='hero-seal'>东方命理 · 传统条文</Text>
        <Text className='hero-title'>观命</Text>
        <Text className='hero-sub'>鬼谷子两头钳 · 紫微斗数 · 子平八字 · 称骨</Text>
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

      <Button className='entry' onClick={() => Taro.navigateTo({ url: '/pages/ziwei/index' })}>
        <View className='entry-row'>
          <Text className='entry-glyph'>紫</Text>
          <View className='entry-main'>
            <Text className='entry-name'>紫微斗数</Text>
            <Text className='entry-desc'>十二宫命盘：十四主星、生年四化与大限，逐宫白话解读，本地即时排盘。</Text>
          </View>
          <Text className='entry-arrow'>›</Text>
        </View>
      </Button>

      <Button className='entry' onClick={() => Taro.navigateTo({ url: '/pages/bazi/index' })}>
        <View className='entry-row'>
          <Text className='entry-glyph'>字</Text>
          <View className='entry-main'>
            <Text className='entry-name'>子平八字</Text>
            <Text className='entry-desc'>四柱命盘：五行十神、格局喜忌、大运流年，逐项白话解读，本地即时排盘。</Text>
          </View>
          <Text className='entry-arrow'>›</Text>
        </View>
      </Button>

      <Button className='entry' onClick={() => Taro.navigateTo({ url: '/pages/chenggu/index' })}>
        <View className='entry-row'>
          <Text className='entry-glyph'>衡</Text>
          <View className='entry-main'>
            <Text className='entry-name'>称骨算命</Text>
            <Text className='entry-desc'>袁天罡称骨歌：年月日时四项骨重合看几两几钱，逐句白话解读，本地即时推算。</Text>
          </View>
          <Text className='entry-arrow'>›</Text>
        </View>
      </Button>

      <Text className='foot-note'>传统命理条文解读 · 仅供文化参考</Text>
    </View>
  )
}
