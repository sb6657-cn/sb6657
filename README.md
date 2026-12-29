<p align="center">
    <a href="https://github.com/sb6657-cn/sb6657">
        <img src="https://apic.douyucdn.cn/upload/avatar_v3/201905/badbf01f7ab943358bf78bcd9245305f_big.jpg" width="150" height="150"/>
    </a>
    <h3 align="center">sb6657.cn</h3>
    <br>
    <p align="center">
        <a href="https://github.com/sb6657-cn/sb6657"><img src="https://img.shields.io/github/languages/code-size/sb6657-cn/sb6657?color=blueviolet"></a>
        <a href="https://github.com/sb6657-cn/sb6657"><img src="https://img.shields.io/github/stars/sb6657-cn/sb6657?color=green"></a>
        <a href="https://github.com/sb6657-cn/sb6657"><img src="https://img.shields.io/github/commit-activity/m/sb6657-cn/sb6657?color=9cf"></a>
        <a href="https://github.com/sb6657-cn/sb6657"><img src="https://img.shields.io/github/last-commit/sb6657-cn/sb6657"></a>
        <a href="https://github.com/sb6657-cn/sb6657"><img src="https://img.shields.io/github/languages/count/sb6657-cn/sb6657"></a>
        <p align="center"">
    这是一个斗鱼TV主播玩机器的弹幕收集网站项目，玩小将的在线记事本
</p>


## 🌐 官方网站

[https://sb6657.cn](https://sb6657.cn)

## 简介

这是一个斗鱼TV主播玩机器的弹幕收集网站项目，玩小将的在线记事本。

网站地址：[sb6657.cn](https://sb6657.cn)

请使用Edge浏览器，chrome浏览器，QQ浏览器，Safari浏览器等浏览器访问。

## 🏆sb6657.cn已收集10000+条有意思的弹幕，日访问量10000+，IP数2000+

------

### 🎯目标

1.旨在收集好玩的，有意思的弹幕。

2.方便水友复制弹幕，增加直播间趣味性。

------

### 技术栈
前端：
Vue3 + Vite + axios + elementUIPlus + Typescript

后端：
SpringBoot + MyBatis + MySQL + Redis

### 后端接口调用说明

官网前端请求会自动携带 `dpahjdoiaw` 请求头，这个头只用于后端统计“请求来源自 sb6657.cn Web 前端”，不是鉴权密钥。

如果你在 QQ bot、agent、油猴脚本或其他第三方工具中调用网站后端接口，请不要携带这个请求头，避免后端来源统计被算错。


## 声明

本项目由个人开发，可能存在未发现的 bug，仅供学习交流使用。

自 V3.16.19 起，前端采用 [Apache License 2.0 + NO ANTHROPIC License（严格版）](./LICENSE)，标识为 `LicenseRef-Apache-2.0NA-Strict-1.0`。源码公开，二次分发时请保留版权声明和完整协议，并注明修改。

#### 作者：

##### 1. 斗鱼ID：瓜瓜的御用攻城狮
QQ：2693445032

前端、后端、弹幕管理后台

##### 2. [9WiSHao](https://github.com/9WiSHao)
QQ: 825763548

前端

## 🎈后端暂不开源！获取请联系上方咨询

------

### 启动

```
cd vue
pnpm install
pnpm run dev
```

------

### 打包

```
pnpm run build
```

### 后端启动：


(1.测试) ：注释yml中ssl,httpInstance.ts中调整baseURL

(2.上线)：放开yml注释,httpInstance.ts中调整baseURL

2.配置跨域设置(非必须)

有建议或BUG请提交在[这里提交建议和bug](https://www.wjx.cn/vm/QmBulzI.aspx#)

