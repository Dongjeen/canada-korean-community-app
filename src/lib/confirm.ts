// "정말 지울까요?" 확인 창. 휴대폰은 Alert, 웹 미리보기는 브라우저 confirm
import { Alert, Platform } from "react-native";

export function confirm(message: string, okText = "확인"): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(window.confirm(message));
  return new Promise((resolve) =>
    Alert.alert("", message, [
      { text: "취소", style: "cancel", onPress: () => resolve(false) },
      { text: okText, style: "destructive", onPress: () => resolve(true) },
    ])
  );
}

export function notify(message: string) {
  if (Platform.OS === "web") window.alert(message);
  else Alert.alert("", message);
}
