import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, View } from 'react-native'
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
  navy: '#1d3461',
  blue: '#4a90d9',
  light: '#e8f0fb',
}

export type RootStackParamList = {
  Login: undefined
  Main: undefined
  ChatRoom: { roomId: number; roomTitle?: string }
}

export type HomeStackParamList = {
  Home: undefined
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
  MyPosts: undefined;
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
  headerStyle: { backgroundColor: COLORS.navy },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' as const },
}

const linking = {
  prefixes: [Linking.createURL('/')], 
  config: {
    screens: {
      Main: '', 
      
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
    <HomeStack.Navigator screenOptions={HEADER_OPTS}>
      <HomeStack.Screen name="Home" component={HomeScreen} options={{ title: 'UniHouse' }} />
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
      <HouseStack.Screen name="HouseList" component={HouseListScreen} options={{ title: '매물 목록' }} />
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
      <ChatListStack.Screen name="ChatList" component={ChatListScreen} options={{ title: '채팅 목록' }} />
    </ChatListStack.Navigator>
  )
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: '#9ca3af',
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
      <Tab.Screen name="홈" component={HomeStackNav} />
      <Tab.Screen name="매물" component={HouseStackNav} />
      <Tab.Screen name="룸메이트" component={RoommateStackNav} />
      <Tab.Screen name="자유게시판" component={FreeStackNav} />
      <Tab.Screen name="채팅" component={ChatListStackNav} />
      <Tab.Screen name="프로필" component={ProfileStackNav} options={{ headerShown: false }} />
    </Tab.Navigator>
  )
}

export default function AppNavigator() {
  const { loading, user } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color={COLORS.navy} />
      </View>
    )
  }

  return (
    <NavigationContainer linking={linking}>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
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
