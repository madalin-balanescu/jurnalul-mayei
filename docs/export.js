import {PDFDocument,PageSizes,pushGraphicsState,popGraphicsState,drawObject,scale,translate} from './pdf-lib.js'

const [height,width] = PageSizes.A4
const mm = 72/25.4
const left = 18*mm
const printWidth = width-left-12*mm
const inkWidth = 2400
const inkHeight = 960
const sheetHeight = 1480

function star(ctx,x,y,r){
  ctx.beginPath()
  for(let i=0;i<10;i++){
    const angle = Math.PI*i/5-Math.PI/2
    const radius = i%2 ? r*.5 : r
    ctx.lineTo(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius)
  }
  ctx.closePath()
  ctx.fillStyle = '#e9a226'
  ctx.fill()
}

function renderSheet(ctx,entry,index,total){
  const ink = preview(entry.day-1,0,JSON.parse(entry.ink),inkWidth)
  if(!ink) throw Error('Empty journal entry')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0,0,inkWidth,sheetHeight)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#80345b'
  ctx.font = '44px Nunito, sans-serif'
  ctx.fillText('ZIUA '+entry.day,4,58)
  ctx.textAlign = 'right'
  ctx.fillText(entry.date,inkWidth-4,58)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#38244e'
  let size = 94
  do{
    ctx.font = size+'px Nunito, sans-serif'
    size -= 2
  }while(size>48 && ctx.measureText(entry.title).width>inkWidth-170)
  ctx.fillText(entry.title,0,185,inkWidth-170)
  star(ctx,inkWidth-62,144,54)
  const top = 260
  for(let row=0;row<6;row++){
    const y = top+row*inkHeight/6
    ctx.fillStyle = '#d5e0ef'
    ctx.fillRect(0,y+72,inkWidth,3)
    ctx.fillStyle = '#90afd4'
    ctx.fillRect(0,y+134,inkWidth,4)
  }
  ctx.fillStyle = '#edb4b8'
  ctx.fillRect(96,top,3,inkHeight)
  ctx.drawImage(ink,0,top)
  ink.width = ink.height = 0
  ctx.fillStyle = '#ddcde2'
  ctx.fillRect(0,1350,inkWidth,3)
  ctx.font = '42px Nunito, sans-serif'
  ctx.fillStyle = '#6f527c'
  ctx.fillText('Jurnalul Mayei   ·   Clasa I',0,1440)
  ctx.textAlign = 'right'
  ctx.fillText(index+' / '+total,inkWidth-4,1440)
}

// Keep only the compressed RGB data in the PDF as the next sheet is rendered.
async function addSheet(doc,ctx){
  const rgba = ctx.getImageData(0,0,inkWidth,sheetHeight).data
  let j = 0
  for(let i=0;i<rgba.length;i+=4){
    rgba[j++] = rgba[i]
    rgba[j++] = rgba[i+1]
    rgba[j++] = rgba[i+2]
  }
  const bytes = new Uint8Array(rgba.buffer,0,j)
  const props = {Type:'XObject',Subtype:'Image',Width:inkWidth,Height:sheetHeight,
    ColorSpace:'DeviceRGB',BitsPerComponent:8}
  let stream
  if(typeof CompressionStream==='function'){
    const compressed = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))
    const data = await new Response(compressed).arrayBuffer()
    stream = doc.context.stream(new Uint8Array(data),{...props,Filter:'FlateDecode'})
  }else{
    stream = doc.context.flateStream(bytes,props)
  }
  const page = doc.addPage([width,height])
  const ref = page.node.newXObject('Sheet',doc.context.register(stream))
  const printHeight = printWidth*sheetHeight/inkWidth
  page.pushOperators(pushGraphicsState(),translate(left,(height-printHeight)/2),
    scale(printWidth,printHeight),drawObject(ref),popGraphicsState())
}

export async function makeJournal(entries,report){
  const doc = await PDFDocument.create()
  doc.setTitle('Jurnalul Mayei · Clasa I')
  doc.setAuthor('Maya')
  doc.setLanguage('ro-RO')
  const cover = await fetch('./coperta.png')
  if(!cover.ok) throw Error('Missing cover')
  const image = await doc.embedPng(await cover.arrayBuffer())
  const h = printWidth*image.height/image.width
  doc.addPage([width,height]).drawImage(image,{x:left,y:(height-h)/2,width:printWidth,height:h})
  await image.embed()
  await document.fonts.load('44px Nunito','Jurnalul Mayei ăâîșț ȘȚ')
  const sheet = document.createElement('canvas')
  sheet.width = inkWidth
  sheet.height = sheetHeight
  const ctx = sheet.getContext('2d',{alpha:false,willReadFrequently:true})
  for(const [index,entry] of entries.entries()){
    report('Pregătesc fila '+(index+1)+' din '+entries.length+'…')
    await new Promise(resolve=>setTimeout(resolve,0))
    renderSheet(ctx,entry,index+1,entries.length)
    await addSheet(doc,ctx)
  }
  sheet.width = sheet.height = 0
  return new Blob([await doc.save()],{type:'application/pdf'})
}
