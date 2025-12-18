import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';

export type LocationPermissionStatus = 'checking' | 'granted' | 'denied' | 'undetermined';

export function useLocationPermission() {
  const [status, setStatus] = useState<LocationPermissionStatus>('checking');

  useEffect(() => {
    checkAndRequestPermission();
  }, []);

  const checkAndRequestPermission = async () => {
    try {
      const { status: currentStatus } = await Location.getForegroundPermissionsAsync();

      if (currentStatus === 'granted') {
        setStatus('granted');
        return;
      }

      if (currentStatus === 'undetermined') {
        const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
        setStatus(newStatus === 'granted' ? 'granted' : 'denied');

        if (newStatus !== 'granted') {
          showPermissionDeniedAlert();
        }
        return;
      }

      // Permission was previously denied
      setStatus('denied');
      showPermissionDeniedAlert();
    } catch (error) {
      console.error('Error checking location permission:', error);
      setStatus('denied');
    }
  };

  const showPermissionDeniedAlert = () => {
    Alert.alert(
      'Location Permission Required',
      'This app needs location access to optimize your routes and provide navigation. Please enable location access in your device settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Settings',
          onPress: () => {
            if (Platform.OS === 'ios') {
              Linking.openURL('app-settings:');
            } else {
              Linking.openSettings();
            }
          }
        },
      ]
    );
  };

  const requestPermission = async () => {
    const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
    setStatus(newStatus === 'granted' ? 'granted' : 'denied');
    return newStatus === 'granted';
  };

  return {
    status,
    isGranted: status === 'granted',
    isChecking: status === 'checking',
    isDenied: status === 'denied',
    requestPermission,
    openSettings: () => {
      if (Platform.OS === 'ios') {
        Linking.openURL('app-settings:');
      } else {
        Linking.openSettings();
      }
    },
  };
}
