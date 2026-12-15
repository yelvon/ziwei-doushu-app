// @ts-nocheck
import Taro from '@tarojs/taro'

const API_BASE =
  (typeof process !== 'undefined' && process.env && process.env.TARO_APP_API_BASE) ||
  'http://localhost:8000'

export async function createChart(birth) {
  const response = await Taro.request({
    url: `${API_BASE}/api/v1/charts`,
    method: 'POST',
    data: birth,
  })
  return response.data
}

export async function createReport(birth, style = 'balanced') {
  const response = await Taro.request({
    url: `${API_BASE}/api/v1/reports`,
    method: 'POST',
    data: { birth, style },
  })
  return response.data
}

export async function getReport(reportId) {
  const response = await Taro.request({
    url: `${API_BASE}/api/v1/reports/${reportId}`,
    method: 'GET',
  })
  return response.data
}
