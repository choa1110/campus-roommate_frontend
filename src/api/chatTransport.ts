import { Platform } from 'react-native'

// Android's text WebSocket transport can lose the STOMP frame terminator.
export const chatTransport = {
  connectionTimeout: 20000,
  reconnectDelay: 5000,
  forceBinaryWSFrames: Platform.OS === 'android',
  appendMissingNULLonIncoming: Platform.OS === 'android',
}
