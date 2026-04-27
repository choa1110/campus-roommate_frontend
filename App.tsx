import { Component, ReactNode } from 'react'
import { StatusBar, View, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider } from './src/contexts/AuthContext'
import AppNavigator from './src/navigation/AppNavigator'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { initDB } from './src/database/db';
import React, { useEffect } from 'react';
const queryClient = new QueryClient();

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: 'red', marginBottom: 12 }}>앱 오류 발생</Text>
          <Text style={{ fontSize: 12, color: '#555', textAlign: 'center' }}>
            {(this.state.error as Error).message}
          </Text>
        </View>
      )
    }
    return this.props.children
  }
}

export default function App() {
  useEffect(() => {
    initDB();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AuthProvider>
            <AppNavigator />
            <StatusBar barStyle="light-content" />
          </AuthProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
