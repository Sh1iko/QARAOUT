import type {Difficulty} from './levels.ts'
import {tr} from './i18n.ts'

export const skins=[
  {get name(){return tr('Техник','Техник','Technician')},color:'#ee8a36',price:0},
  {get name(){return tr('Полюс','Полюс','Polar')},color:'#62e1e2',price:40},
  {get name(){return tr('Құтқарушы','Спасатель','Rescuer')},color:'#f35043',price:65},
  {get name(){return tr('Аяз','Мороз','Frost')},color:'#f5f3d9',price:100}
]
export const reward=(index:number,difficulty:Difficulty,log:boolean)=>35+index*10+difficulty*20+(log?15:0)
export class Profile{
  tokens=0
  cells=1
  lures=1
  skin=0
  owned=[0]
  opened=0
  next=0
  done=false
  constructor(name:string){
    const key='qaraout.save.1.'+name.toLowerCase()
    try{
      const record=JSON.parse(localStorage.getItem(key)??'null')
      if(record&&skins[record.skin]&&[0,1,2].includes(record.next)&&Array.isArray(record.owned)){
        for(const k of ['tokens','cells','lures','opened','next','skin'] as const){
          if(Number.isSafeInteger(record[k])&&record[k]>=0)this[k]=record[k]
        }
        this.opened=Math.min(2,this.opened)
        this.owned=record.owned
        this.done=!!record.done
      }
    }catch{}
    this.save=()=>{try{localStorage.setItem(key,JSON.stringify(this))}catch{}}
  }
  save:()=>void
  complete(index:number,difficulty:Difficulty,log:boolean){
    const amount=reward(index,difficulty,log)
    this.tokens+=amount
    this.opened=Math.max(this.opened,Math.min(index+1,2))
    this.next=index===2?0:index+1
    if(index===2)this.done=true
    this.save()
    return amount
  }
  buy(item:'cells'|'lures'|number){
    const price=typeof item==='number'?this.owned.includes(item)?0:skins[item].price:item==='cells'?10:15
    if(price>this.tokens)return false
    this.tokens-=price
    if(typeof item==='number'){
      if(!this.owned.includes(item))this.owned.push(item)
      this.skin=item
    }else this[item]++
    this.save()
    return true
  }
}
