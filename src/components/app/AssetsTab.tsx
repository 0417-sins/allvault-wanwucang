import { useState, useEffect, useRef } from 'react';
import { Check, ChevronRight, Eye, EyeOff, LayoutGrid, List, MapPin, SlidersHorizontal, X, Plus } from 'lucide-react';
import { computeConsumableExpiry as expiry, computeHoldingDays, useVault } from '../../context/VaultContext';
import { AssetsSubTab, PhysicalAsset } from '../../types/vault';
import { getRoomIconPath, XiaoCangEmptyBox, XiaoCangExpiryCalm } from './XiaoCangDoodle';
import { resolveItemIconPath } from './AssetIconBadge';
import { matches } from './matches';
import './inventory.css';

const tabs: [AssetsSubTab,string][] = [['all','全部物品'],['spatial','空间寻物'],['expiry','食药效期']];
const price=(n:number)=>n.toLocaleString('zh-CN',{maximumFractionDigits:2});
const states=['全部','已过期','7 天内','有效期充足'];
const amount=(a:PhysicalAsset)=>a.price*a.quantity;
const byDate=(a:PhysicalAsset)=>expiry(a)?.daysRemaining??Infinity;
const groupFor=(a:PhysicalAsset)=>byDate(a)<0?1:byDate(a)<=7?2:3;
function groupBy(items:PhysicalAsset[],key:(a:PhysicalAsset)=>string){
  const record=new Map<string,PhysicalAsset[]>();
  for(const item of items){
    const id=key(item);
    if(!record.has(id))record.set(id,[]);
    record.get(id)!.push(item);
  }
  return Array.from(record);
}

function Item({item:a,hidden,compact=false}:{item:PhysicalAsset;hidden:boolean;compact?:boolean}) {
  const {setSelectedAsset}=useVault();
  const exp=expiry(a);
  const days=computeHoldingDays(a.purchaseDate);
  const status=exp?exp.daysRemaining<0?'过期 '+Math.abs(exp.daysRemaining)+' 天':exp.daysRemaining===0?'今天到期':'剩 '+exp.daysRemaining+' 天':a.status==='idle'?'闲置':'';
  return <button className="inv-item" onClick={()=>setSelectedAsset(a)} title={a.name+' · '+a.location.room+' / '+a.location.container}>
    <span className="inv-meta">{a.category}</span>
    {status&&<span className={'inv-badge '+(exp?.state||'')}>{status}</span>}
    <img src={a.imageDataUrl||resolveItemIconPath(a.iconKey)} className={a.imageDataUrl?'inv-photo':''} alt=""/>
    <span className="inv-info">
      <strong>{a.name}</strong>
      <span><MapPin size={14}/><span>{a.location.room} · {a.location.container}</span></span>
      {compact&&<small>{exp?'到期日 '+exp.expiryDateStr:'持有 '+days+' 天'+(hidden?'':' · 日均 ¥'+price(a.price/days))}</small>}
    </span>
    <span className="inv-value"><b>{hidden?'••••':'¥'+price(a.price)}</b>{a.quantity>1&&<small>× {a.quantity}</small>}</span>
  </button>
}

function readPref(key:string){try{return localStorage.getItem('av-'+key)==='true'}catch{return false}}
function usePref(key:string,temporary:boolean){
  const [value,set]=useState(()=>!temporary&&readPref(key));
  return [value,(next:boolean)=>{set(next);if(temporary)return;try{localStorage.setItem('av-'+key,String(next))}catch{/* session only */}}] as const;
}

export function AssetsTab({room,setRoom,temporary}:{temporary:boolean;room:string;setRoom:(s:string)=>void}){
  const {assets,assetsSubTab:tab,setAssetsSubTab:setTab,assetSearchQuery:q,setAssetSearchQuery:setQ,openCaptureSheet,attemptTakeOutAsset}=useVault();
  const [hidden,hide]=usePref('hide-price',temporary);
  const [list,display]=usePref('list',temporary);
  const [category,choose]=useState('');
  const [status,limit]=useState('');
  const [order,sort]=useState(0);
  const [period,periodTo]=useState(0);
  const [menu,show]=useState(false);
  const menuRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!menu)return;
    function outside(e:Event){if(!menuRef.current?.contains(e.target as Node))show(false)}
    function esc(e:KeyboardEvent){if(e.key==='Escape'){show(false);menuRef.current?.querySelector('button')?.focus()}}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    document.addEventListener('keydown',esc);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);document.removeEventListener('keydown',esc)};
  },[menu]);
  const stock=assets.filter(a=>a.status==='active'||a.status==='idle');
  const rooms=groupBy(stock,a=>a.location.room);
  const expired=stock.filter(a=>byDate(a)<0).length;
  const total=stock.reduce((n,a)=>n+amount(a),0);
  const found=stock.filter(a=>matches(a,q));
  const shown=found.filter(a=>(!category||category===a.category)&&(!status||status===a.status));
  if(order===1)shown.sort((a,b)=>amount(b)-amount(a));
  if(order===2)shown.sort((a,b)=>b.purchaseDate.localeCompare(a.purchaseDate));
  if(order===3)shown.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
  const food=found.filter(a=>expiry(a)).sort((a,b)=>byDate(a)-byDate(b));
  const due=food.filter(a=>!period||groupFor(a)===period);
  const filters=!!(category||status||order);
  const reset=()=>{choose('');limit('');sort(0)};
  const empty=(filtered:boolean)=><div className="inv-empty">
    {tab==='expiry'?<XiaoCangExpiryCalm/>:<XiaoCangEmptyBox/>}
    <strong className="hand">{filtered?'没有符合条件的物品':tab==='expiry'?'还没有效期记录':'从第一件物品开始吧'}</strong>
    <button onClick={()=>{if(filtered){reset();periodTo(0);setQ('');setRoom('')}else openCaptureSheet({type:tab==='expiry'?'consumable':'asset'})}}>
      {filtered?'重置筛选':'记一件'}
    </button>
  </div>;
  return <div className="page inventory">
    <section className="inv-hero">
      <div>
        <h1 className="page-title">我的物品<svg viewBox="0 0 36 33" aria-hidden><path d="M6 17L8 6M15 20Q20 14 25 10M20 27L32 25"/></svg></h1>
        <div className="inv-total">
          <span>在库总值</span>
          <button aria-label={hidden?'显示金额':'隐藏金额'} onClick={()=>hide(!hidden)}>{hidden?<EyeOff size={17}/>:<Eye size={17}/>}</button>
        </div>
        <p className={'inv-money'+(total>999999?' long':'')}><small>¥</small>{hidden?'••••••':total.toLocaleString('zh-CN',{minimumFractionDigits:Number.isInteger(total)?0:2,maximumFractionDigits:2})}</p>
        <div className="inv-numbers">
          <button onClick={()=>{setTab('all');setQ('');reset()}}><b>{stock.length}</b> 项物品</button>
          <button onClick={()=>{setTab('spatial');setQ('');setRoom('')}}><b>{rooms.length}</b> 个空间</button>
          {!!expired&&<button onClick={()=>{setTab('expiry');setQ('');periodTo(1)}}><i/>{expired} 项已过期<ChevronRight size={15}/></button>}
        </div>
      </div>
      <img alt="小藏在收拾书架，猫在打盹" src="/icons/scenes/home.svg"/>
    </section>
    <div className="inv-tools">
      <div className="tabs" role="tablist" aria-label="物品视图" onKeyDown={event=>{
          const offset=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
          if(!offset)return;
          event.preventDefault();
          const next=(tabs.findIndex(([id])=>id===tab)+offset+tabs.length)%tabs.length;
          const button=event.currentTarget.querySelectorAll('button')[next];
          button.focus();button.click();
        }}>
        {tabs.map(([id,t])=><button key={id} role="tab" tabIndex={tab===id?0:-1} aria-selected={tab===id} onClick={()=>{setTab(id);periodTo(0);setRoom('')}}>{t}</button>)}
      </div>
      {tab==='all'&&<div className="inv-controls">
        <div ref={menuRef}>
          <button className="inv-filter" aria-label="筛选与排序" aria-expanded={menu} data-set={filters} onClick={()=>show(!menu)}>
            <SlidersHorizontal size={17}/><span>筛选</span>{filters&&<i/>}
          </button>
          {menu&&<button tabIndex={-1} aria-label="收起面板" className="inv-backdrop" onClick={()=>show(false)}/>}
          {menu&&<section className="inv-menu panel" aria-label="选择筛选条件">
            <header><b>筛选与排序</b><button onClick={reset}>重置</button><button aria-label="关闭筛选" onClick={()=>show(false)}><X size={18}/></button></header>
            <p>物品状态</p>
            <div>{['全部','在用','闲置'].map((s,i)=>{const val=['','active','idle'][i];return <button key={s} aria-pressed={status===val} onClick={()=>limit(val)}>{s}</button>})}</div>
            <p>分类</p>
            <div>{['',...new Set(stock.map(a=>a.category))].map(c=><button key={c} aria-pressed={category===c} onClick={()=>choose(c)}>{c||'全部'}</button>)}</div>
            <p>排序方式</p>
            <div>{['录入顺序','价值从高到低','最近购入','名称顺序'].map((s,i)=><button key={i} onClick={()=>sort(i)} aria-pressed={order===i}>{s}</button>)}</div>
            <button onClick={()=>show(false)}><Check size={16}/>查看 {shown.length} 项物品</button>
          </section>}
        </div>
        <div className="inv-switch">
          <button aria-label="图鉴视图" aria-pressed={!list} onClick={()=>display(false)}><LayoutGrid size={18}/></button>
          <button aria-label="列表视图" aria-pressed={list} onClick={()=>display(true)}><List size={19}/></button>
        </div>
        <button className="inv-flip" aria-label={list?'图鉴视图':'列表视图'} onClick={()=>display(!list)}>{list?<LayoutGrid size={18}/>:<List size={20}/>}</button>
      </div>}
      {tab==='expiry'&&<button className="inv-new" onClick={()=>openCaptureSheet({mode:'pro',type:'consumable'})}><Plus size={17}/>录入效期</button>}
    </div>
    {(q||tab==='all'&&filters)&&<div className="inv-chips">
      {q&&<button onClick={()=>setQ('')}>搜索 · {q}<X size={14}/></button>}
      {tab==='all'&&filters&&<button onClick={reset}>{[category,status==='idle'?'闲置':status?'在用':'',['','价值从高到低','最近购入','名称顺序'][order]].filter(Boolean).join(' · ')}<X size={14}/></button>}
    </div>}
    {tab==='all'&&(shown.length?<div className={list?'inv-list':'inv-grid'}>
      {shown.map(item=><Item key={item.id} item={item} hidden={hidden} compact={list}/>)}
    </div>:empty(!!q||filters))}
    {tab==='spatial'&&<>
      <div className="inv-locations no-scrollbar">
        {['',...rooms.map(([r])=>r)].map(r=><button key={r} aria-pressed={r===room} onClick={()=>setRoom(r)}>
          <img src={getRoomIconPath(r)} alt=""/>{r||'全部空间'}<small>{found.filter(a=>!r||a.location.room===r).length}</small>
        </button>)}
      </div>
      {found.some(a=>!room||room===a.location.room)?<div className="inv-map">
        {groupBy(found.filter(a=>!room||room===a.location.room),a=>a.location.space+' / '+a.location.room).map(([name,items])=>
          <section className="panel" key={name}>
            <h2><img alt="" src={getRoomIconPath(items[0].location.room)}/>{name}<small>{items.length} 项</small></h2>
            {groupBy(items,a=>a.location.container).map(([title,stored])=><div key={title}>
              <h3><MapPin size={15}/>{title}</h3>
              {stored.map(a=><Item key={a.id} item={a} hidden={hidden}/>)}
            </div>)}
          </section>)}
      </div>:empty(!!q||!!room)}
    </>}
    {tab==='expiry'&&<>
      <div className="inv-period">{states.map((s,i)=><button key={s} aria-pressed={i===period} onClick={()=>periodTo(i)}>
        {s}<b>{food.filter(a=>!i||groupFor(a)===i).length}</b></button>)}</div>
      {due.length?<div className="inv-list inv-dates">
        {due.map(item=><div key={item.id}>
          <Item item={item} hidden={hidden} compact/>
          {byDate(item)<0&&<button onClick={()=>attemptTakeOutAsset(item)}>处理</button>}
        </div>)}
      </div>:empty(!!period||!!q)}
    </>}
  </div>
}
