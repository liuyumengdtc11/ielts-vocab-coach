# IELTS 30 天背词软件

这是一个适合发布到 Vercel、Netlify 或 GitHub Pages 的静态网页应用。学习进度会保存在每个使用者自己的浏览器里，不需要账号、服务器或数据库。

## 发布

这个文件夹可以直接上传到 GitHub，然后在 Vercel 里导入仓库部署。部署后别人打开网址就能使用。

本版本不依赖 `server.js` 或本机 Apple `say`，发音使用浏览器自带英文语音。

## 功能

- 每日新词目标默认 120 个。
- 每日总量上限默认 180 个，包含新词、旧词和记不清的词。
- 复习按照 1、2、4、7、15、30 天间隔安排。
- “不记得”和“记不清”的词会优先回到次日或当日队列。
- 每个词支持音标显示和点击发音，发音使用浏览器自带英文语音。
- 支持按章节复习，例如只进入“Chapter 1 自然地理”复习本章词。
- 已从 PDF OCR 生成 `vocab-data.js`，当前包含 22 个章节、3600 个词条。
- 左侧竖向导航，适合电脑横屏使用。
- 支持莫兰迪、黑白、雾粉、雾蓝、鼠尾草和自定义配色。
- 支持导入 CSV、JSON 或 OCR 文本。
- 支持导出完整进度备份。

## 词库导入格式

推荐 CSV：

```csv
chapter,word,ipa,pos,meaning,example
Chapter 1 自然地理,situation,/ˌsɪtʃuˈeɪʃən/,n.,情况；处境；形势,Due to poor management, they finally got into a difficult financial situation.
```

也可以在“词库”页粘贴 OCR 文本，应用会尝试识别类似下面的结构：

```text
Chapter 1 自然地理
situation /ˌsɪtʃuˈeɪʃən/
n. 情况；处境；形势
```

## 关于这本 PDF

这本 `雅思词汇真经(2).pdf` 是扫描版，没有可复制文字层。当前词库是通过本地 OCR 从扫描页提取后生成的，文件为 `vocab-data.js`。如果后续发现某个词条 OCR 识别有误，可以在词库文件里修正，软件会自动读取更新后的内容。
