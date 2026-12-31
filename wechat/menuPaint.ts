import {foods} from "../src/core/game"
import {skins,type Skin} from "../src/core/skins"
import type {record} from "./ports"
import type {Layout,Button} from "./layout"
import {helpTitles,type Menu} from "./menu"
import {treat} from "./treats"

interface Brush{
 label:(text:string,x:number,y:number,font?:number,color?:string,max?:number)=>void
 panel:(x:number,y:number,w:number,h:number,r:number,color:string)=>void
 preview:(s:Skin,x:number,y:number,r:number)=>void
}
const ink="#194737",tea="#8a401a"
const tips=[
 ["在棋盘滑动转向，不能直接掉头","吃一颗长一格，填满棋盘获胜","撞墙或撞到自己会结束本局","点加速开关，最多约 3 秒","停用约 9 秒回满能量","点暂停可继续、重开或回首页","切到后台会暂停，回来手动继续"],
 ["基础补给","下一次连击限时 6 秒","减速 4 秒","基础分翻倍 5 秒"],
 ["一次得 5 币","护身一次，遇险选方向","回满并自动加速 3 秒","5 秒消失，缩尾最多 2 格"],
 ["4 秒内再吃可连击，樱桃后 6 秒","每级多 5 分，最多加 20 分","每 5 颗有机会触发 8 秒惊喜","丰收金币翻倍，花雨每颗加 10 分","幸运星让新食物变成星形糖","金币换皮肤，外观不影响速度","最高分、金币和设置自动存本机","重进回首页，不续上局"]
]
export function paintMenu(c:CanvasRenderingContext2D,l:Layout,menu:Menu,p:typeof record,buttons:Button[],brush:Brush){
 const {mid,top,bottom,width}=l
 const left=mid-width/2
 const {label,panel,preview}=brush
 const {data}=p
 const warning=p.changed()?"存档已更改，请重新进入":!p.available()?"存档不可用 · 仅本次有效":""
 const page=menu.page
 const item=menu.pending
 const title=item?"确认购买":page==="玩法"?helpTitles[menu.help]:page==="衣橱"?"我的衣橱":"游戏设置"
 label(title,mid,top+16,23)
 const wallet="余额 "+data.coins+" 币"
 label(warning||(page==="衣橱"?wallet:page==="玩法"?"玩法  "+(menu.help+1)+" / "+helpTitles.length:"设置自动保存在本机"),mid,top+44,15,warning?tea:ink)
 if(page==="衣橱"&&!item){
 label(warning?wallet:menu.notice||"点选皮肤 · 已拥有的可直接装备",mid,top+64,13,tea)
 for(const b of buttons){
 const skin=skins.find(s=>s[0]===b.action)
 if(!skin)continue
 const [id,name,cost]=skin
 const active=data.equipped===id,owned=data.owned.includes(id)
 const detail=active?"已装备":owned?"点选装备":cost+" 币"+(cost>data.coins?" · 差 "+(cost-data.coins):"")
 const x=b.x+b.w/2
 panel(b.x,b.y+3,b.w,b.h,12,active?"#57a482":"#d6d5b4")
 panel(b.x,b.y,b.w,b.h,12,active?"#c8f0d8":owned?"#ecf7e6":"#ffebbf")
 const r=Math.min(19,b.h*.164,b.w*.12)
 preview(skin,x+r*.45,b.y+b.h*.25,r)
 label(name,x,b.y+b.h*.56,Math.min(17,b.h*.25),ink,b.w-6)
 label(detail,x,b.y+b.h*.82,Math.min(14,b.h*.22),owned?ink:tea,b.w-8)
 }
 const last=buttons[skins.length-1]
 label("已收集",mid+5+last.w/2,last.y+last.h*.34,14)
 label(data.owned.length+" / "+skins.length,mid+5+last.w/2,last.y+last.h*.67,19)
 }else if(item||page==="设置"){
 const y=top+68,h=bottom-y-(item?70:130)
 const skin=item??skins.find(s=>s[0]===data.equipped)??skins[0]
 panel(left,y,width,h,18,"#def3da")
 const r=Math.min(h*.16,width*.125,46)
 preview(skin,mid+r*.65,y+h*.32,r)
 label(item?skin[1]+" · "+skin[2]+" 币":"声音与动画",mid,y+h*.61,20)
 label(item?wallet+" → "+(data.coins-skin[2])+" 币":"静音会停止所有提示音",mid,y+h*.76,15)
 label(item?"购买后立即装备":"减少动态会关闭呼吸和浮动效果",mid,y+h*.89,14,tea,width-12)
 }else{
 const lines=tips[menu.help]
 const guide=menu.help===1||menu.help===2
 const area=bottom-top-134
 const dy=Math.min(guide?90:52,area/lines.length)
 const y=top+60+(area-lines.length*dy)/2
 lines.forEach((text,i)=>{
 const cy=y+(i+.5)*dy
 panel(left,cy-dy/2+3,width,dy-6,12,i%2?"#ffefc9":"#e2f3db")
 if(!guide){label(text,mid,cy,15,ink,width-12);return}
 const food=foods[i+(menu.help-1)*4]
 const tx=mid+20
 treat(c,food?.name??"炸弹",left+24,cy,16)
 label(food?food.name+" · "+food.points+" 分 · "+food.coins+" 币":"炸弹 · 最短时最多扣 10 分",tx,cy-11,15,ink,width-56)
 label(text,tx,cy+11,14,tea,width-56)
 })
 }
 for(const b of buttons){
 if(skins.some(([id])=>id===b.action))continue
 const a=b.action
 const toggle=a==="静音"||a==="减少动态"
 const on=a==="静音"?data.muted:data.reduceMotion
 const text=toggle?a+" · "+(on?"开":"关"):a==="取消购买"?"取消":a
 const dark=toggle?on:a==="返回"||a==="确认购买"
 panel(b.x,b.y+3,b.w,b.h,14,"#a2c8a4")
 panel(b.x,b.y,b.w,b.h,14,dark?"#10614a":"#ffdf91")
 label(text,b.x+b.w/2,b.y+b.h/2,16,dark?"white":ink,b.w-12)
 }
}
