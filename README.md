# dsh-cannbot

使用 CANNBOT Virtual Key（VK）在 DeepSeek Harness 中加载账号可用的模型。插件直接连接 CANNBOT，无需安装 CANNWork、OpenCode 或 Pi。支持流式回答、工具调用、推理内容回传、图片附件和 Token 用量统计。

## 安装

### 桌面版（Windows / macOS）

1. 打开 DeepSeek Harness 的 **插件 → 添加插件**。如果看到安装方式菜单，选择 **安装第三方插件**。
2. 粘贴下面的 GitHub 源码压缩包地址，安装完成后点击 **立即启用**。使用该地址无需在电脑上安装 Git。

   ```text
   https://codeload.github.com/fengz72/dsh-cannbot/tar.gz/refs/heads/main?download=dsh-cannbot.tar.gz
   ```

   如果已安装 Git，也可以使用仓库地址。两种方式任选一种即可。

   ```text
   https://github.com/fengz72/dsh-cannbot.git
   ```

3. 在 **设置 → CANNBOT** 输入自己的 VK，点击 **登录并验证**。如果设置页尚未出现，完全退出并重新启动 DSH。
4. 在新会话的模型选择器中选择 **CANNBOT** 分组下的模型。插件保留现有默认模型。

两个地址都指向 `main` 分支，安装时获取该分支的当前版本。安装需要能访问 GitHub 和 npm 依赖源。请勿在安装地址中填写密钥。若当前 profile 已启用 `dsh-cannbot-connect`，先停用它，两个插件都注册 `cannbot`。若已从本地目录安装 `dsh-cannbot`，可继续使用原安装。要改为 Git 来源，请先卸载同名插件再添加上述地址。

### Web 版

```sh
dsh plugin --profile web add https://github.com/fengz72/dsh-cannbot.git
```

重启 DSH 后，在本机 Web 设置页登录。运行环境需要 Node.js 24.9+ 和 DSH 0.2.2-rc.3 或兼容版本。

### 本地源码安装

在仓库根目录执行 `npm ci` 后，在「添加插件」中输入包含 `package.json` 的本地目录绝对路径。使用目录链接时，请保留此目录，更新代码后完全退出并重新启动 DSH。

### 账号管理

在设置页输入新 VK 即可切换账号。验证失败会保留原账号。退出登录会移除已保存的 VK、清空目录并中止该账号的请求。

### 环境变量

也可在启动 DSH 的环境中设置 `CANNBOT_VK`，适合无 Web 服务或远程运行。下面的 zsh 命令从终端隐藏输入，在当前 shell 中导出变量。

```zsh
read -rs 'CANNBOT_VK?CANNBOT VK: '
echo
export CANNBOT_VK
```

从该终端启动 DSH。环境变量优先于已保存凭据，插件不会将它写回 DSH。此时账号操作为只读，取消环境变量并重启后会重新使用已保存的 VK。启动环境中的值可能由子进程继承。

### 模型目录

| 启动环境 | 目录与请求凭据 |
| --- | --- |
| 默认 | 分页读取 `/cannbot/api/models/list`，过滤停用项并去重。推理使用 Bearer 和账号 VK 的 `x-api-vkey` |
| `CANNBOT_CATALOG=personal` | 读取 `/cannbot/api/models/personal`，优先个人模型。推理优先用对应行的 VK，缺失时用账号 VK，同时发送 `api-key` |

若内置模型缺失或出现模型权限错误，可对比两种目录并按账号权限选择。每 10 分钟刷新一次，同账号刷新失败保留最近一次完整目录。设置页可手动刷新、修改刷新周期（0 关闭定时刷新）、流式空闲超时、图片名单和大小限制。模型长度优先使用网关值。

按家族提供思考选项。DeepSeek 关闭思考使用 `thinking.type=disabled`，Qwen 使用 `reasoning_effort=none`，GLM 提供 low、high 和 max。未识别家族不声明思考档位。仅图片名单中的模型会接收图片，实际可用性以账号和网关响应为准。

## 凭据和网络

- 在设置页输入的 VK 通过 DSH 的 `ctx.credentials` 保存为 `llm-cannbot/cannbot` 记录。存储保护取决于宿主。无凭据服务时使用环境变量。
- 登录和续期向 `https://cannbot.hicann.cn/cannbot/api/auth/authenticate` 发送 VK、客户端类型和本机首个有效非内部网卡的 MAC 地址。登录后及带凭据启动时会自动同步目录。
- 访问令牌及逐模型密钥只保存在内存。请求前按有效期提前续期，多个请求共享一次认证。HTTP 401 在流开始前最多重试一次，流中错误不重放。
- 认证、目录和模型推理固定走同一个 HTTPS 站点，拒绝重定向。支持 HTTP(S)_PROXY、NO_PROXY、NODE_EXTRA_CA_CERTS 和 SSL_CERT_FILE。额外 CA 路径必须可读。
- 账号接口仅允许本机回环地址和本机 Host，写入检查 JSON 类型及自定义请求头。浏览器需提供同源 Origin。桌面版转发会移除来源头，插件依赖 DSH 已认证且仍有效的 owner 身份校验该请求。不要通过反向代理暴露该接口。这些校验无法隔离同机其他进程。状态响应不包含 VK 或令牌。
- 本插件为非官方实现。模型调用会发送 DSH 组装的对话、工具结果及选定附件，并可能消耗账号额度。

## 开发与验证

```sh
npm ci
npm test
```

离线测试使用 DSH LlmRuntime 和模拟网关，无需 VK。涵盖续期、账号切换、分页、登录表单、回环接口、SSE、图片、工具调用及用量。已在 Node 24 上用 dsh-llm 0.2.2-rc.3、0.2.3-alpha.2 和桌面版 0.3.0-rc.4 的 SDK 执行。macOS 桌面版已验证登录和模型调用。Windows 桌面版尚未实机验证。

实网检查只读取 `CANNBOT_VK` 环境变量。默认只认证并列出两种目录及逐模型密钥数量。指定模型后会实际推理，`--tools` 会执行两轮对话，通过模拟的 ping 工具回传结果。

```sh
npm run probe
npm run probe -- --model glm-5.4
CANNBOT_CATALOG=personal npm run probe -- --model glm-5.4 --tools
```

将示例 ID 换成账号目录内的模型。脚本不会打印凭据、网关响应正文或模型内容。遇到认证失败先确认 VK 有效，目录正常但模型返回 403 时检查模型权限及目录模式。

## 来源

基于 [dsh-cannbot-connect](https://github.com/gentle-knight/dsh-cannbot-connect) 的适配器与设置界面，以及 [pi-cannbot](https://github.com/fengz72/pi-cannbot) 的认证、目录和传输实现。两份 MIT 版权声明保留在 [LICENSE](LICENSE)。
