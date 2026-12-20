import { useState, useRef, useEffect } from 'react';
import { Bell, ChevronDown, CloudOff, CircleHelp, Monitor, Plus, Search, Smartphone, X, ArrowUpRight } from 'lucide-react';
import { computeConsumableExpiry, computeDaysUntil, useVault } from '../../context/VaultContext';
import { AppTabId } from '../../types/vault';
import { AssetsTab } from './AssetsTab';
import { DigitalTab } from './DigitalTab';
import { InsightsTab } from './InsightsTab';
import { ProfileTab } from './ProfileTab';
import { QuickCaptureSheet } from './QuickCaptureSheet';
import { ModalsAndOverlays } from './ModalsAndOverlays';
import { getRoomIconPath, getMediaIconPath } from './XiaoCangDoodle';
import { resolveItemIconPath } from './AssetIconBadge';
import './shell.css';

const pages: [AppTabId,string,string][] = [
  ['assets','物品','我的物品'],['digital','数字','数字收藏'],
  ['insights','洞察','收纳洞察'],['profile','我的','个人中心'],
];
import { matches } from './matches';
function Finder({close}:{close:(reset?:boolean)=>void}) {
  const v = useVault();
  const [text,setText] = useState(v.activeTab==='assets' ? v.assetSearchQuery : '');
  const q = text.trim().toLowerCase();
  const items = v.assets.filter(a=>['idle','active'].includes(a.status) && matches(a,q));
  const subs = v.entitlements.filter(s=>(s.title+' '+s.platform).toLowerCase().includes(q));
  const links = v.bookmarks.filter(b=>[b.title,b.platform,...b.tags,b.summary].join(' ').toLowerCase().includes(q));
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el = dialog.current!;
    el.showModal(); el.querySelector('input')?.focus();
    return ()=>el.close();
  },[]);
  function filter() {
    v.setActiveTab('assets');v.setAssetsSubTab('all');v.setAssetSearchQuery(text.trim());close(true);
  }
  const hits=[
    ...items.map(a=>({id:a.id,image:resolveItemIconPath(a.iconKey),title:a.name,meta:a.location.room+' · '+a.location.container,open:()=>v.setSelectedAsset(a)})),
    ...subs.map(s=>({id:s.id,image:'/icons/nav/nav-digital.svg',title:s.title,meta:s.platform,open:()=>v.setSelectedEntitlement(s)})),
    ...links.map(b=>({id:b.id,image:getMediaIconPath(b.contentType),title:b.title,meta:'收藏 · '+b.platform,open:()=>{
      v.setActiveTab('digital');v.setDigitalSubTab('bookmarks');v.setBookmarkSearchQuery(b.title);
    }}))
  ];
  return <dialog className="av-find" ref={dialog} onCancel={()=>close()} onClick={e=>{if(e.target===dialog.current)close()}} aria-label="全局搜索">
    <div>
      <form onSubmit={e=>{e.preventDefault();if(!q)return;if(items.length)filter();else if(hits.length){hits[0].open();close(true)}}}>
        <Search size={21}/><input aria-label="搜索内容" placeholder="搜索物品、位置、卡券、收藏…" value={text} onChange={e=>setText(e.target.value)}/>
        {text && <button type="button" aria-label="清空" onClick={()=>{setText('');dialog.current?.querySelector('input')?.focus()}}><X size={18}/></button>}
        <button type="button" onClick={()=>close()}>取消</button>
      </form>
      <section>
        {!q && <><div className="av-terms">{['快充线','护照','冰箱','医药','瑜伽'].map(t=><button key={t} onClick={()=>setText(t)}>{t}</button>)}</div><p>最近录入的物品</p></>}
        {q && <p role="status">{hits.length?'找到 '+hits.length+' 条记录':'没有匹配的记录，试试其他关键词'}</p>}
        {q && items.length>0 && <button className="av-all" onClick={filter}>在清单中查看 {items.length} 项物品 <ArrowUpRight size={17}/></button>}
        {(q?hits:hits.slice(0,Math.min(items.length,4))).map(h=><button key={h.id} className="av-hit" onClick={()=>{h.open();close(links.some(b=>b.id===h.id))}}>
          <img src={h.image} alt=""/><span>{h.title}<small>{h.meta}</small></span>
        </button>)}
      </section>
    </div>
  </dialog>
}

function PrivacyScreen({onDismiss}:{onDismiss:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const d=ref.current!;
    d.showModal();
    return ()=>d.close();
  },[]);
  return <dialog className="av-protect" ref={ref} aria-label="隐私遮罩" onCancel={onDismiss}>
    <button onClick={onDismiss}><img src="/icons/scenes/scene-vault-lock-white.svg" alt=""/><b className="hand">已遮住私人内容</b>轻触返回</button>
  </dialog>
}

export function MobileAppShell({
  onIntro,
  onSwitchDevice,
  deviceMode = 'desktop',
  isFramedInPhone = false,
}: {
  onIntro?: () => void;
  onSwitchDevice?: () => void;
  deviceMode?: 'desktop' | 'mobile';
  isFramedInPhone?: boolean;
}) {
  const v=useVault();
  const {activeTab,assetsSubTab,digitalSubTab}=v;
  const [shield,cover]=useState(false);
  useEffect(()=>{
    const update=()=>{
      if(document.hidden && v.privacyBlurShieldEnabled){
        setFind(false);
        cover(true);
      }
    };
    document.addEventListener('visibilitychange',update);
    return ()=>document.removeEventListener('visibilitychange',update);
  },[v.privacyBlurShieldEnabled]);
  const [find,setFind]=useState(false);
  const [room,setRoom]=useState('');
  const [expanded,setExpanded]=useState(true);
  const [revision,setRevision]=useState(0);
  const [splash,setSplash]=useState(false);
  const scroller=useRef<HTMLElement>(null);
  const stock=v.assets.filter(a=>['active','idle'].includes(a.status));
  const rooms=Array.from(new Set(stock.map(a=>a.location.room)));
  const prevCapture=useRef({open:false,asset:v.assets[0]?.id,pass:v.entitlements[0]?.id,link:v.bookmarks[0]?.id});
  useEffect(()=>{
    const current={open:v.isCaptureOpen,asset:v.assets[0]?.id,pass:v.entitlements[0]?.id,link:v.bookmarks[0]?.id};
    const before=prevCapture.current;
    prevCapture.current=current;
    if(!before.open||current.open)return;
    if(current.asset!==before.asset)go('assets');
    else if(current.pass!==before.pass||current.link!==before.link){
      v.setBookmarkSearchQuery('');
      v.setDigitalSubTab(current.link!==before.link?'bookmarks':'entitlements');
      v.setActiveTab('digital');setRevision(n=>n+1);
    }
  },[v.isCaptureOpen,v.assets,v.entitlements,v.bookmarks]);
  const due=stock.some(a=>(computeConsumableExpiry(a)?.daysRemaining??99)<=7) ||
    v.entitlements.some(e=>{const n=computeDaysUntil(e.expiryDate);return n>=0 && n<=e.remindBeforeDays && (e.kind==='coupon'?!e.used:e.autoRenew)}) ||
    v.bookmarks.some(b=>!b.studied && b.remindStudy && b.savedDaysAgo>=14);
  const blocked=v.isCaptureOpen || !!v.selectedAsset || !!v.selectedEntitlement || !!v.interceptedExpiredAsset || v.isPrivacyShieldPreview;
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(!shield&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!blocked&&!document.querySelector('dialog[open]')){
        e.preventDefault();setFind(true);
      }
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[blocked,shield]);
  useEffect(()=>{if(blocked)setFind(false)},[blocked]);
  useEffect(()=>{scroller.current?.scrollTo(0,0)},[activeTab,assetsSubTab,digitalSubTab,revision]);
  useEffect(()=>{if(activeTab!=='assets'||assetsSubTab!=='spatial')setRoom('')},[activeTab,assetsSubTab]);
  useEffect(()=>{
    if(!splash)return;
    const t=setTimeout(()=>setSplash(false),1500);
    return ()=>clearTimeout(t);
  },[splash]);
  function go(tab:AppTabId, space='') {
    if(tab==='assets'){
      v.setAssetsSubTab(space?'spatial':'all');v.setAssetSearchQuery('');setRoom(space);
    }
    if(tab==='digital' && activeTab==='digital'){v.setDigitalSubTab('entitlements');v.setBookmarkSearchQuery('')}
    v.setActiveTab(tab);setRevision(n=>n+1);
  }
  const add=()=>v.openCaptureSheet({type:activeTab==='digital' ?
    digitalSubTab==='bookmarks'?'bookmark':digitalSubTab==='vault'?'credential':'entitlement' :
    activeTab==='assets'&&assetsSubTab==='expiry'?'consumable':'asset'});
  const brand=<button className="av-brand hand" title="重播开屏插画" onClick={()=>setSplash(true)}>
    <img src="/icons/brand/favicon.svg" alt=""/>万物藏</button>;
  return <div className={'av-frame'+(isFramedInPhone?' av-embed':'')}>
    <div className="av-layout">
      <aside className="av-side">
        {brand}
        <nav aria-label="主导航">
          {pages.map(([id,short,label],i)=><div key={id} className="av-entry">
            {i===2&&<button className="av-mobile-add" aria-label="记一件" onClick={add}><Plus size={25}/></button>}
            <button onClick={()=>go(id)} aria-current={activeTab===id?'page':undefined}>
              <img src={'/icons/nav/nav-'+id+(activeTab===id?'-active':'')+'.svg'} alt=""/>
              <span>{label}</span><small>{short}</small>
            </button>
          </div>)}
        </nav>
        <div className="av-rooms">
          <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>我的空间<ChevronDown size={16}/></button>
          {expanded&&rooms.map(r=><button key={r} aria-pressed={room===r} onClick={()=>go('assets',r)}>
            <img src={getRoomIconPath(r)} alt=""/><span>{r}</span><small>{stock.filter(a=>a.location.room===r).length}</small>
          </button>)}
        </div>
        <div className="av-side-footer">
          {onSwitchDevice && (
            <button className="av-about" onClick={onSwitchDevice}>
              {deviceMode === 'desktop' ? <Smartphone size={17} /> : <Monitor size={17} />}
              {deviceMode === 'desktop' ? '切换手机版' : '切换电脑版'}
              <ArrowUpRight size={15} />
            </button>
          )}
          {onIntro && (
            <button className="av-about" onClick={onIntro}>
              <CircleHelp size={17} />返回产品主页<ArrowUpRight size={15} />
            </button>
          )}
        </div>
      </aside>
      <div className="av-stack">
        <header className="av-bar"><div>
          {brand}
          <button className="av-search" onClick={()=>setFind(true)} aria-label="全局搜索">
            <Search size={19}/><span>搜索物品、位置、卡券、收藏…</span><kbd>Ctrl K</kbd>
          </button>
          {v.isOfflineMode&&<button className="av-offline" onClick={()=>go('profile')}><CloudOff size={17}/> {v.syncQueue.length}</button>}
          <button className="av-bell" aria-label="查看提醒" title="查看提醒" onClick={()=>go('insights')}><Bell size={21}/>{due&&<i/>}</button>
          <button className="av-add" onClick={add}><Plus size={19}/>记一件</button>
        </div></header>
        <main className="av-scroll" ref={scroller}>
          <div className="av-stage" key={activeTab+revision}>
            {activeTab==='assets' && <AssetsTab temporary={isFramedInPhone} room={rooms.includes(room)?room:''} setRoom={setRoom}/>}
            {activeTab==='digital' && <DigitalTab/>}
            {activeTab==='insights' && <InsightsTab/>}
            {activeTab==='profile' && <>
              <ProfileTab/>
              {(onIntro || onSwitchDevice) && (
                <div className="av-mobile-footer-links">
                  {onSwitchDevice && (
                    <button className="av-about av-mobile-about" onClick={onSwitchDevice}>
                      {deviceMode === 'desktop' ? <Smartphone size={17} /> : <Monitor size={17} />}
                      {deviceMode === 'desktop' ? '切换手机版' : '切换电脑版'}
                      <ArrowUpRight size={15} />
                    </button>
                  )}
                  {onIntro && (
                    <button className="av-about av-mobile-about" onClick={onIntro}>
                      <CircleHelp size={17} />返回产品主页<ArrowUpRight size={15} />
                    </button>
                  )}
                </div>
              )}
            </>}
          </div>
        </main>
      </div>
    </div>
    {splash&&<button className="av-splash hand" onClick={()=>setSplash(false)}><img src="/icons/scenes/scene-splash-climb.svg" alt=""/>万物藏<small>慢慢收好每一件</small></button>}
    {find&&<Finder close={reset=>{setFind(false);if(reset)setRevision(n=>n+1)}}/>}
    <QuickCaptureSheet/><ModalsAndOverlays/>
    {shield&&<PrivacyScreen onDismiss={()=>cover(false)}/>}
    {v.toastMessage&&!shield&&<div className="av-toast" role="status">{v.toastMessage}</div>}
  </div>
}
