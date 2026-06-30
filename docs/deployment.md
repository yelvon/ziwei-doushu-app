# 部署说明

## Backend

```bash
cd apps/api
uvicorn ziwei_api.main:app --host 0.0.0.0 --port 8000
```

生产环境建议：

- 使用 PostgreSQL 保存报告和用户记录，当前 `.local/reports` 仅适合本地 MVP。
- 使用对象存储保存 PDF 或分享图。
- 通过环境变量配置 OpenAI-compatible provider。

## Frontend H5

```bash
cd apps/web
npm install
TARO_APP_API_BASE=https://api.example.com npm run build:h5
```

## WeChat Mini Program

```bash
cd apps/web
npm run build:weapp
```

小程序上线前需要补齐：

- 微信登录和用户标识。
- 合法域名配置。
- 分享入口。
- 如有付费报告，接入微信支付和订单状态回调。
