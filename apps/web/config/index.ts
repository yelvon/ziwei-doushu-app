import { defineConfig } from '@tarojs/cli'

export default defineConfig({
  projectName: 'ziwei-doushu-app',
  date: '2026-06-30',
  designWidth: 750,
  deviceRatio: {
    640: 2.34 / 2,
    750: 1,
    828: 1.81 / 2,
  },
  sourceRoot: 'src',
  outputRoot: 'dist',
  defineConstants: {
    'process.env.TARO_APP_API_BASE': JSON.stringify(process.env.TARO_APP_API_BASE || ''),
  },
  plugins: [],
  framework: 'react',
  compiler: 'webpack5',
  mini: {},
  h5: {
    publicPath: '/',
    staticDirectory: 'static',
    // 本项目 CSS 按真实 CSS px 编写（移动端 375 宽设计），
    // 关闭 px→rem 转换，避免按 750 设计稿换算后整体缩半、左右大留白。
    postcss: {
      pxtransform: {
        enable: false,
      },
    },
  },
})
