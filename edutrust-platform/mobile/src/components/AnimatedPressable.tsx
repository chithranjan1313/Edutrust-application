import React, { useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

interface Props extends PressableProps {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export const AnimatedPressable: React.FC<Props> = ({ children, style, onPressIn, onPressOut, ...rest }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handleIn = (e: any) => {
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 50, bounciness: 6 }).start();
    onPressIn?.(e);
  };
  const handleOut = (e: any) => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
    onPressOut?.(e);
  };

  return (
    <Pressable onPressIn={handleIn} onPressOut={handleOut} {...rest}>
      <Animated.View style={[{ transform: [{ scale }] }, style]}>{children}</Animated.View>
    </Pressable>
  );
};
