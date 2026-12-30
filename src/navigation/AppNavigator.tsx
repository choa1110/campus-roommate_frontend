import {useState,useEffect} from 'react'
import LibraryScreen,{InboxScreen} from '../screens/LibraryScreen'
import {useInbox} from '../api/library'
import { Enrollment } from '../components/CampusEmail'
import SavedHousesScreen from '../screens/SavedHousesScreen'
import SettingsScreen from '../screens/SettingsScreen'
import { NavigationContainer, getStateFromPath } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, View, Text } from 'react-native'
import * as Linking from 'expo-linking'

import { useAuth } from '../contexts/AuthContext'

import LoginScreen from '../screens/LoginScreen'
import HomeScreen from '../screens/HomeScreen'
import ProfileScreen from '../screens/ProfileScreen'

import HouseListScreen from '../screens/houses/HouseListScreen'
import HouseDetailScreen from '../screens/houses/HouseDetailScreen'
import HouseCreateScreen from '../screens/houses/HouseCreateScreen'

import RoommateListScreen from '../screens/roommates/RoommateListScreen'
import RoommateDetailScreen from '../screens/roommates/RoommateDetailScreen'
import RoommateCreateScreen from '../screens/roommates/RoommateCreateScreen'
import RoommateEditScreen from '../screens/roommates/RoommateEditScreen'

import FreeListScreen from '../screens/free/FreeListScreen'
import FreeDetailScreen from '../screens/free/FreeDetailScreen'
import FreeCreateScreen from '../screens/free/FreeCreateScreen'

import ChatRoomScreen from '../screens/ChatRoomScreen'
import ChatListScreen from '../screens/chat/ChatListScreen'
import MyPostsScreen from '../screens/MyPostsScreen'

const COLORS = {
  navy: '#104C49',
  blue: '#087567',
  light: '#DDF4E9',
}

export type RootStackParamList = {
  Login: undefined
  Main: undefined
  ChatRoom: { roomId: number; roomTitle?: string }
}

export type HomeStackParamList = {
  Home: undefined
  Search: undefined
  Inbox: undefined
  Bookmarks: undefined
  HouseDetail: { id: number }
  RoommateDetail: { id: number }
  FreeDetail: { id: number }
  RoommateEdit: { post: any }
}

export type HouseStackParamList = {
  HouseList: undefined
  HouseDetail: { id: number }
  HouseCreate: undefined
  ChatRoom: { roomId: number; roomTitle?: string }
}

export type RoommateStackParamList = {
  RoommateList: undefined
  RoommateDetail: { id: number }
  RoommateCreate: undefined
  RoommateEdit: { post: any }
}

export type FreeStackParamList = {
  FreeList: undefined
  FreeDetail: { id: number }
  FreeCreate: undefined
}

export type ProfileStackParamList = {
  ProfileMain: undefined;
  Bookmarks: undefined;
  Inbox: undefined;
  MyPosts: undefined;
  SavedHouses: { kind: 'favorites' | 'recent' };
  Settings: undefined;
  RoommateEdit: { post: any };
  RoommateDetail: { id: number };
  FreeDetail: { id: number };
  HouseDetail: { id: number };
}

const RootStack = createNativeStackNavigator<RootStackParamList>()
const Tab = createBottomTabNavigator()
const HomeStack = createNativeStackNavigator<HomeStackParamList>()
const HouseStack = createNativeStackNavigator<HouseStackParamList>()
const RoommateStack = createNativeStackNavigator<RoommateStackParamList>()
const FreeStack = createNativeStackNavigator<FreeStackParamList>()
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>()
const ChatListStack = createNativeStackNavigator()

const HEADER_OPTS = {
  headerStyle: { backgroundColor: '#104C49' },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' as const },
}

const linking = {
  // Browser pathnames encode Korean tab names. Leave parameters and query strings intact.
  getStateFromPath(path:string, options:Parameters<typeof getStateFromPath>[1]) {
    const normalized = path.replace(/^(\/?)([^/?#]+)/, (raw, slash, tab) => {
      try {
        const name = decodeURIComponent(tab)
        return ['홈','매물','룸메이트','자유게시판','채팅','프로필'].includes(name) ? slash + name : raw
      } catch { return raw }
    })
    return getStateFromPath(normalized, options)
  },
  prefixes: [Linking.createURL('/')],
  config: {
    screens: {
      Main: {
        path: '',
        screens: {
          홈: {path:'', screens:{Home:'',Search:'search',Inbox:'inbox',Bookmarks:'saved'}},
          매물: {path:'매물', screens:{HouseList:'HouseList'}},
          룸메이트: {path:'룸메이트', screens:{RoommateList:'RoommateList'}},
          자유게시판: {path:'자유게시판', screens:{FreeList:'FreeList'}},
          채팅: {path:'채팅', screens:{ChatList:'ChatList'}},
          프로필: {path:'프로필', screens:{ProfileMain:'ProfileMain',Settings:'Settings',SavedHouses:'SavedHouses',MyPosts:'MyPosts'}},
        },
      },

      ChatRoom: {
        path: 'chat/:roomId/:roomTitle?',
        parse: {
          roomId: (id: string) => Number(id),
          roomTitle: (title: string) => decodeURIComponent(title),
        },
      },

      Login: 'login',
    },
  },
}

function HomeStackNav() {
  return (
    <HomeStack.Navigator screenOptions={HEADER_OPTS} initialRouteName="Home">
      <HomeStack.Screen name="Home"  component={HomeScreen} options={{ title: 'UniHouse' }} />
      <HomeStack.Screen name="Search" component={LibraryScreen} options={{title:'통합 검색'}}/>
      <HomeStack.Screen name="Inbox" component={InboxScreen} options={{title:'알림 센터'}}/>
      <HomeStack.Screen name="Bookmarks" component={LibraryScreen} options={{title:'관심 글'}}/>
      <HomeStack.Screen name="HouseDetail" component={HouseDetailScreen} options={{ title: '매물 상세' }} />
      <HomeStack.Screen name="RoommateDetail" component={RoommateDetailScreen} options={{ title: '룸메이트 구인' }} />
      <HomeStack.Screen name="RoommateEdit" component={RoommateEditScreen} options={{ title: '글 수정' }} />
      <HomeStack.Screen name="FreeDetail" component={FreeDetailScreen} options={{ title: '자유게시판' }} />
    </HomeStack.Navigator>
  )
}

function HouseStackNav() {
  return (
    <HouseStack.Navigator screenOptions={HEADER_OPTS}>
      <HouseStack.Screen name="HouseList" component={HouseListScreen} options={{ title: '매물 찾기' }} />
      <HouseStack.Screen name="HouseDetail" component={HouseDetailScreen} options={{ title: '매물 상세' }} />
      <HouseStack.Screen name="HouseCreate" component={HouseCreateScreen} options={{ title: '매물 등록' }} />
    </HouseStack.Navigator>
  )
}

function RoommateStackNav() {
  return (
    <RoommateStack.Navigator screenOptions={HEADER_OPTS}>
      <RoommateStack.Screen name="RoommateList" component={RoommateListScreen} options={{ title: '룸메이트 구인' }} />
      <RoommateStack.Screen name="RoommateDetail" component={RoommateDetailScreen} options={{ title: '글 상세' }} />
      <RoommateStack.Screen name="RoommateCreate" component={RoommateCreateScreen} options={{ title: '글 작성' }} />
      <RoommateStack.Screen name="RoommateEdit" component={RoommateEditScreen} options={{ title: '글 수정' }} />
    </RoommateStack.Navigator>
  )
}

function FreeStackNav() {
  return (
    <FreeStack.Navigator screenOptions={HEADER_OPTS}>
      <FreeStack.Screen name="FreeList" component={FreeListScreen} options={{ title: '자유게시판' }} />
      <FreeStack.Screen name="FreeDetail" component={FreeDetailScreen} options={{ title: '글 상세' }} />
      <FreeStack.Screen name="FreeCreate" component={FreeCreateScreen} options={{ title: '글 작성' }} />
    </FreeStack.Navigator>
  )
}

function ProfileStackNav() {
  return (
    <ProfileStack.Navigator screenOptions={HEADER_OPTS}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} options={{ title: '내 프로필' }} />
      <ProfileStack.Screen name="Inbox" component={InboxScreen} options={{title:'알림 센터'}}/>
      <ProfileStack.Screen name="Bookmarks" component={LibraryScreen} options={{title:'관심 글'}}/>
      <ProfileStack.Screen name="SavedHouses" component={SavedHousesScreen}
        options={({ route }) => ({ title: route.params.kind === 'favorites' ? '관심 매물' : '최근 본 매물' })} />
      <ProfileStack.Screen name="Settings" component={SettingsScreen} options={{ title: '앱 설정' }} />
      <ProfileStack.Screen name="RoommateEdit" component={RoommateEditScreen} options={{ title: '글 수정' }} />
      <ProfileStack.Screen name="MyPosts" component={MyPostsScreen} options={{ title: '내가 쓴 글' }} />
      <ProfileStack.Screen name="RoommateDetail" component={RoommateDetailScreen} options={{ title: '글 상세' }} />
      <ProfileStack.Screen name="FreeDetail" component={FreeDetailScreen} options={{ title: '글 상세' }} />
      <ProfileStack.Screen name="HouseDetail" component={HouseDetailScreen} options={{ title: '매물 상세' }} />
    </ProfileStack.Navigator>
  )
}

function ChatListStackNav() {
  return (
    <ChatListStack.Navigator screenOptions={HEADER_OPTS}>
      <ChatListStack.Screen name="ChatList" component={ChatListScreen} options={{ title: '채팅' }} />
    </ChatListStack.Navigator>
  )
}

function MainTabs() {
  const {unread,count}=useInbox(true)
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: '#087567',
        tabBarInactiveTintColor: '#627478',
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#e5e7eb' },
        tabBarIcon: ({ color, size, focused }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            홈: focused ? 'home' : 'home-outline',
            매물: focused ? 'business' : 'business-outline',
            룸메이트: focused ? 'people' : 'people-outline',
            자유게시판: focused ? 'chatbubbles' : 'chatbubbles-outline',
            채팅: focused ? 'chatbubble' : 'chatbubble-outline',
            프로필: focused ? 'person' : 'person-outline',
          }
          return <Ionicons name={icons[route.name] ?? 'ellipse'} size={size} color={color} />
        },
      })}
    >
      <Tab.Screen name="홈" component={HomeStackNav} options={{tabBarBadge:count||undefined}} />
      <Tab.Screen name="매물" component={HouseStackNav} />
      <Tab.Screen name="룸메이트" component={RoommateStackNav} />
      <Tab.Screen name="자유게시판" component={FreeStackNav} />
      <Tab.Screen name="채팅" component={ChatListStackNav} options={{tabBarBadge:unread||undefined}} />
      <Tab.Screen name="프로필" component={ProfileStackNav} options={{ headerShown: false }} />
    </Tab.Navigator>
  )
}

import { Restricted } from '../components/Account'

function RestoringSession(){
  const [seconds,setSeconds]=useState(0)
  useEffect(()=>{
    const start=Date.now()
    const timer=setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000)
    return ()=>clearInterval(timer)
  },[])
  return <View style={{flex:1,backgroundColor:'#F4FAF8',alignItems:'center',justifyContent:'center',padding:24}}>
    <Text style={{color:'#104C49',fontSize:29,fontWeight:'800',marginBottom:28}}>UniHouse</Text>
    <ActivityIndicator size="large" color="#087567"/>
    <Text accessibilityLiveRegion="polite" style={{fontSize:17,fontWeight:'600',marginTop:18,color:COLORS.navy}}>
      {seconds<5?'로그인 상태를 확인하고 있어요':seconds<30?'서버에 연결하고 있어요':'서버 응답을 기다리고 있어요'}
    </Text>
    <Text style={{marginTop:10,color:'#475569',textAlign:'center',lineHeight:22}}>
      {seconds>=5?'첫 연결은 몇 분 걸릴 수 있어요. '+seconds+'초 경과':'잠시만 기다려 주세요.'}
    </Text>
  </View>
}

export default function AppNavigator() {
  const { loading, user } = useAuth()

  if (user?.suspended) return <Restricted />
  if (user && (!user.campusVerified || !user.gender)) return <Enrollment key={user.id}/>
  if (loading) return <RestoringSession/>

  return (
    <NavigationContainer linking={linking}>
      <RootStack.Navigator key={user?.id??"guest"} screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <RootStack.Screen name="Main" component={MainTabs} />
            <RootStack.Screen
              name="ChatRoom"
              component={ChatRoomScreen}
              options={{
                headerShown: true,
                title: '채팅',
                ...HEADER_OPTS
              }}
            />
          </>
        ) : (
          <RootStack.Screen name="Login" component={LoginScreen} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  )
}
