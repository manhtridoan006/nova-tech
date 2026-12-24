// Music state is non-sensitive and scoped to this shop / one browsing tab.
export const fileOK=s=>typeof s==="string"&&/^[a-zA-Z0-9_-]{1,80}\.(mp3|ogg)$/.test(s);
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function normalizeState(raw){
  if(!raw||!fileOK(raw.file))return null;
  const time=Number(raw.time),volume=Number(raw.volume),updated=Number(raw.updated);
  return {file:raw.file,time:Number.isFinite(time)?clamp(time,0,86400):0,
    volume:Number.isFinite(volume)?clamp(volume,0,100):35,playing:raw.playing===true,
    updated:Number.isFinite(updated)?updated:0};
}
export function selectTrack(list,saved){
  const index=list.findIndex(t=>t.file===saved?.file);
  return index<0?{index:0,time:0,playing:false}:{index,time:saved.time,playing:saved.playing};
}
export function resumeTime(time,duration){
  return Number.isFinite(duration)&&duration>0?Math.max(0,Math.min(time,Math.max(0,duration-.25))):Math.max(0,time);
}
export function popActive(record,now=Date.now()){
  return record?.status==="open"&&Number.isFinite(record.at)&&now-record.at>=0&&now-record.at<90000;
}

export function nextMusicIndex(index,count,delta,modes,ended=false,random=Math.random){
  if(count<1)return -1;
  if(ended&&modes.repeat==="one")return index;
  if(ended&&modes.repeat==="off"&&index===count-1&&!modes.shuffle)return -1;
  if(modes.shuffle&&delta>0){
    if(count===1)return ended&&modes.repeat==="off"?-1:index;
    const next=Math.floor(random()*(count-1));return next>=index?next+1:next;
  }
  return (index+delta+count)%count;
}
