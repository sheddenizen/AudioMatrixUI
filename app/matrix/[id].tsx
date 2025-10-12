// app/matrix/[id].tsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Stack, useLocalSearchParams, useNavigation, useFocusEffect, useRouter } from 'expo-router';
import { ThemedView } from '@/components/ThemedView';
import { MatrixView } from '@/components/MatrixView';
import { ThemedText } from '@/components/ThemedText';
import { ActivityIndicator, StyleSheet, Alert, View, TouchableOpacity, Image, Platform } from 'react-native';
import Api, { MatrixDetails, LineItem, MeterLevels } from '../../services/Api';
import { useColorScheme } from 'react-native';
import { Colors } from '../../constants/Colors';

interface MatrixDestination extends LineItem {
  state: 'patched' | 'partial' | 'inactive' | 'overpatched' | 'unpatched';
  desired?: { src: number; [role: string]: any; };
  others?: { src: number; [role: string]: any; }[];
}

export default function MatrixDetailScreen() {
  const { id } = useLocalSearchParams();
  const matrixId = Number(id);

  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const navigation = useNavigation();
  const router = useRouter();

  const [matrixData, setMatrixData] = useState<MatrixDetails | null>(null);
  const [meterLevels, setMeterLevels] = useState<MeterLevels>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      let mainPoll: NodeJS.Timeout | undefined;
      let meterPoll: NodeJS.Timeout | undefined;

      const fetchAndStartPolling = async () => {
        if (isNaN(matrixId)) {
          setError("Invalid Matrix ID.");
          setIsLoading(false);
          return;
        }
        
        if (!matrixData) setIsLoading(true);
        setError(null);

        try {
          const response = await Api.getMatrixDetails(matrixId);
          if (!isMounted) return;

          const data = response.data;
          setMatrixData(data);
          setIsLoading(false);

          mainPoll = setInterval(async () => {
            try {
              const pollResponse = await Api.getMatrixDetails(matrixId);
              if (isMounted) setMatrixData(pollResponse.data);
            } catch (e) { console.error("Main poll failed:", e); }
          }, 5000);

          let meterinProgress = false;
          if (data.meterurl) {
            meterPoll = setInterval(async () => {
              try {
                if (meterinProgress) {
                  console.log("Meter update inprogress, coming back next time");
                  return;
                }
                meterinProgress = true;

                const meterResponse = await Api.getMeterLevels(data.meterurl);
                if (isMounted) {
                  if (typeof(meterResponse.data) != 'object')
                    console.log("Unexpected meter data type", typeof(meterResponse.data), "value", meterResponse.data);
                  else
                    setMeterLevels(meterResponse.data);
                }
              } catch (e) { console.error("Meter poll failed:", e); }
              meterinProgress = false;

            }, 100);
          }

        } catch (err: any) {
          if (isMounted) {
            setError(err.message || "Failed to fetch matrix state.");
            setIsLoading(false);
          }
        }
      };

      fetchAndStartPolling();

      return () => {
        isMounted = false;
        if (mainPoll) clearInterval(mainPoll);
        if (meterPoll) clearInterval(meterPoll);
      };
    }, [matrixId])
  );
  
  useEffect(() => {
    if (matrixData?.name) {
      navigation.setOptions({ 
        title: matrixData.name,
        headerBackTitle: 'Matrices'
      });
    }
  }, [navigation, matrixData]);

  // Add a back button if navigating directly to this screen
  useEffect(() => {
    const canGoBack = navigation.canGoBack();
    if (!canGoBack) {
      navigation.setOptions({
        headerLeft: () => (
          <TouchableOpacity onPress={() => router.push('/')} style={{ paddingLeft: 10 }}>
            <Image 
              source={require('@react-navigation/elements/lib/module/assets/back-icon.png')}
              style={{ 
                width: 24, 
                height: 24, 
                tintColor: theme.text 
              }}
            />
          </TouchableOpacity>
        ),
      });
    }
  }, [navigation, router, theme]);

  const onButtonClick = async (dst: MatrixDestination, src: LineItem | null) => {
    // If src is null, unpatch the connection
    if (src === null) {
      try {
        await Api.unpatchConnection(dst.id);
        const response = await Api.getMatrixDetails(matrixId);
        setMatrixData(response.data);
      } catch (err: any) {
        Alert.alert("Error", `Failed to unpatch: ${err.message}`);
      }
      return;
    }

    // Otherwise, patch to the new source
    try {
      await Api.patchConnection(dst.id, src.id);
      const response = await Api.getMatrixDetails(matrixId);
      setMatrixData(response.data);
    } catch (err: any) {
      Alert.alert("Error", `Failed to patch: ${err.message}`);
    }
  };

  if (isLoading) {
    return <ActivityIndicator size="large" style={styles.centered} color={theme.primary} />;
  }
  if (error || !matrixData) {
    return <ThemedText style={[styles.centered, { color: theme.destructive }]}>{error || 'Matrix data not found.'}</ThemedText>;
  }

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: matrixData.name || `Matrix #${id}` }} />

      {matrixData.description && (
        <View style={[styles.descriptionContainer, { borderBottomColor: theme.border }]}>
          <ThemedText style={styles.descriptionText}>{matrixData.description}</ThemedText>
        </View>
      )}
      
      <MatrixView
        sources={matrixData.srcs}
        destinations={matrixData.dsts}
        meterLevels={meterLevels}
        onButtonClick={onButtonClick}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  descriptionContainer: { paddingVertical: 10, paddingHorizontal: 15, borderBottomWidth: 1 },
  descriptionText: { fontSize: 14, fontStyle: 'italic', textAlign: 'center', opacity: 0.8 },
});