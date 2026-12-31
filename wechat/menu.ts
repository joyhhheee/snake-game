import {skins,type Skin} from "../src/core/skins"
import {record,sound,stop} from "./ports"

export type Page="衣橱"|"设置"|"玩法"
export type MenuAction=Page|Skin[0]|"返回"|"确认购买"|"取消购买"|"上一页"|"下一页"|"静音"|"减少动态"
export interface Menu{
 page:Page|null
 pending:Skin|null
 notice:string
 help:number
}
export const menu:Menu={page:null,pending:null,notice:"",help:0}
export const helpTitles=["怎么玩","果园图鉴","惊喜与危险","奖励与存档"]
export function navigate(action:MenuAction){
 const data=record.data
 if(menu.pending){
 const item=menu.pending
 menu.pending=null
 if(action==="确认购买"&&!data.owned.includes(item[0])&&data.coins>=item[2]){
 record.select(item,true)
 if(data.equipped===item[0]){
 menu.notice="已购买并装备"+item[1]
 sound("buy")
 }
 }
 return
 }
 menu.notice=""
 switch(action){
 case "衣橱":case "玩法":case "设置":
 menu.page=action;menu.help=0;return
 case "返回":menu.page=null;return
 case "上一页":case "下一页":
 menu.help=(menu.help+helpTitles.length+(action==="下一页"?1:-1))%helpTitles.length;return
 case "静音":case "减少动态":
 record.toggle(action==="静音"?"muted":"reduceMotion")
 if(data.muted)stop()
 return
 default:{
 const item=skins.find(s=>s[0]===action)
 if(!item||menu.page!=="衣橱")return
 const [id,name,price]=item
 if(data.owned.includes(id)){
 if(data.equipped!==id)record.select(item)
 if(data.equipped===id)menu.notice="已装备"+name
 }else if(data.coins<price)menu.notice=name+"还差 "+(price-data.coins)+" 币"
 else menu.pending=item
 }
 }
}
