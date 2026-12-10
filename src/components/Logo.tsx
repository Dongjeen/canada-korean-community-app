// 단풍마당 로고 (웹 components/Logo.tsx와 같은 모양): 빨간 둥근 네모 안 흰 단풍잎 + 이름 + 작은 설명
import { Text, View } from "react-native";
import { MapleLeaf } from "@/components/MapleLeaf";
import { C } from "@/lib/theme";

export function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
      <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: C.maple, alignItems: "center", justifyContent: "center" }}>
        <MapleLeaf size={19} color="#fff" />
      </View>
      <View>
        <Text style={{ fontSize: 19, fontWeight: "600", color: C.slate, lineHeight: 22 }}>단풍마당</Text>
        <Text style={{ fontSize: 11, color: C.fog, lineHeight: 13 }}>캐나다 한인 커뮤니티</Text>
      </View>
    </View>
  );
}
