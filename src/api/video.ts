import api from './axios'
import axios from 'axios'

export async function uploadVideo(id:number, uri:string, progress:(message:string)=>void) {
  const base='/api/houses/'+id
  progress('파일 확인 중…')
  try {
    const blob=await (await fetch(uri)).blob()
    if(!blob.size || blob.size>50*1024*1024 || (blob.type && blob.type!=='video/mp4'))
      throw Error('MP4 required')
    const {data:url}=await api.post(base+'/video-upload-url',null,{params:{extension:'mp4',bytes:blob.size}})
    if(typeof url!=='string' || !url.startsWith('https://')) throw Error('Invalid target')
    progress('영상 업로드 중…')
    // Keep authentication interceptors on the application client only.
    await axios.put(url,blob,{headers:{'Content-Type':'video/mp4'},timeout:120000,withCredentials:false})
    progress('접수 확인 중…')
    await api.post(base+'/video-complete')
  } finally { progress('') }
}
