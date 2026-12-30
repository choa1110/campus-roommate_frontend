import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useVideoPlayer, VideoView } from 'expo-video'

interface VideoPlayerProps {
  url: string
  posterUrl?: string
}

export default function VideoPlayer({ url, posterUrl }: VideoPlayerProps) {
  const player = useVideoPlayer(url, (player) => {
    player.loop = false
  })

  return (
    <View style={styles.container}>
      <VideoView
        style={styles.video}
        player={player}
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture
        nativeControls
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 220,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 16,
  },
  video: {
    width: '100%',
    height: '100%',
  },
})
