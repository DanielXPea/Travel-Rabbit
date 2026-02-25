import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogBox } from 'react-native';
import Toast from 'react-native-toast-message';
import { ColorSchemeProvider } from '@/hooks/useColorScheme';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { useSafeRouter } from '@/hooks/useSafeRouter';

LogBox.ignoreLogs([
  "TurboModuleRegistry.getEnforcing(...): 'RNMapsAirModule' could not be found",
]);

// 路由守卫组件
function RouteGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const segments = useSegments();
  const router = useSafeRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === 'login';

    if (!isAuthenticated && !inAuthGroup) {
      // 未登录，跳转到登录页
      router.replace('/login');
    } else if (isAuthenticated && inAuthGroup) {
      // 已登录且在登录页，跳转到首页
      router.replace('/');
    }
  }, [isAuthenticated, loading, segments]);

  return <>{children}</>;
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{
      animation: 'slide_from_right',
      gestureEnabled: true,
      gestureDirection: 'horizontal',
      headerShown: false
    }}>
      <Stack.Screen name="(tabs)" options={{ title: "" }} />
      <Stack.Screen name="login" options={{ title: "登录" }} />
      <Stack.Screen name="add-expense" options={{ 
        title: "添加消费",
        presentation: 'modal'
      }} />
      <Stack.Screen name="expense-detail" options={{ 
        title: "消费详情"
      }} />
      <Stack.Screen name="reimbursement-detail" options={{ 
        title: "报销单详情"
      }} />
      <Stack.Screen name="categories" options={{ 
        title: "消费类别"
      }} />
      <Stack.Screen name="templates" options={{ 
        title: "报销模板"
      }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ColorSchemeProvider>
      <AuthProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <StatusBar style="dark"></StatusBar>
          <RouteGuard>
            <RootLayoutNav />
          </RouteGuard>
          <Toast />
        </GestureHandlerRootView>
      </AuthProvider>
    </ColorSchemeProvider>
  );
}
