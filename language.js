'use strict'
const harborEnglish=document.documentElement.lang==='en'
const harborTerms=new RegExp(Object.keys(harborStrings).sort((a,b)=>b.length-a.length)
  .map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu')
function harborText(text){
  if(!harborEnglish||!/[一-鿿]/u.test(text))return text
  return text.replace(harborTerms,(word,at,src)=>{
    const left=src[at-1]||'',right=src[at+word.length]||''
    return (/[a-zA-Z0-9]/.test(left)?' ':'')+harborStrings[word]+(/[a-zA-Z0-9一-鿿]/u.test(right)?' ':'')
  }).replace(/。/g,'. ').replace(/[，、]/g,', ').replace(/：/g,': ').replace(/？/g,'?')
    .replace(/（/g,' (').replace(/）/g,')').replace(/[「」]/g,'"').replace(/　/g,' ')
}
const harborConfirm=text=>window.confirm(harborText(text))
const harborPrompt=(text,value='')=>window.prompt(harborText(text),value)
;(()=>{
  const select=document.getElementById('language')
  const choice=document.documentElement.dataset.choice
  select.value=choice
  select.onchange=async()=>{
    if(!confirm(harborEnglish?'Reload the interface? Unsaved edits will be lost.':'切换语言将刷新界面，未保存的编辑会丢失。继续吗？')){
      select.value=choice
      return
    }
    try{await api('language',select.value);location.reload()}
    catch(e){select.value=choice;alert(harborText(e.message))}
  }
  if(!harborEnglish)return
  const attrs=['title','placeholder','aria-label','alt']
  function translate(node){
    const el=node.nodeType===3?node.parentElement:node
    if(!el||el.nodeType!==1||el.closest('script,style,pre,code,textarea,[translate=no],.language'))return
    if(node.nodeType===3){
      const value=harborText(node.data)
      if(value!==node.data)node.data=value
      return
    }
    for(const key of attrs){
      const v=el.getAttribute(key)
      if(v&&v!==harborText(v))el.setAttribute(key,harborText(v))
    }
    for(const child of node.childNodes)translate(child)
  }
  translate(document.body)
  new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='childList'){
        for(const node of record.addedNodes)translate(node)
      }else translate(record.target)
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs})
})()
