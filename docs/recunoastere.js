'use strict'
const symbols=(()=>{
  // The network matches antreneaza.py. Only the visible ink goes into the classifier.
  const parameters=new Float32Array(Uint8Array.from(atob(digitWeights),c=>c.charCodeAt(0)).buffer)
  let offset=0
  function take(count){
    const from=offset
    offset+=count
    return parameters.subarray(from,offset)
  }
  function convolution(channels,outputs,size){
    const weights=take(outputs*channels*25),bias=take(outputs)
    const n=(size-4)/2
    return input=>{
      const pooled=new Float32Array(outputs*n*n)
      for(let f=0;f<outputs;f++){
        for(let y=0;y<2*n;y++)for(let x=0;x<2*n;x++){
          let value=bias[f],k=f*channels*25
          for(let c=0;c<channels;c++){
            for(let dy=0;dy<5;dy++){
              let i=(c*size+y+dy)*size+x
              for(let dx=0;dx<5;dx++)value+=input[i++]*weights[k++]
            }
          }
          const dest=(f*n+(y>>1))*n+(x>>1)
          if(value>pooled[dest])pooled[dest]=value
        }
      }
      return pooled
    }
  }
  function linear(n,m,relu){
    const weights=take(n*m),bias=take(m)
    return input=>bias.map((v,i)=>{
      for(let j=0;j<n;j++)v+=weights[i*n+j]*input[j]
      return relu?Math.max(0,v):v
    })
  }
  const layers=[convolution(1,12,28),convolution(12,24,12),linear(384,64,true),linear(64,14,false)]
  function predict(input){
    const scores=layers.reduce((v,layer)=>layer(v),input)
    const best=Math.max(...scores)
    const confidence=1/scores.reduce((a,s)=>a+Math.exp((s-best)/1.45),0)
    return {char:'0123456789+−=?'[scores.indexOf(best)],confidence}
  }
  function read(ink,box){
    const {x,y,w,h}=box
    if(h<4&&w<4 || w*h<30 || w>85 || h>85)return '?'
    if(w>=10 && w/h>3.5)return '−'
    if(h>=14 && w/h<.19)return '1'
    const tile=document.createElement('canvas')
    tile.width=tile.height=28
    const c=tile.getContext('2d')
    const scale=20/Math.max(w,h)
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    c.imageSmoothingQuality='high'
    c.drawImage(ink,x,y,w,h,Math.floor((28-width)/2),Math.floor((28-height)/2),width,height)
    const pixels=c.getImageData(0,0,28,28).data
    const sample=Float32Array.from({length:784},(_,i)=>pixels[4*i+3]/255)
    if(sample.reduce((sum,v)=>sum+v,0)>width*height*.84 && w/h>.35)return '?'
    const {char,confidence}=predict(sample)
    if(confidence<.88 || char==='?' || (char==='−' && w<2*h))return '?'
    return char
  }
  return {predict,read}
})()
