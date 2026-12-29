# 霓虹狂飙 · RAINFALL

雨夜的港湾市，开着夜隼 GT 穿过南站和夜市。你可以沿街驾驶、下车探索，或者从海面上空出发，飞越霓虹塔楼，降落到西岸高架。

![雨夜驾驶，游戏实拍](docs/rainfall-drive.jpg)

[主菜单](docs/rainfall-menu.jpg) · [高空飞行](docs/rainfall-flight.jpg) · [角色与装备](docs/rainfall-gear.jpg)

## 开始游戏

下载仓库 ZIP，完整解压后，用桌面版 Chrome 或 Edge 打开 `index.html`。需要键鼠和 WebGL，建议打开浏览器硬件加速。首次启动要生成城市并编译着色器。所有模型和引擎都在仓库里，离线也能玩。

- **雨夜驾驶** 从南站出发。按 W 加速，按 F 下车。按 V 从地面起飞，再按 V 自动降落。
- **街头漫步** 从跑车旁出发。按住 Q 查看角色和已装备的武器，松开恢复跟随。默认携带脉冲 09 手枪，按 1 装备，右键瞄准，左键射击。蝠鲼 12 霰弹枪和夜鸢 36 步枪可在广场找老周购买，码头还藏着一把步枪。
- **高空飞行** 按 G 挑战 8 个光环，左上角显示高度差，小地图显示方向。完成后获得 $3,000。浏览器允许本地存储时会保留最佳用时。按 T 回到空中起点，同时结束当前比赛。
- **街头竞速** 驾车开进广场黄色光柱。起飞会中断比赛。可在广场修车、喷漆、补充氮气。

| 状态 | 操作 |
| --- | --- |
| 夜隼飞行 | WASD 驾驶，Space 上升，C 下降，Shift 氮气，V 自动降落或取消，G 挑战或取消 |
| 公路驾驶 | W/S 油门和刹车或倒车，A/D 转向，Space 手刹，Shift 氮气，F 下车。夜隼按 V 起飞 |
| 步行 | WASD 移动，Shift 跑，Space 跳，E 对话，F 上车，按住 Q 查看角色，1/2/3 换枪，0 收枪，左键射击，右键瞄准，R 换弹 |
| 固定翼飞机 | W/S 推力，方向键或鼠标控制俯仰，A/D 横滚，Q/E 偏航，Shift 加力，Space 机炮，R 导弹，F 弹射 |
| 直升机 | W/S 前后，A/D 转向，Q/E 平移，Space 上升，C 下降，鼠标转向，左键机枪，R 火箭弹，F 下机 |
| 通用 | 鼠标转动视角，Esc 释放鼠标，点击画面重新锁定，H 按键提示，J 隐藏或显示全部仪表，M 静音，I 反转飞机俯仰 |

楼顶和水面不能停飞车。请飞到空地上方，松开油门后按 V，看到「公路模式」再按 F 下车。建议先在起点练习自动降落。西岸高架的两个入口分别在市区南面和港口西面。

## 开发和单文件打包

使用 Node.js 20 或更高版本，无需下载 npm 依赖。

```sh
npm test
npm run build
```

生成的 `dist/Rainfall.html` 可以单独复制到另一台电脑离线打开。测试在 Node 中运行实际游戏场景和物理逻辑，使用模拟 DOM 和渲染器。修改着色器后还需在支持 WebGL 的浏览器中检查画面。

## 模型和渲染

- 游戏使用仓库内的 Three.js r128 渲染，许可见 `vendor/THREE-LICENSE`。夜隼 GT 和玩家角色由 Blender 4.3 生成。街上的其他车辆和行人沿用轻量模型。
- `index.html` 管理玩法、相机、界面和场景。建筑、街道、广告和高架分别在 `towers.js`、`streets.js`、`signage.js` 和 `viaduct.js` 中生成。`rain.js` 处理雨丝、湿路反射、车灯和泛光。帧率持续偏低时游戏会降低分辨率、阴影和反射开销。
- `arsenal.js` 生成三种武器，`art/runtime.js`、`art/runner.js` 是跑车和角色的网格解码模板。根目录下的 `car.js` 和 `runner.js` 是已经导出的模型。

如需重新制作模型，在仓库根目录执行以下命令。加上 `-- --save` 会额外写出可编辑的 `art/Rainfall.blend` 和 `art/Runner.blend`。运行前请先另存同名文件。仓库中的 `art/Afterglow.blend` 保留上一代车型。

```sh
blender -b --factory-startup --python-exit-code 1 -P art/afterglow.py -- --save
blender -b --factory-startup --python-exit-code 1 -P art/runner.py -- --save
```

游戏从生成的 JavaScript 载入模型。重新生成时，请修改 Python 建模脚本和模板，直接编辑 .blend 文件不会自动同步到游戏。
