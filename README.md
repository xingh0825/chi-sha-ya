# 传媒港吃什么 · chi-sha-ya

专为上海徐汇区**西岸传媒港**打工人打造的纯前端午饭决策小工具，无需后端，构建后可直接部署在 Cloudflare Workers、Vercel 或 GitHub Pages。

## 核心功能

- **极简界面与折叠面板**：主卡片聚焦「聚餐人数」与老虎机抽签；「今日拉黑」「天气播报与手动切换」「偏好与记录」及微信群文案预览默认收起，鼠标悬停即可展开（移动端与键盘也支持点击切换）。
- **实时天气与气象播报**：自动调用 Open-Meteo 获取上海徐汇区（31.167, 121.458）的温度、降水、风速与天气代码；接口超时或失败时支持手动切换「晴 / 雨 / 大风 / 暴晒」。
- **12 家精选备选**：仅保留用户指定的 12 家餐厅（`成梅炒鸡`、`黑猪小炒`、`阿喵说香锅`、`阿喵说烤鱼（需预约）`、`Chilis` 为 4 人及以上；`兰州拉面`、`麦当劳`、`猪脚饭`、`喜家德饺子`、`大米先生`、`陕西面皮`、`藕巷` 为任意人数）。
- **加权随机与老虎机动画**：雨天/高温/低温/大风时提升室内店权重；通过 `localStorage` 记忆近 3 天抽中记录并自动降权；约 1.5 秒减速滚动动画 + 轻量撒花 + 第 3 次反悔彩蛋。
- **一键甩锅文案**：结果支持一键复制带天气、人数和推荐理由的微信群召集文案。

## 本地开发与构建

```bash
npm install
npm run dev            # 启动本地开发服务
npm run build          # TypeScript 类型检查 + 生成静态构建产物 dist/
npm run preview        # 本地预览 dist/ 构建结果
npm run preview:worker # 使用 Wrangler 本地模拟 Cloudflare Workers 预览
```

## 自定义餐厅数据

所有餐厅信息均存放在 `src/data/restaurants.json`，直接增删改数组项即可生效：

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :---: | :--- |
| `id` | `string` | 是 | 唯一标识 |
| `name` | `string` | 是 | 店名 |
| `category` | `string` | 是 | 菜系 |
| `minPeople` / `maxPeople` | `number` | 是 | 适合人数区间 |
| `indoor` | `boolean` | 是 | 是否室内/地下连廊直达 |
| `walkMinutes` | `number` | 是 | 步行分钟数 |
| `tags` | `string[]` | 是 | 特色标签数组 |
| `weight` | `number` | 是 | 基础权重（建议默认 `10`） |
| `location` | `string` | 否 | 具体楼栋/楼层提示 |
| `reason` | `string` | 否 | 自定义推荐理由 |

## 部署

### Cloudflare Workers（推荐）

项目根目录已配置 `wrangler.jsonc`（Workers Static Assets，托管 `./dist` 并开启 SPA 路由兜底）：

1. **Cloudflare Dashboard 自动部署（Workers Builds）**：
   - 连接 GitHub 仓库 `xingh0825/chi-sha-ya`，构建命令填 `npm run build`，部署命令填 `npx wrangler deploy`。
2. **本地 CLI 一键部署**：
   ```bash
   npx wrangler login
   npm run deploy
   ```

### Vercel / GitHub Pages

项目已在 `vite.config.ts` 配置 `base: './'`，可直接兼容根路径与子路径部署。
