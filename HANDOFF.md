# The Scenic Route — Katherine at 25

## 当前版本

- GitHub Pages 已公开上线，发布来源为 `main` 分支根目录。[生日网页](https://xiaoran9045.github.io/the-scenic-route/)
- 正式上线的网页版本为 `365667accc748e39f529760c7eeeb3520d917d07`，十个静态文件已与线上和本地版本核对。续作从仓库当前的 `main` 开始。[上线版本记录](https://github.com/xiaoran9045/the-scenic-route/commit/365667accc748e39f529760c7eeeb3520d917d07)
- 仓库根目录包含可编辑的网页和这份交接。包含插画提示、项目规则及打包脚本的本地交接包也可以向 Ran 获取。[GitHub 仓库](https://github.com/xiaoran9045/the-scenic-route)

## 换电脑后从哪里开始

1. 克隆仓库，在克隆出的 `the-scenic-route/` 目录里打开本文件和 `index.html`。网页是原生 HTML、CSS 和 JavaScript，可以直接用浏览器打开。

   ```bash
   git clone https://github.com/xiaoran9045/the-scenic-route.git
   cd the-scenic-route
   ```

2. 想用本地 HTTP 验证交互时，从仓库根目录启动静态服务器，然后打开 `http://127.0.0.1:8765/`。

   ```bash
   python3 -m http.server 8765 --bind 127.0.0.1
   ```

3. 如果使用本地交接包，先读其中的 `AGENTS.md`。仓库根目录的静态网页在包里位于 `site/`，预览时给上面的命令加上 `--directory site`。

## 文件怎么改

| 文件 | 内容 |
| --- | --- |
| `index.html` | 英文标题、六幕内容、彩蛋位置、山顶蛋糕、已确认的生日信和结尾 |
| `styles.css` | 插画构图、字体、香港标题的单行布局、相遇路牌和手机适配 |
| `journey.js` | 滚动步行路线、彩蛋字条、蜡烛状态、结尾拉远和 Replay |
| `assets/` | 六张 WebP 场景与一张透明底 Katherine 小人 |

## 已经定下的设计

- 这是英文单页生日绘本。故事顺序为首屏、成都 0–18、澳门 18–22、香港 22–25、山顶生日、未来。原生滚动带动 Katherine 沿插画里的小径移动，场景有轻微视差。
- 成都采用锦江、安顺廊桥、城市街楼以及银杏、茶摊、小熊猫。澳门保留大学时光和葡式海岸明信片感。登山首屏、山顶和结尾参考香港龙脊和石澳，画出蓝绿色山海、海湾与离岛。
- Katherine 保留原创水粉人物风格，画面特征是圆框眼镜、偏红的栗色头发、白色背包和黑鞋。现有 WebP 可以作为插画续改的参考。
- `Hong Kong` 标题保持单行。相遇彩蛋是一块贴在画中木桩上的 `Where we met` 路牌，交叉的小径和心形是它的视觉标记。点击或按回车展开字条。
- 山顶顺序是点蜡烛、许愿、吹灭蜡烛、显示生日信、向下滚动看远山和 Replay。手机用点击操作蜡烛，键盘可以完成同一流程。
- 生日信以 `index.html` 中 `#birthday-letter` 为定稿。语气像朋友直接说话，感谢她的照顾和陪伴，表达对她选择的信任。最终一段以 “Whatever you choose to keep doing or try next, I believe in you.” 开头。

## 验证和发布

- 每次修改后从仓库根目录运行 `node --check journey.js`。桌面和 375 像素宽的手机视口走完整条路线，检查小人是否沿路、Hong Kong 标题是否单行、相遇路牌能否键盘打开或关闭、吹蜡烛后是否显示正确的信，以及 Replay 是否清空状态。
- 需要重新生成离线文件时，从本地交接包的项目根目录运行 `python3 package.py`。输出在 `deliverables/`。
- 公开发布或执行 `git push` 前取得 Ran 的确认。GitHub Pages 从 `main` 根目录发布。提交获批准的网页修改后，检查 Pages 构建结果，再核对公网链接、插画和完整互动。
- 如需把仓库改成私有，先核对 GitHub 套餐。GitHub Free 会自动下线该仓库的 Pages。交接时线上网页状态为公开、已构建。[GitHub 仓库可见性说明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)
