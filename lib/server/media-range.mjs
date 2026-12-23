import {createReadStream} from 'node:fs';

// La lecture partielle permet au navigateur de connaître la durée et de chercher
// dans un audio sans télécharger de nouveau le fichier entier.
export function mediaByteRange(header,size){
  const match=String(header).match(/^bytes=(\d*)-(\d*)$/);
  if(!match||!size||!match[1]&&!match[2])return null;
  let start,end;
  if(!match[1]){
    const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return null;
    start=Math.max(0,size-suffix);end=size-1;
  }else{
    start=Number(match[1]);end=match[2]?Number(match[2]):size-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return null;
    end=Math.min(end,size-1);
  }
  return {start,end,length:end-start+1};
}
export function serveMediaFile(request,response,file,fileStat,headers){
  const rangeHeader=request.headers.range;
  const ifRange=request.headers['if-range'];
  const mayRange=!ifRange || (!String(ifRange).startsWith('W/') && ifRange===headers.etag) ||
    Number.isFinite(Date.parse(ifRange)) && Date.parse(ifRange)>=Math.floor(fileStat.mtimeMs/1000)*1000;
  const mediaHeaders={...headers,'accept-ranges':'bytes','content-length':fileStat.size};
  if(request.method==='HEAD'){
    response.writeHead(200,mediaHeaders);response.end();return;
  }
  let bounds=null;
  if(rangeHeader&&mayRange){
    bounds=mediaByteRange(rangeHeader,fileStat.size);
    if(!bounds){response.writeHead(416,{...mediaHeaders,'content-range':`bytes */${fileStat.size}`,'content-length':0});response.end();return;}
    mediaHeaders['content-range']=`bytes ${bounds.start}-${bounds.end}/${fileStat.size}`;
    mediaHeaders['content-length']=bounds.length;
  }
  response.writeHead(bounds?206:200,mediaHeaders);
  const stream=createReadStream(file,bounds?{start:bounds.start,end:bounds.end}:undefined);
  stream.on('error',error=>response.destroy(error));
  response.on?.('close',()=>stream.destroy());
  stream.pipe(response);
}
