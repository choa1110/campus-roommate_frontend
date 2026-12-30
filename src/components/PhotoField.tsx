import { useState } from 'react'
import { View, TouchableOpacity, Text, Image, Modal, SafeAreaView } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import Ionicons from '@expo/vector-icons/Ionicons'
import { color, ui } from './Campus'

type Props = { photo?:string|null; avatar?:boolean; change:(data:string|null)=>Promise<void>|void }
export default function PhotoField({photo,avatar=false,change}:Props){
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [zoom,setZoom] = useState(false)
  const uri = photo ? 'data:image/'+(photo.startsWith('iVBOR')?'png':'jpeg')+';base64,'+photo : ''
  async function select(remove=false) {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      if (remove) { await change(null); return }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes:['images'], allowsEditing:true, aspect:avatar?[1,1]:[4,3], quality:0.7, base64:true
      })
      if (result.canceled) return
      const asset = result.assets[0]
      if (asset.base64 && !/^(?:iVBOR|\/9j\/)/.test(asset.base64)) {
        setError('JPG 또는 PNG 파일을 선택해 주세요.')
        return
      }
      if (!asset.base64 || asset.base64.length>4200000 || asset.width*asset.height>16000000) {
        setError('3MB 이하의 작은 JPG 또는 PNG 사진을 선택해 주세요.')
        return
      }
      await change(asset.base64)
    } catch { setError('사진을 저장하지 못했어요. 파일과 연결을 확인해 주세요.') }
    finally { setBusy(false) }
  }
  return <View style={{gap:8}}>
    {!avatar && (photo ? <>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="대표 사진 크게 보기" onPress={()=>setZoom(true)}>
        <Image source={{uri}} style={{height:190,borderRadius:15,width:'100%'}}/>
        <Text style={[ui.note,{marginTop:6}]}>눌러서 전체 사진 확인 · {Math.ceil(photo.length*0.75/1024)} KB</Text>
      </TouchableOpacity>
      <Modal visible={zoom} onRequestClose={()=>setZoom(false)} animationType="fade">
        <SafeAreaView style={{flex:1,backgroundColor:'#102830'}}>
          <TouchableOpacity accessibilityRole="button" onPress={()=>setZoom(false)} style={{alignSelf:'flex-end',padding:20}}>
            <Text style={{color:'white',fontWeight:'700'}}>닫기</Text>
          </TouchableOpacity>
          <Image resizeMode="contain" source={{uri}} style={{flex:1,width:'100%'}}/>
        </SafeAreaView>
      </Modal>
    </> : <Text style={ui.note}>JPG 또는 PNG · 최대 3MB · 사진 속 연락처나 호실은 가려 주세요.</Text>)}
    <View style={ui.wrap}>
      <TouchableOpacity disabled={busy} style={[ui.row,{padding:11,borderRadius:12,backgroundColor:color.pale}]} onPress={()=>select()}>
        <Ionicons name="camera-outline" size={19} color={color.teal}/>
        <Text style={{fontWeight:'700',color:color.teal}}>{busy?'저장 중…':avatar?'프로필 사진 변경':photo?'다른 사진 선택':'대표 사진 추가'}</Text>
      </TouchableOpacity>
      {!!photo && <TouchableOpacity disabled={busy} onPress={()=>select(true)} style={{padding:12}}><Text style={ui.note}>삭제</Text></TouchableOpacity>}
    </View>
    {!!error && <Text accessibilityRole="alert" style={{color:'#AB3448'}}>{error}</Text>}
  </View>
}
