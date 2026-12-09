import 'react-native-gesture-handler';
import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ImageBackground,
  TouchableOpacity,
  Alert,
  Animated,
} from 'react-native';
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
} from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

// Prawidłowa sekwencja paneli: Góra -> Prawo -> Dół -> Lewo
const SECRET_SEQUENCE = ['TOP', 'RIGHT', 'BOTTOM', 'LEFT'];

const PANEL_LABELS = {
  TOP: 'Góra',
  RIGHT: 'Prawo',
  BOTTOM: 'Dół',
  LEFT: 'Lewo',
};

export default function App() {
  const [enteredSequence, setEnteredSequence] = useState([]);
  const [sequenceComplete, setSequenceComplete] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    'Przesuń palcem lub dotknij 4 metalowe płyty we właściwej kolejności'
  );


  const panelLayouts = useRef({});
  const lockContainerOffset = useRef({ x: 0, y: 0 });
  const lastHoveredPanel = useRef(null);


  const shakeAnim = useRef(new Animated.Value(0)).current;
  const holdProgress = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const resetAttempt = (reason) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    triggerShake();
    setEnteredSequence([]);
    setSequenceComplete(false);
    lastHoveredPanel.current = null;
    holdProgress.setValue(0);
    setStatusMessage(reason || 'Błędny ruch! Mechanizm zresetowany.');
  };

  const handlePanelActivate = (panelId) => {
    if (isUnlocked || sequenceComplete) return;


    if (enteredSequence[enteredSequence.length - 1] === panelId) return;

    const nextIndex = enteredSequence.length;
    const expectedPanel = SECRET_SEQUENCE[nextIndex];

    if (panelId === expectedPanel) {
      const updated = [...enteredSequence, panelId];
      setEnteredSequence(updated);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      if (updated.length === SECRET_SEQUENCE.length) {
        setSequenceComplete(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setStatusMessage('Sekwencja poprawna! Przytrzymaj środkową pieczęć (1s), aby przekręcić klucz.');
      } else {
        setStatusMessage(`Aktywowano: ${updated.map((p) => PANEL_LABELS[p]).join(' → ')}`);
      }
    } else {
      resetAttempt(`Zły panel (${PANEL_LABELS[panelId]})! Zaczynasz od początku.`);
    }
  };


  const checkTouchHit = (x, y) => {
    const entries = Object.entries(panelLayouts.current);
    for (const [id, rect] of entries) {
      if (
        x >= rect.x &&
        x <= rect.x + rect.width &&
        y >= rect.y &&
        y <= rect.y + rect.height
      ) {
        if (lastHoveredPanel.current !== id) {
          lastHoveredPanel.current = id;
          handlePanelActivate(id);
        }
        return;
      }
    }
    lastHoveredPanel.current = null;
  };


  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onBegin((e) => {
      checkTouchHit(e.x, e.y);
    })
    .onUpdate((e) => {
      checkTouchHit(e.x, e.y);
    })
    .onFinalize(() => {
      lastHoveredPanel.current = null;
    });


  const sealLongPressGesture = Gesture.LongPress()
    .runOnJS(true)
    .minDuration(1000)
    .onBegin(() => {
      if (!sequenceComplete) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setStatusMessage('Najpierw ułóż właściwą sekwencję 4 płyt!');
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      Animated.timing(holdProgress, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: false,
      }).start();
    })
    .onStart(() => {
      if (sequenceComplete && !isUnlocked) {
        setIsUnlocked(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setStatusMessage('Zamek otwarty! Drzwi stoją otworem.');
        Alert.alert(
          'Komnata otwarta!',
          'Udało Ci się złamać szyfr i przekręcić pieczęć. Przechodzisz do kolejnego etapu gry.',
          [
            {
              text: 'Zamknij ponownie (Reset)',
              onPress: () => {
                setIsUnlocked(false);
                setEnteredSequence([]);
                setSequenceComplete(false);
                holdProgress.setValue(0);
                setStatusMessage('Przesuń palcem lub dotknij 4 metalowe płyty we właściwej kolejności');
              },
            },
            { text: 'Dalej' },
          ]
        );
      }
    })
    .onFinalize(() => {
      if (!isUnlocked) {
        Animated.timing(holdProgress, {
          toValue: 0,
          duration: 150,
          useNativeDriver: false,
        }).start();
      }
    });

  const handleBackNavigation = () => {
    Alert.alert(
      'Powrót do poprzedniego paragrafu',
      'Wycofujesz się z korytarza przed zamkniętymi drzwiami.',
      [{ text: 'OK' }]
    );
  };

  const progressWidth = holdProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const renderPanel = (id, style) => {
    const isActive = enteredSequence.includes(id);
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => handlePanelActivate(id)}
        onLayout={(event) => {
          panelLayouts.current[id] = event.nativeEvent.layout;
        }}
        style={[
          styles.panelButton,
          style,
          isActive && styles.panelButtonActive,
          isUnlocked && styles.panelButtonUnlocked,
        ]}
      >
        <Text style={styles.panelText}>{PANEL_LABELS[id]}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackNavigation}>
              <Text style={styles.backButtonText}>← Wróć do poprzedniego paragrafu</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetSmallButton}
              onPress={() => resetAttempt('Próba zresetowana ręcznie.')}
            >
              <Text style={styles.resetSmallText}>Reset</Text>
            </TouchableOpacity>
          </View>


          <View style={styles.statusBox}>
            <Text style={styles.title}>Zamknięte Drzwi do Komnaty</Text>
            <Text style={styles.statusText}>{statusMessage}</Text>
            <Text style={styles.hintText}>
              Wskazówka (do testów): Góra → Prawo → Dół → Lewo + przytrzymaj środek
            </Text>
          </View>


          <Animated.View
            style={[
              styles.doorContainer,
              { transform: [{ translateX: shakeAnim }] },
            ]}
          >
            <ImageBackground
              source={require('./assets/door.png')}
              style={styles.doorImage}
              resizeMode="cover"
            >
              {/* Obszar obsługujący gest przeciągania Pan */}
              <GestureDetector gesture={panGesture}>
                <View
                  style={styles.lockOverlay}
                  onLayout={(e) => {
                    lockContainerOffset.current = e.nativeEvent.layout;
                  }}
                >

                  {renderPanel('TOP', styles.panelTop)}
                  {renderPanel('LEFT', styles.panelLeft)}
                  {renderPanel('RIGHT', styles.panelRight)}
                  {renderPanel('BOTTOM', styles.panelBottom)}


                  <GestureDetector gesture={sealLongPressGesture}>
                    <View
                      style={[
                        styles.centerSeal,
                        sequenceComplete && styles.centerSealReady,
                        isUnlocked && styles.centerSealUnlocked,
                      ]}
                    >
                      <Text style={styles.sealText}>
                        {isUnlocked ? 'OTWARTE' : sequenceComplete ? 'TRZYMAJ' : 'PIECZĘĆ'}
                      </Text>
                      <View style={styles.progressBarBg}>
                        <Animated.View
                          style={[styles.progressBarFill, { width: progressWidth }]}
                        />
                      </View>
                    </View>
                  </GestureDetector>
                </View>
              </GestureDetector>
            </ImageBackground>
          </Animated.View>
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1a1412',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  backButton: {
    backgroundColor: '#2d2420',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#5c493e',
  },
  backButtonText: {
    color: '#e6d5c3',
    fontSize: 13,
    fontWeight: '600',
  },
  resetSmallButton: {
    backgroundColor: '#4a2525',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8c3b3b',
  },
  resetSmallText: {
    color: '#ffd6d6',
    fontSize: 13,
    fontWeight: '600',
  },
  statusBox: {
    backgroundColor: 'rgba(30, 22, 18, 0.9)',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#6b5344',
    marginVertical: 8,
  },
  title: {
    color: '#f5deb3',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  statusText: {
    color: '#ffffff',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 4,
  },
  hintText: {
    color: '#a89586',
    fontSize: 11,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  doorContainer: {
    width: 350,          // <-- Stała mniejsza szerokość (lub np. '88%')
    height: 400,         // <-- Stała mniejsza wysokość (zamiast flex: 1)
    alignSelf: 'center', // <-- Wyśrodkowanie kontenera na ekranie
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#5c493e',
    marginBottom: 8,
  },
  doorImage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#3b281e',
  },
  lockOverlay: {
    width: 300,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  panelButton: {
    position: 'absolute',
    width: 78,
    height: 78,
    backgroundColor: 'rgba(20, 20, 20, 0.45)',
    borderWidth: 2,
    borderColor: 'rgba(212, 175, 55, 0.4)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  panelButtonActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.45)',
    borderColor: '#ffd700',
    shadowColor: '#ffd700',
    shadowOpacity: 0.9,
    shadowRadius: 10,
  },
  panelButtonUnlocked: {
    backgroundColor: 'rgba(46, 204, 113, 0.5)',
    borderColor: '#2ecc71',
  },
  panelTop: {
    top: 10,
    left: 111,
  },
  panelBottom: {
    bottom: 10,
    left: 111,
  },
  panelLeft: {
    left: 10,
    top: 111,
  },
  panelRight: {
    right: 10,
    top: 111,
  },
  panelText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
    textShadowColor: '#000',
    textShadowRadius: 4,
  },
  centerSeal: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(40, 25, 20, 0.85)',
    borderWidth: 2,
    borderColor: '#7f6a5d',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  centerSealReady: {
    borderColor: '#ffd700',
    backgroundColor: 'rgba(90, 65, 15, 0.9)',
  },
  centerSealUnlocked: {
    borderColor: '#2ecc71',
    backgroundColor: 'rgba(20, 80, 45, 0.9)',
  },
  sealText: {
    color: '#f5deb3',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 6,
  },
  progressBarBg: {
    width: '85%',
    height: 6,
    backgroundColor: '#222',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#ffd700',
  },
});