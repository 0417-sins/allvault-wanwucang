import { useRef, useState } from 'react';
import { ArrowUpRight, Check, Download, Monitor, Play, RotateCcw, Smartphone } from 'lucide-react';
import {
  ANDROID_APK_NAME,
  ANDROID_APK_URL,
  DESKTOP_DOWNLOAD_NAME,
  DESKTOP_DOWNLOAD_URL,
  MOBILE_OFFLINE_NAME,
  MOBILE_OFFLINE_URL,
} from '../../App';
import './showcase.css';

interface PortfolioShowcasePageProps {
  onOpenDesktop: () => void;
  onOpenMobile: () => void;
}

const PICTURES = [
  ['package', '开箱，开花。'],
  ['laptop', '开机，天亮了！'],
  ['cable', '绕成一颗心'],
  ['headphones', '荡个小秋千'],
  ['milk', '早呀，小牛。'],
  ['coffee', '泡个咖啡澡'],
  ['pill', '长翅膀飞走啦'],
  ['shirt', '伸出两只脚'],
  ['shield', '纸飞机起飞'],
  ['sparkles', '哒哒哒放松'],
  ['umbrella', '挂伞看雨滴'],
  ['brand', '藏在纸箱里'],
] as const;

const HIGHLIGHTS = [
  {
    tag: '01 · 空间与防重',
    title: '三级空间坐标，再也不翻箱倒柜',
    desc: '按「家 / 房间 / 具体抽屉」收纳每一件日常物品。录入新物品时实时比对家中已有库存，避免大促反复买重充电线或雨伞。',
    icon: '/icons/extra/room-study.svg',
    preview: '/previews/mobile-detail.png',
    alt: '物品详情与空间位置界面预览',
  },
  {
    tag: '02 · 效期守护',
    title: '食药保质期倒计时与过期拦截',
    desc: '根据生产日期与保质天数自动推算剩余天数；尝试取用冰箱里的过期鲜奶或过期常备药时，主动弹窗拦截防误食。',
    icon: '/icons/extra/action-expiry-guard.svg',
    preview: '/previews/mobile-home.png',
    alt: '物品图鉴与食药过期标记预览',
  },
  {
    tag: '03 · 数字藏馆',
    title: '卡券票根预警与跨平台收藏防吃灰',
    desc: '把限时消费券、自动续费会员以及抖音 / 小红书 / B站收藏统一收拢，支持到期排序、口令解析归档与待学提醒打卡。',
    icon: '/icons/nav/nav-digital-active.svg',
    preview: '/previews/mobile-digital.png',
    alt: '数字收藏与优惠券票根界面预览',
  },
  {
    tag: '04 · 洞察与离线',
    title: '7 日主动唤醒日历与本地优先存储',
    desc: '跨物品、卡券、订阅与收藏聚合近期提醒，配合环形分布图与日均成本榜；数据默认保存本机，支持离线运行与 JSON 一键备份。',
    icon: '/icons/extra/action-offline-sync.svg',
    preview: '/previews/mobile-insights.png',
    alt: '收纳洞察与近期提醒日历预览',
  },
];

const FILM_CHAPTERS = [
  { time: 0, label: '00:00', title: '日常痛点与品牌亮相' },
  { time: 8.8, label: '00:09', title: '三级空间与防重' },
  { time: 14.0, label: '00:14', title: '效期拦截与数字藏馆' },
  { time: 20.9, label: '00:21', title: '电脑 + 手机双端离线' },
] as const;

export function PortfolioShowcasePage({
  onOpenDesktop,
  onOpenMobile,
}: PortfolioShowcasePageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const filmSectionRef = useRef<HTMLElement | null>(null);
  const [filmStarted, setFilmStarted] = useState(false);
  const [filmEnded, setFilmEnded] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);

  function startFilm(atSeconds?: number) {
    const v = videoRef.current;
    if (!v) return;
    if (typeof atSeconds === 'number') {
      v.currentTime = atSeconds;
    } else if (filmEnded) {
      v.currentTime = 0;
    }
    setFilmStarted(true);
    setFilmEnded(false);
    v.play().catch(() => {
      // Fallback: if browser blocks play, native controls remain visible
    });
  }

  function jumpToFilmAndPlay() {
    filmSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => startFilm(0), 260);
  }

  function handleFilmTimeUpdate() {
    const t = videoRef.current?.currentTime ?? 0;
    let idx = 0;
    for (let i = 0; i < FILM_CHAPTERS.length; i++) {
      if (t >= FILM_CHAPTERS[i].time - 0.15) idx = i;
    }
    setActiveChapter(idx);
  }

  return (
    <div className="story">
      {/* 极简顶栏 */}
      <header className="story-header">
        <a href="#top" className="av-brand hand">
          <img alt="" src="/icons/brand/favicon.svg" />
          万物藏
        </a>

        <nav className="story-nav" aria-label="页面导航">
          <a href="#film">宣传片</a>
          <a href="#platforms">双端体验与下载</a>
          <a href="#features">核心功能</a>
          <a href="#gallery">原创手绘</a>
          <a href="#guide">安装说明</a>
        </nav>

        <div className="story-header-actions">
          <button type="button" className="story-pill" onClick={onOpenDesktop}>
            <Monitor size={15} />
            <span>电脑版</span>
          </button>
          <button type="button" className="story-pill story-pill-dark" onClick={onOpenMobile}>
            <Smartphone size={15} />
            <span>手机版</span>
          </button>
        </div>
      </header>

      {/* 首屏：纯产品介绍叙事（绝不把手机/电脑体验界面直接混在介绍页里） */}
      <section id="top" className="story-hero">
        <div className="story-hero-copy">
          <span className="story-kicker">
            <i />
            个人实物与数字资产中枢 · 电脑端 &amp; 手机端独立适配
          </span>
          <h1 className="hand">
            慢慢收好<span>每一件</span>
          </h1>
          <p>
            从书桌抽屉里的快充线、冰箱里的鲜牛奶，到快到期的消费券与散落各平台的收藏课。
            「万物藏」用温润留白与原创手绘，把日常拥有的一切收进清晰秩序，并在你需要前轻声提醒。
          </p>

          <div className="story-hero-cta">
            <a href="#platforms" className="story-btn story-btn-primary">
              <span>选择电脑版或手机版体验</span>
              <ArrowUpRight size={17} />
            </a>
            <button type="button" className="story-btn story-btn-ghost" onClick={jumpToFilmAndPlay}>
              <Play size={16} />
              <span>观看 30 秒宣传片</span>
            </button>
          </div>
        </div>

        <div className="story-hero-art">
          <img src="/icons/scenes/home.svg" alt="小藏在收拾书架，小猫在旁边打盹" />
        </div>
      </section>

      {/* 30 秒官方产品宣传片影院展区 */}
      <section id="film" ref={filmSectionRef} className="story-film">
        <div className="story-section-head">
          <h2 className="hand">30 秒，看懂「万物藏」</h2>
          <p>从日常实物定位、食药保质期拦截，到数字卡券收藏与双端离线运行，一段宣传片快速了解核心体验。</p>
        </div>

        <div className="story-film-frame">
          <video
            ref={videoRef}
            className="story-film-video"
            src="/video/allvault-promo.mp4"
            poster="/video/allvault-promo-poster.jpg"
            playsInline
            preload="metadata"
            controls={filmStarted}
            onPlay={() => {
              setFilmStarted(true);
              setFilmEnded(false);
            }}
            onTimeUpdate={handleFilmTimeUpdate}
            onEnded={() => setFilmEnded(true)}
          />

          {(!filmStarted || filmEnded) && (
            <button
              type="button"
              className="story-film-overlay"
              onClick={() => startFilm(filmEnded ? 0 : undefined)}
              aria-label={filmEnded ? '重新播放 30 秒产品宣传片' : '播放 30 秒产品宣传片'}
            >
              <span className="story-film-badge">1080P · 00:30 · 含配音与原创配乐</span>
              <span className="story-film-play">
                {filmEnded ? <RotateCcw size={22} /> : <Play size={22} fill="currentColor" />}
                <span>{filmEnded ? '重新观看宣传片' : '播放 30 秒宣传片'}</span>
              </span>
            </button>
          )}
        </div>

        <div className="story-film-chapters" role="group" aria-label="宣传片章节快速跳转">
          {FILM_CHAPTERS.map((ch, idx) => (
            <button
              key={ch.label}
              type="button"
              className={`story-film-ch${filmStarted && activeChapter === idx ? ' is-active' : ''}`}
              onClick={() => startFilm(ch.time)}
            >
              <time>{ch.label}</time>
              <span>{ch.title}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 核心区块：电脑版 & 手机版彻底分开（各自独立体验入口 + 各自直接下载按钮） */}
      <section id="platforms" className="story-platforms">
        <div className="story-section-head">
          <h2 className="hand">电脑版与手机版 · 独立体验与下载</h2>
          <p>桌面工作台与移动随身手账完全分开设计：点击即可进入对应独立界面体验，或直接一键下载本地离线版。</p>
        </div>

        <div className="story-platform-grid">
          {/* 电脑版卡片 */}
          <article className="story-platform-card">
            <div className="story-platform-top">
              <div className="story-platform-badge">
                <Monitor size={16} />
                <span>DESKTOP · 电脑版</span>
              </div>
              <h3 className="hand">万物藏 · 电脑版</h3>
              <p>专为宽屏整理的桌面工作台：左侧空间导航、Ctrl + K 全局秒搜与四列物品图鉴。</p>
            </div>

            <button
              type="button"
              className="story-preview-stage story-preview-desktop"
              onClick={onOpenDesktop}
              aria-label="点击进入电脑版体验"
            >
              <img src="/previews/desktop-home.png" alt="万物藏电脑版界面静态预览" />
              <span className="story-preview-hint">点击进入电脑版独立界面 →</span>
            </button>

            <ul className="story-check-list">
              <li><Check size={15} /><span>宽屏侧栏 + 我的空间房间一键筛选</span></li>
              <li><Check size={15} /><span>Ctrl + K / ⌘ + K 跨物品、卡券、收藏全局检索</span></li>
              <li><Check size={15} /><span>Windows 下载包支持双击独立应用窗口离线运行</span></li>
            </ul>

            <div className="story-platform-btns">
              <button
                type="button"
                className="story-btn story-btn-dark"
                onClick={onOpenDesktop}
              >
                <Monitor size={16} />
                <span>进入电脑版体验</span>
              </button>
              <a
                href={DESKTOP_DOWNLOAD_URL}
                download={DESKTOP_DOWNLOAD_NAME}
                className="story-btn story-btn-leaf"
              >
                <Download size={16} />
                <span>下载电脑版</span>
              </a>
            </div>
            <p className="story-dl-note">
              下载为 Windows 离线包（.zip），解压后双击「万物藏-电脑版.vbs」即可无黑框独立窗口运行
            </p>
          </article>

          {/* 手机版卡片 */}
          <article className="story-platform-card">
            <div className="story-platform-top">
              <div className="story-platform-badge">
                <Smartphone size={16} />
                <span>MOBILE · 手机版</span>
              </div>
              <h3 className="hand">万物藏 · 手机版</h3>
              <p>单手顺手的随身资产手账：底部 4+1 导航、双列图鉴滑动与随时随地拍照录入。</p>
            </div>

            <button
              type="button"
              className="story-preview-stage story-preview-mobile"
              onClick={onOpenMobile}
              aria-label="点击进入手机版体验"
            >
              <div className="story-mini-phone">
                <img src="/previews/mobile-home.png" alt="万物藏手机版界面静态预览" />
              </div>
              <span className="story-preview-hint">点击进入手机版独立界面 →</span>
            </button>

            <ul className="story-check-list">
              <li><Check size={15} /><span>底部 4+1 手绘导航栏，单手快速记账与寻物</span></li>
              <li><Check size={15} /><span>食药过期防呆拦截、票券核销与切后台隐私遮罩</span></li>
              <li><Check size={15} /><span>提供原生签名 Android APK 直接安装，同时支持离线单页与主屏 PWA</span></li>
            </ul>

            <div className="story-platform-btns">
              <button
                type="button"
                className="story-btn story-btn-dark"
                onClick={onOpenMobile}
              >
                <Smartphone size={16} />
                <span>进入手机版体验</span>
              </button>
              <a
                href={ANDROID_APK_URL}
                download={ANDROID_APK_NAME}
                className="story-btn story-btn-leaf"
              >
                <Download size={16} />
                <span>下载安卓版 (.apk)</span>
              </a>
            </div>
            <p className="story-dl-note">
              支持 Android 6.0+ 直接安装；iPhone 或无需安装可下载{' '}
              <a href={MOBILE_OFFLINE_URL} download={MOBILE_OFFLINE_NAME} className="story-dl-inline">
                手机离线随身版 (.html)
              </a>
            </p>
          </article>
        </div>
      </section>

      {/* 核心功能介绍 */}
      <section id="features" className="story-features">
        <div className="story-section-head">
          <h2 className="hand">为什么做「万物藏」</h2>
          <p>把原本分散在收纳软件、备忘录、卡包与各平台收藏夹里的生活线索，收拢进同一套轻松好用的秩序里。</p>
        </div>

        <div className="story-feature-grid">
          {HIGHLIGHTS.map((item) => (
            <article key={item.tag} className="story-feature-card">
              <div className="story-feature-body">
                <div className="story-feature-meta">
                  <img src={item.icon} alt="" />
                  <span>{item.tag}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
              <div className="story-feature-shot">
                <img src={item.preview} alt={item.alt} loading="lazy" />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 原创手绘图标陈列廊 */}
      <section id="gallery" className="story-gallery">
        <h2 className="hand">小东西的日常</h2>
        <p>全套 41 组原创细签字笔手绘图标，配温润手写字与克制的一抹亮色。</p>
        <div>
          {PICTURES.map(([key, caption]) => (
            <figure key={key}>
              <img
                src={key === 'brand' ? '/icons/brand/favicon.svg' : `/icons/items-fine/item-${key}.svg`}
                alt={caption}
                loading="lazy"
              />
              <figcaption className="hand">{caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 安装与使用说明 */}
      <section id="guide" className="story-guide">
        <h2 className="hand">下载与安装说明</h2>
        <details open>
          <summary>电脑版下载后怎么使用？</summary>
          <p>
            点击「下载电脑版」获得离线压缩包，解压后双击「万物藏-电脑版.vbs」（无黑框静默启动）或「打开万物藏-电脑版.bat」，系统会自动调用本机 Edge 或 Chrome 以无地址栏的独立桌面窗口打开，全程无需联网、无需安装环境；也可以直接双击包内的「万物藏-电脑版.html」。
          </p>
        </details>
        <details>
          <summary>安卓与 iPhone 手机上怎么安装使用？</summary>
          <p>
            安卓手机直接点击「下载安卓版 (.apk)」即可安装已签名的原生应用（内置完整离线资源与自定义桌面图标，安装时若系统提示「允许安装未知来源应用」点允许即可）；iPhone 用户可点击「手机离线随身版 (.html)」，或在 Safari 浏览器打开本网站并点击底部「分享 → 添加到主屏幕」全屏运行。
          </p>
        </details>
        <details>
          <summary>如何备份数据和在不同设备间迁移？</summary>
          <p>
            所有记录默认保存在当前设备本地存储中。在应用「个人中心 → 本地备份」里可一键导出 JSON 备份文件，换设备后点击导入即可恢复。当前密码箱与导出 JSON 均为本地明文演示，请勿填写真实敏感账号密码。
          </p>
        </details>
      </section>

      {/* 页脚双端收口 */}
      <footer className="story-footer">
        <div className="story-footer-btns">
          <button type="button" className="story-btn story-btn-dark" onClick={onOpenDesktop}>
            <Monitor size={16} />
            <span>体验电脑版</span>
          </button>
          <button type="button" className="story-btn story-btn-leaf" onClick={onOpenMobile}>
            <Smartphone size={16} />
            <span>体验手机版</span>
          </button>
        </div>
        <p className="hand">万物藏 · 所拥皆有序，慢慢收好每一件</p>
      </footer>
    </div>
  );
}
