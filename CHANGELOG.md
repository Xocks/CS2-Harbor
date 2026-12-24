# 2026-12-24 · CS2 Harbor 开发小结

## 今天可以下载什么？

- **[CS2 Harbor v1.0.0](https://github.com/Xocks/CS2-Harbor/releases/tag/v1.0.0)** 提供 Windows x64 安装包，内置 Node 运行环境，支持自动查找 Steam 游戏库和局域网邀请。[下载页](https://xocks.github.io/CS2-Harbor/) 根据浏览器语言显示中文或英文，也可以手动切换。
- **[PlayerAbilities 0.4.0 预览版](https://github.com/Xocks/CS2-PlayerAbilities/releases/tag/v0.4.0)** 独立下载。房主按玩家分配 16 项技能，玩家用 `!hvh` 管理已授权的技能，用 `!hvhcam` 切换第三人称。[安装与授权说明](https://github.com/Xocks/CS2-PlayerAbilities#readme) 包含配置示例和技能值表。

## 本地开发进展

以下改动仍在本地验证，未随本次文档更新打包到 v1.0.0。

- **开服管理**　统一娱乐模式模板的编辑与保存，调整玩家名单、加入服务器按钮和窗口位置恢复。
- **插件中心**　新增热门列表、搜索、ZIP 预览和插件备份，补充中文简介翻译选项。
- **身法与饰品**　KZ 首次出生尝试打开进阶电台，保留聊天指令。饰品管理可根据在线名单选择玩家。

下一轮进服重点确认 KZ 电台按键、第三人称碰墙和死亡恢复、隔墙轮廓变色，以及多人环境下血条的显示范围。

## English

[Harbor v1.0.0](https://github.com/Xocks/CS2-Harbor/releases/tag/v1.0.0) ships a Windows x64 installer with Steam library detection and LAN invitations. The download page supports Chinese and English. [PlayerAbilities 0.4.0](https://github.com/Xocks/CS2-PlayerAbilities) is a separate, compiled preview with 16 per-player abilities. Gameplay verification is pending. Local work on mode presets, plugin management, KZ radio controls and player cosmetics is outside this documentation update. The Harbor installer is unchanged.
